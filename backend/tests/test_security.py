import ipaddress
import os
import subprocess
import sys
import time
import uuid
from concurrent.futures import ThreadPoolExecutor

import fakeredis
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from redis import Redis
from redis.exceptions import ConnectionError

from app import main


@pytest.mark.parametrize("peer,chain,expected", [
    ("198.51.100.1", ["192.0.2.1"], "198.51.100.1"),
    ("10.0.0.1", ["192.0.2.2, 198.51.100.1, 10.0.0.2"], "198.51.100.1"),
    ("10.0.0.1", ["2001:0db8::3"], "2001:db8::3"),
    ("10.0.0.1", [], None),
    ("10.0.0.1", ["192.0.2.2", "198.51.100.1"], None),
    ("10.0.0.1", ["10.0.0.2"], None),
    ("10.0.0.1", ["192.0.2.1, invalid"], None),
])
def test_proxy_chain(monkeypatch, peer, chain, expected):
    monkeypatch.setattr(main, "PROXIES", (ipaddress.ip_network("10.0.0.0/24"),))
    seen = []
    monkeypatch.setattr(main, "_check_rate_limit", seen.append)
    client = TestClient(main.app, client=(peer, 1234))
    res = client.post("/api/bioguide/ask", json={"question": "What is the heart?"},
                      headers=[("x-forwarded-for", value) for value in chain])
    assert res.status_code == (200 if expected else 400)
    assert seen == ([expected] if expected else [])


def test_unavailable_limiter_is_not_bypassed(monkeypatch):
    class Down:
        def eval(self, *_):
            raise ConnectionError()
    monkeypatch.setattr(main, "ENV", "production")
    for service in (Down(), None):
        monkeypatch.setattr(main, "_redis", service)
        with pytest.raises(HTTPException) as exc:
            main._check_rate_limit("192.0.2.7")
        assert exc.value.status_code == 503


def exercise_limiter(monkeypatch, db):
    monkeypatch.setattr(main, "_redis", db)
    monkeypatch.setattr(main, "RATE_LIMIT_PER_MIN", 5)
    bucket = "test-" + uuid.uuid4().hex
    key = "bioverse:rate:" + bucket

    def attempt(_):
        try:
            main._check_rate_limit(bucket)
            return 200
        except HTTPException as exc:
            assert exc.headers["Retry-After"] == "60"
            return exc.status_code

    try:
        with ThreadPoolExecutor(max_workers=8) as pool:
            statuses = list(pool.map(attempt, range(20)))
        assert statuses.count(200) == 5 and statuses.count(429) == 15
        assert 0 < db.ttl(key) <= 60
        assert db.pexpire(key, 150)
        assert attempt(0) == 429
        time.sleep(.23)
        assert attempt(0) == 200 and int(db.get(key)) == 1
    finally:
        db.delete(key)
        db.close()


def test_fake_redis_lua(monkeypatch):
    exercise_limiter(monkeypatch, fakeredis.FakeRedis())


@pytest.mark.skipif(not os.getenv("BIOVERSE_TEST_REDIS_URL"), reason="requires a dedicated live test service")
def test_live_redis_lua(monkeypatch):
    db = Redis.from_url(os.environ["BIOVERSE_TEST_REDIS_URL"], socket_timeout=2)
    assert db.ping()
    exercise_limiter(monkeypatch, db)


@pytest.mark.parametrize("override", [
    {}, {"BIOVERSE_CORS_ORIGINS": " , "}, {"BIOVERSE_CORS_ORIGINS": "http://example.org"},
    {"BIOVERSE_CORS_ORIGINS": "https://example.org/path"}, {"BIOVERSE_CORS_ORIGINS": "https://*.example.org"},
    {"BIOVERSE_REDIS_URL": ""}, {"BIOVERSE_TRUSTED_PROXY_IPS": ""},
    {"BIOVERSE_TRUSTED_PROXY_IPS": "0.0.0.0/0"}, {"BIOVERSE_TRUSTED_PROXY_IPS": "not-an-ip"},
    {"BIOVERSE_CORS_ORIGINS": "https://bad..example.org"},
    {"BIOVERSE_CORS_ORIGINS": "https://-bad.example.org"},
    {"BIOVERSE_CORS_ORIGINS": "https://[::1]suffix"},
    {"BIOVERSE_REDIS_URL": "redis://localhost:0/1"},
    {"BIOVERSE_REDIS_URL": "redis://localhost/not-a-db"},
    {"BIOVERSE_ENV": "prodution"}, {"BIOVERSE_REDIS_URL": "http://localhost"},
])
def test_production_configuration(override):
    env = {k:v for k,v in os.environ.items() if not k.startswith(("SUPABASE_", "BIOVERSE_", "GEMINI_"))}
    env.update(BIOVERSE_ENV="production", BIOVERSE_CORS_ORIGINS="https://example.org",
               BIOVERSE_TRUSTED_PROXY_IPS="127.0.0.1", BIOVERSE_REDIS_URL="redis://127.0.0.1:6379")
    result = subprocess.run([sys.executable, "-c", "import app.main"], env={**env, **override}, capture_output=True)
    assert (result.returncode == 0) == (not override)
    if override:
        assert b"RuntimeError" in result.stderr
