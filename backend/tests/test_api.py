from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["service"] == "bioverse-api"


def test_list_and_filter_structures() -> None:
    res = client.get("/api/anatomy/structures?q=heart")
    assert res.status_code == 200
    data = res.json()
    assert data["count"] >= 1
    assert any(s["key"] == "heart" for s in data["structures"])


def test_unknown_structure_returns_404() -> None:
    res = client.get("/api/anatomy/structures/nonexistent_organ")
    assert res.status_code == 404


def test_bioguide_local_curated_fallback() -> None:
    res = client.post(
        "/api/bioguide/ask",
        json={"question": "What does the heart do?", "structure_key": "heart", "level": "beginner"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["source"] in ("local-curated", "gemini")
    assert "Heart" in data["answer"]
    assert "not medical diagnosis" in data["disclaimer"].lower()


def test_bookmarks_roundtrip() -> None:
    add = client.post("/api/bookmarks", json={"structure_key": "heart"})
    assert add.status_code == 201
    assert "heart" in add.json()["bookmarks"]

    remove = client.delete("/api/bookmarks/heart")
    assert remove.status_code == 200
    assert "heart" not in remove.json()["bookmarks"]


def test_progress_validation() -> None:
    bad = client.post("/api/progress", json={"lesson_id": "invalid-id", "completed": True})
    assert bad.status_code == 404

    ok = client.post("/api/progress", json={"lesson_id": "lesson-cardio-01", "completed": True})
    assert ok.status_code == 200
    assert ok.json()["status"] == "accepted"
