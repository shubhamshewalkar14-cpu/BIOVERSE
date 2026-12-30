from __future__ import annotations

import asyncio
import json
import re
import logging
import os
import ipaddress
import time
from urllib.parse import urlsplit
from collections import defaultdict, deque
from typing import Literal

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
try:
    from redis import Redis
    from redis.exceptions import RedisError
except ImportError:  # Local fallback remains usable before optional backend deps are installed.
    Redis = None  # type: ignore[assignment,misc]
    RedisError = OSError  # type: ignore[assignment,misc]

from . import cloud

logger = logging.getLogger("bioverse")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

ENV = os.getenv("BIOVERSE_ENV", "development").strip().lower()
if ENV not in {"production", "development", "test"}:
    raise RuntimeError("Invalid BIOVERSE_ENV.")


def _https_origin(origin: str) -> bool:
    try:
        parts = urlsplit(origin)
        host = parts.hostname
        if not host or not host.isascii() or len(host) > 253 or "%" in host:
            return False
        if ":" in host:
            host = f"[{ipaddress.IPv6Address(host)}]"
        elif re.fullmatch(r"[0-9.]+", host):
            host = str(ipaddress.IPv4Address(host))
        elif not all(re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?", label)
                     for label in host.split(".")):
            return False
        # CORS compares the browser's serialized origin, not an arbitrary URL.
        if parts.port == 0:
            return False
        port = f":{parts.port}" if parts.port is not None else ""
        return origin == f"https://{host}{port}"
    except ValueError:
        return False


