"""Test setup. Tests use their OWN temporary SQLite database and temporary upload folders,
so they never touch your real PostgreSQL data or your real uploaded photos."""
import os
import sys
import tempfile

TEST_DIR = tempfile.mkdtemp(prefix="karm_tests_")
# Must be set BEFORE the app is imported. (A real DATABASE_URL in .env is NOT used for tests.)
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(TEST_DIR, 'test.db')}"
os.environ["SECRET_KEY"] = "test-secret-key-only-for-tests"
os.environ["RATE_LIMIT_DISABLED"] = "1"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from sqlalchemy import event

from app.database import engine


@event.listens_for(engine, "connect")
def _add_char_length(dbapi_conn, _record):
    # PostgreSQL has char_length(); SQLite does not. Tests add it so the same models work.
    dbapi_conn.create_function("char_length", 1, lambda s: None if s is None else len(s))


from fastapi.testclient import TestClient
from app import main
from app.services import image_intake, rate_limit


@pytest.fixture(autouse=True)
def temp_upload_folders(monkeypatch, tmp_path):
    monkeypatch.setattr(image_intake, "PUBLIC_UPLOAD_ROOT", str(tmp_path / "public"))
    monkeypatch.setattr(image_intake, "PRIVATE_UPLOAD_ROOT", str(tmp_path / "private"))
    os.environ["RATE_LIMIT_DISABLED"] = "1"

    # Tests must never call the live vision AI: stub the photo gate to the
    # "unknown" outcome (submission proceeds as pending) in every route.
    async def _fake_enforce(file_paths, hint):
        return "pending"

    async def _fake_verify(**kwargs):
        return {
            "reject": False,
            "reject_reason": "",
            "verification_recommendation": "pending",
            "image_description": "test image",
            "detected_activity": "test",
            "activity_match": None,
            "relevance_score": None,
            "image_quality": {"quality": "good", "width": 400, "height": 300, "blur_variance": 0, "brightness": 100, "issues": []},
            "duplicate_detected": False,
            "duplicate_matches": [],
            "metadata_analysis": {"suspicious": False, "indicators": [], "score": 0, "sha256": "x", "dhash": None},
            "suspicious_indicators": [],
            "manipulation_assessment": "inconclusive",
            "ai_generated_assessment": "inconclusive",
            "authenticity_assessment": "inconclusive",
            "explanation": "stubbed for tests",
        }

    for module_name in (
        "app.routes.tree",
        "app.routes.emergency",
        "app.routes.animal",
        "app.routes.karma",
    ):
        module = __import__(module_name, fromlist=["enforce_real_photo"])
        monkeypatch.setattr(module, "enforce_real_photo", _fake_enforce, raising=False)
        module2 = __import__(module_name, fromlist=["verify_image"])
        # patch the imported name in the route module if present
        if hasattr(module2, "verify_image"):
            monkeypatch.setattr(module2, "verify_image", _fake_verify, raising=False)

    # also patch the service module itself
    import app.services.ai_verification as _av
    monkeypatch.setattr(_av, "verify_image", _fake_verify, raising=False)

    yield tmp_path


@pytest.fixture()
def client():
    return TestClient(main.app)


_counter = {"n": 0}


@pytest.fixture()
def auth_headers(client):
    """Register + login a fresh user and return the Authorization header."""
    _counter["n"] += 1
    n = _counter["n"]
    email = f"user{n}@example.com"
    r = client.post("/api/auth/register", json={
        "full_name": "Test User", "username": f"testuser{n}", "email": email, "password": "StrongPass123"})
    assert r.status_code == 201, r.text
    r = client.post("/api/auth/login", json={"email": email, "password": "StrongPass123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
