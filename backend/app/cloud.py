"""Supabase data access with the caller's token (RLS stays in force)."""
from __future__ import annotations

import os
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException, Request

URL = os.getenv("SUPABASE_URL", "").rstrip("/")
PUBLIC_KEY = os.getenv("SUPABASE_ANON_KEY", "").strip()
CONFIGURED = bool(URL and PUBLIC_KEY)

if bool(URL) != bool(PUBLIC_KEY):
    raise RuntimeError("Set both SUPABASE_URL and SUPABASE_ANON_KEY, or leave both unset.")
if URL:
    parsed = urlsplit(URL)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.path or parsed.query or parsed.fragment:
        raise RuntimeError("SUPABASE_URL must be an HTTPS project origin.")


def cloud_enabled(production: bool) -> bool:
    if production and not CONFIGURED:
        raise HTTPException(503, "Cloud persistence is not configured.")
    return CONFIGURED


async def account(request: Request) -> tuple[str, dict[str, str]]:
    authorization = request.headers.get("Authorization", "")
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        raise HTTPException(401, "Bearer token required.")
    headers = {"Authorization": authorization, "apikey": PUBLIC_KEY}
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.get(URL + "/auth/v1/user", headers=headers)
        if response.status_code in (401, 403):
            raise HTTPException(401, "Invalid or expired session.")
        response.raise_for_status()
        return response.json()["id"], headers
    except (httpx.HTTPError, KeyError, ValueError):
        raise HTTPException(502, "Authentication provider unavailable.") from None


async def rows(
    request: Request, table: str, method: str = "GET", *, filters: dict | None = None,
    body: dict | None = None,
) -> list[dict]:
    user_id, headers = await account(request)
    payload = {"user_id": user_id, **body} if body is not None else None
    params = {"user_id": "eq." + user_id, **(filters or {})}
    if method == "POST":
        params = {}
    headers["Prefer"] = "resolution=ignore-duplicates,return=representation"
    try:
        async with httpx.AsyncClient(timeout=5) as client:
            response = await client.request(
                method, URL + "/rest/v1/" + table, headers=headers, params=params, json=payload,
            )
        if response.status_code == 409:
            raise HTTPException(409, "Structure or lesson is not in the deployed catalog.")
        response.raise_for_status()
        return response.json() if response.content else []
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Cloud persistence temporarily unavailable.") from None