CORS_ORIGINS = [
    o.strip()
    for o in os.getenv("BIOVERSE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]
if ENV == "production" and (not CORS_ORIGINS or not all(map(_https_origin, CORS_ORIGINS))):
    raise RuntimeError("Set explicit HTTPS BIOVERSE_CORS_ORIGINS for production.")
logging.getLogger("httpx").setLevel(logging.WARNING)
RATE_LIMIT_PER_MIN = max(5, int(os.getenv("BIOVERSE_RATE_LIMIT_PER_MINUTE", "30")))
REDIS_URL = os.getenv("BIOVERSE_REDIS_URL", "").strip()
TRUSTED_PROXY_IPS = {x.strip() for x in os.getenv("BIOVERSE_TRUSTED_PROXY_IPS", "").split(",") if x.strip()}
if ENV == "production" and not REDIS_URL:
    raise RuntimeError("BIOVERSE_REDIS_URL is required in production for shared rate limiting.")
if ENV == "production" and not TRUSTED_PROXY_IPS:
    raise RuntimeError("Set BIOVERSE_TRUSTED_PROXY_IPS to exact proxy IPs/CIDRs in production.")
try:
    PROXIES = tuple(ipaddress.ip_network(x) for x in TRUSTED_PROXY_IPS)
    if any(network.prefixlen == 0 for network in PROXIES):
        raise ValueError()
except ValueError:
    raise RuntimeError("Invalid or unrestricted trusted proxy network.") from None
if REDIS_URL and Redis is None:
    raise RuntimeError("Install the redis package to use BIOVERSE_REDIS_URL.")
try:
    if REDIS_URL:
        endpoint = urlsplit(REDIS_URL)
        if (endpoint.scheme not in ("redis", "rediss") or not endpoint.hostname
                or endpoint.port == 0 or endpoint.netloc.endswith(":")
                or endpoint.query or endpoint.fragment or not re.fullmatch(r"/?[0-9]*", endpoint.path)):
            raise ValueError()
    _redis = Redis.from_url(REDIS_URL, decode_responses=True, socket_timeout=1, socket_connect_timeout=1,
                            retry_on_timeout=False) if REDIS_URL and Redis is not None else None
except (ValueError, TypeError, RedisError):
    raise RuntimeError("Invalid BIOVERSE_REDIS_URL.") from None
_RATE_LUA = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()

# Minimal curated educational reference catalog (mirrors verified open-anatomy-3d subset)
CURATED_STRUCTURES: dict[str, dict[str, str]] = {
    "heart": {
        "label": "Heart",
        "latin": "Cor",
        "system": "Cardiovascular",
        "region": "Middle mediastinum, thorax",
        "function": "Four-chambered muscular pump maintaining continuous pressure across pulmonary and systemic vascular circuits.",
        "reference": "Gray's Anatomy for Students; Terminologia Anatomica (TA2)",
    },
    "aorta": {
        "label": "Aorta",
        "latin": "Aorta",
        "system": "Cardiovascular",
        "region": "Thorax & retroperitoneal abdomen",
        "function": "Largest elastic artery distributing oxygenated blood from the left ventricle to systemic beds.",
        "reference": "Terminologia Anatomica (TA2)",
    },
    "lung_l": {
        "label": "Lung (L)",
        "latin": "Pulmo sinister",
        "system": "Respiratory",
        "region": "Left pleural cavity",
        "function": "Two-lobed spongy organ housing branching bronchial trees and alveoli for gas exchange.",
        "reference": "West's Respiratory Physiology",
    },
    "lung_r": {
        "label": "Lung (R)",
        "latin": "Pulmo dexter",
        "system": "Respiratory",
        "region": "Right pleural cavity",
        "function": "Three-lobed respiratory organ slightly shorter and wider than the left lung above the liver dome.",
        "reference": "West's Respiratory Physiology",
    },
    "brain": {
        "label": "Brain",
        "latin": "Encephalon (Cerebrum)",
        "system": "Nervous",
        "region": "Cranial cavity",
        "function": "Center of perception, language, voluntary motor planning, memory consolidation, and executive function.",
        "reference": "Principles of Neural Science (Kandel et al.)",
    },
    "liver": {
        "label": "Liver",
        "latin": "Hepar",
        "system": "Digestive",
        "region": "Right upper abdominal quadrant",
        "function": "Largest internal gland; detoxifies portal blood, stores glycogen, synthesizes plasma proteins, and secretes bile.",
        "reference": "Guyton & Hall Textbook of Medical Physiology",
    },
    "kidney_l": {
        "label": "Kidney (L)",
        "latin": "Ren sinister",
        "system": "Urinary",
        "region": "Left retroperitoneum",
        "function": "Filters metabolic wastes from arterial blood and regulates fluid, electrolyte, and acid-base balance.",
        "reference": "Brenner & Rector's The Kidney",
    },
    "stomach": {
        "label": "Stomach",
        "latin": "Gaster",
        "system": "Digestive",
        "region": "Left upper abdominal quadrant",
        "function": "Muscular reservoir mixing ingested food with acid and proteolytic enzymes into semifluid chyme.",
        "reference": "Gray's Anatomy for Students",
    },
    "diaphragm": {
        "label": "Diaphragm",
        "latin": "Diaphragma",
        "system": "Respiratory",
        "region": "Thoracoabdominal boundary",
        "function": "Dome-shaped musculotendinous partition whose downward contraction initiates quiet inhalation.",
        "reference": "Terminologia Anatomica (TA2)",
    },
}

LESSONS = [
    {"id": "lesson-cardio-01", "level": "Beginner", "system": "cardiovascular", "title": "Architecture of the Human Circulation"},
    {"id": "lesson-resp-02", "level": "Beginner", "system": "respiratory", "title": "Mechanics of Breathing & Gas Exchange"},
    {"id": "lesson-skel-03", "level": "Intermediate", "system": "skeletal", "title": "Axial Protection & Appendicular Leverage"},
    {"id": "lesson-neuro-04", "level": "Intermediate", "system": "nervous", "title": "Central Neural Axis & Integration"},
    {"id": "lesson-digest-05", "level": "Advanced", "system": "digestive", "title": "Hepatobiliary & Enteric Integration"},
]

# Simple in-memory rate limiter (replace with Redis in multi-replica production)
_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_last_sweep = 0.0


def _check_rate_limit(client_ip: str) -> None:
    if _redis is not None:
        try:
            count = int(_redis.eval(_RATE_LUA, 1, "bioverse:rate:" + client_ip))
        except RedisError:
            logger.error("Shared rate limiter unavailable; rejecting request")
            raise HTTPException(503, "Request protection temporarily unavailable.") from None
        if count > RATE_LIMIT_PER_MIN:
            raise HTTPException(429, "Rate limit exceeded. Try again shortly.", headers={"Retry-After": "60"})
        return
    if ENV == "production":
        raise HTTPException(503, "Shared request protection is not configured.")
    global _last_sweep
    now = time.monotonic()
    if now - _last_sweep > 60:
        for ip in list(_rate_buckets):
            if not _rate_buckets[ip] or now - _rate_buckets[ip][-1] > 60:
                del _rate_buckets[ip]
        _last_sweep = now
    if client_ip not in _rate_buckets and len(_rate_buckets) >= 10_000:
        raise HTTPException(429, "Rate limiter busy. Try again shortly.")
    q = _rate_buckets[client_ip]
    while q and now - q[0] > 60.0:
        q.popleft()
    if len(q) >= RATE_LIMIT_PER_MIN:
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again shortly.", headers={"Retry-After": "60"})
    q.append(now)


# In-memory store used only for unconfigured local development smoke checks
_local_bookmarks: list[str] = []


class BioGuideRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=600)
    structure_key: str | None = Field(default=None, max_length=80)
    system_name: str | None = Field(default=None, max_length=80)
    level: Literal["beginner", "intermediate", "advanced"] = "beginner"


class BioGuideResponse(BaseModel):
    answer: str
    source: Literal["gemini", "local-curated"]
    reference: str
    disclaimer: str = "Educational visualization only — not medical diagnosis or treatment advice."


class BookmarkPayload(BaseModel):
    structure_key: str = Field(..., min_length=1, max_length=80)


class ProgressPayload(BaseModel):
    lesson_id: str = Field(..., min_length=1, max_length=80)
    completed: bool = True


app = FastAPI(
    title="BIOVERSE — The Living Atlas API",
    version="4.0.0",
    description="Modular educational anatomy API powering curated metadata, progress, and BioGuide AI.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(Exception)
async def global_exception_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.error("Unhandled server error: %s", type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"error": "internal_server_error", "message": "An unexpected error occurred."},
    )


@app.get("/api/health")
def health() -> dict[str, object]:
    return {
        "status": "ok",
        "service": "bioverse-api",
        "environment": ENV,
        "gemini_configured": _configured(),
        "auth_provider_configured": cloud.CONFIGURED,
    }


@app.get("/api/anatomy/structures")
def list_structures(q: str | None = None) -> dict[str, object]:
    items = [{"key": k, **v} for k, v in CURATED_STRUCTURES.items()]
    if q:
        needle = q.strip().lower()
        items = [
            it
            for it in items
            if needle in it["key"] or needle in it["label"].lower() or needle in it["system"].lower()
        ]
    return {"count": len(items), "structures": items}


@app.get("/api/anatomy/structures/{key}")
def get_structure(key: str) -> dict[str, object]:
    entry = CURATED_STRUCTURES.get(key)
    if not entry:
        raise HTTPException(status_code=404, detail=f"Structure '{key}' not found in curated backend catalog.")
    return {"key": key, **entry}


@app.get("/api/lessons")
def list_lessons() -> dict[str, object]:
    return {"count": len(LESSONS), "lessons": LESSONS}


@app.get("/api/bookmarks")
async def get_bookmarks(request: Request) -> dict[str, object]:
    if cloud.cloud_enabled(ENV == "production"):
        return {"mode": "supabase", "bookmarks": [
            row["structure_key"] for row in await cloud.rows(request, "bookmarks")
        ]}
    return {"mode": "local-memory-dev", "bookmarks": _local_bookmarks}


@app.post("/api/bookmarks", status_code=201)
async def add_bookmark(payload: BookmarkPayload, request: Request) -> dict[str, object]:
    if cloud.cloud_enabled(ENV == "production"):
        await cloud.rows(request, "bookmarks", "POST", body=payload.model_dump())
        return {"status": "saved", **await get_bookmarks(request)}
    if payload.structure_key not in _local_bookmarks:
        _local_bookmarks.append(payload.structure_key)
    return {"status": "saved", "mode": "local-memory-dev", "bookmarks": _local_bookmarks}


@app.delete("/api/bookmarks/{structure_key}")
async def delete_bookmark(structure_key: str, request: Request) -> dict[str, object]:
    if cloud.cloud_enabled(ENV == "production"):
        await cloud.rows(request, "bookmarks", "DELETE", filters={"structure_key": "eq." + structure_key})
        return {"status": "removed", **await get_bookmarks(request)}
    if structure_key in _local_bookmarks:
        _local_bookmarks.remove(structure_key)
    return {"status": "removed", "mode": "local-memory-dev", "bookmarks": _local_bookmarks}


@app.post("/api/progress")
async def record_progress(payload: ProgressPayload, request: Request) -> dict[str, object]:
    valid_ids = {l["id"] for l in LESSONS}
    if payload.lesson_id not in valid_ids:
        raise HTTPException(status_code=404, detail="Unknown lesson_id.")
    if cloud.cloud_enabled(ENV == "production"):
        if payload.completed:
            await cloud.rows(request, "learning_progress", "POST", body={"lesson_id": payload.lesson_id})
        else:
            await cloud.rows(request, "learning_progress", "DELETE", filters={"lesson_id": "eq." + payload.lesson_id})
        return {"status": "accepted", "mode": "supabase", **payload.model_dump()}
    return {"status": "accepted", "mode": "local-dev-echo", **payload.model_dump()}


@app.get("/api/progress")
async def get_progress(request: Request) -> dict[str, object]:
    if cloud.cloud_enabled(ENV == "production"):
        return {"mode": "supabase", "progress": await cloud.rows(request, "learning_progress")}
    return {"mode": "local-dev-echo", "progress": []}


def _curated_fallback(req: BioGuideRequest) -> BioGuideResponse:
    entry = CURATED_STRUCTURES.get(req.structure_key or "")
    if not entry:
        return BioGuideResponse(
            answer=(
                "BioGuide is grounded in curated human anatomy references. "
                "Select a supported structure (e.g., heart, brain, lung_l, liver, kidney_l, stomach, diaphragm) "
                "for specific anatomical context."
            ),
            source="local-curated",
            reference="BioVerse Curated Anatomy Index",
        )
    prefix = f"[{req.level.title()}] {entry['label']} ({entry['latin']}): "
    return BioGuideResponse(
        answer=f"{prefix}{entry['function']} Located in: {entry['region']}.",
        source="local-curated",
        reference=entry["reference"],
    )


def _configured() -> bool:
    return bool(GEMINI_API_KEY and re.fullmatch(r"gemini-[a-zA-Z0-9._-]{1,65}", GEMINI_MODEL))


def _intent(question: str) -> str | None:
    # Do not forward user text, health history, client labels or application commands.
    q = question.strip().lower().rstrip("?.!")
    return {
        "what does this structure do": "function",
        "where is it located": "location",
        "explain step by step": "orientation",
        "revision summary": "revision",
        "what does the heart do": "function",
    }.get(q)


async def _provider(req: BioGuideRequest, entry: dict[str, str], intent: str):
    """Extractive generation: the provider composes a sequence of vetted teaching lines."""
    facts = {
        "1": f"{entry['label']} · {entry['system']}.",
        "2": f"Location: {entry['region']}.",
        "3": entry["function"],
        "4": f"Latin name: {entry['latin']}.",
        "5": "Isolate the structure and describe its orientation before restoring surrounding layers.",
        "6": "Recall check: how would you explain this structure’s role without using its name?",
    }
    payload = {
        "systemInstruction": {"parts": [{"text":
            "Design a short anatomy lesson for the supplied intent and level. Select and order "
            "only the provided numbered lines. Return one digit per line, no punctuation, no repeats. "
            "Prioritize the requested fact. Use 2 lines for beginner, 3 for intermediate, 5 for advanced."
        }]},
        "contents": [{"role": "user", "parts": [{"text": json.dumps({
            "lines": facts, "level": req.level, "intent": intent,
        })}]}],
        "generationConfig": {"temperature": 0.1, "maxOutputTokens": 512},
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:streamGenerateContent?alt=sse"
    seen: set[str] = set()
    pending = ""
    async with httpx.AsyncClient(timeout=7.0, follow_redirects=False) as client:
        async with client.stream("POST", url, headers={"x-goog-api-key": GEMINI_API_KEY}, json=payload) as res:
            res.raise_for_status()
            finished = False
            async for line in res.aiter_lines():
                if not line.startswith("data:"):
                    continue
                if len(line) > 65536:
                    raise ValueError("Oversized event")
                event = json.loads(line[5:])
                candidate = event["candidates"][0]
                if candidate.get("finishReason") not in (None, "STOP"):
                    raise ValueError("Incomplete model output")
                finished = candidate.get("finishReason") == "STOP"
                for part in candidate.get("content", {}).get("parts", []):
                    if not part.get("thought"):
                        pending += part.get("text", "")
                if len(pending) > 64:
                    raise ValueError("Invalid selection")
                if finished:
                    pending += "\n"
                while "\n" in pending:
                    token, pending = pending.split("\n", 1)
                    token = token.strip()
                    if not token:
                        continue
                    if token not in facts or token in seen:
                        raise ValueError("Invalid selection")
                    seen.add(token)
                    yield facts[token]
                if finished:
                    break
            required = "2" if intent == "location" else "3"
            if not finished or required not in seen or len(seen) < 2:
                raise ValueError("Missing evidence")


async def _responses(req: BioGuideRequest):
    entry = CURATED_STRUCTURES.get(req.structure_key or "")
    intent = _intent(req.question)
    if entry and intent and _configured():
        try:
            async with asyncio.timeout(8.5):
                async for text in _provider(req, entry, intent):
                    yield BioGuideResponse(answer=text, source="gemini", reference=entry["reference"])
            return
        except (httpx.HTTPError, ValueError, TypeError, KeyError, IndexError, AttributeError, TimeoutError) as exc:
            logger.warning("BioGuide unavailable (%s); using local reference.", type(exc).__name__)
    yield _curated_fallback(req)


def _client_ip(request: Request) -> str:
    peer = request.client.host if request.client else "unknown"
    try:
        address = ipaddress.ip_address(peer)
    except ValueError:
        return peer
    if not any(address in net for net in PROXIES):
        return str(address)
    # Walk the appended chain from the TCP peer. Anything left of the
    # first untrusted hop is client input and must not select a bucket.
    values = request.headers.getlist("x-forwarded-for")
    if len(values) != 1 or len(values[0]) > 1024:
        raise HTTPException(400, "Expected a single forwarding chain.")
    for hop in reversed(values[0].split(",")):
        try:
            if "%" in hop:
                raise ValueError()
            address = ipaddress.ip_address(hop.strip())
        except ValueError:
            raise HTTPException(400, "Invalid forwarded client address.") from None
        if not any(address in net for net in PROXIES):
            return str(getattr(address, "ipv4_mapped", None) or address)
    raise HTTPException(400, "Missing client address.")


@app.post("/api/bioguide/ask", response_model=BioGuideResponse)
async def bioguide_ask(req: BioGuideRequest, request: Request):
    client_ip = _client_ip(request)
    if _redis is not None:
        await asyncio.to_thread(_check_rate_limit, client_ip)
    else:
        _check_rate_limit(client_ip)

    if "application/x-ndjson" in request.headers.get("accept", ""):
        async def events():
            async for item in _responses(req):
                yield item.model_dump_json() + "\n"
            yield '{"done":true}\n'

        return StreamingResponse(events(), media_type="application/x-ndjson",
                                 headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})

    lines = []
    async for item in _responses(req):
        if item.source == "local-curated":
            return item
        lines.append(item.answer)
    return BioGuideResponse(answer="\n".join(lines), source="gemini",
                            reference=CURATED_STRUCTURES[req.structure_key]["reference"])
