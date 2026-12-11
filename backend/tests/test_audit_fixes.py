"""Audit fixes: profile phone/bio/email persistence, avatar upload,
server-side notification preferences, and adoption GPS storage."""
import uuid

from .test_phase2 import make_image


def _register(client, email=None, **extra):
    email = email or f"{uuid.uuid4().hex[:10]}@example.com"
    payload = {
        "full_name": "Audit User",
        "email": email,
        "password": "StrongPass123",
        **extra,
    }
    r = client.post("/api/auth/register", json=payload)
    assert r.status_code == 201, r.text
    r = client.post("/api/auth/login", json={"email": email, "password": "StrongPass123"})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}, email


def test_register_stores_phone_and_me_returns_it(client):
    headers, _ = _register(client, phone="9876543210")
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200, me.text
    assert me.json().get("phone") == "9876543210"


def test_profile_update_phone_bio_and_email_persists(client, auth_headers):
    r = client.put("/api/auth/profile", headers=auth_headers, json={
        "phone": "9000000001",
        "bio": "One good deed at a time.",
        "email": "changed-profile@example.com",
    })
    assert r.status_code == 200, r.text
    assert r.json().get("phone") == "9000000001"
    assert r.json().get("bio") == "One good deed at a time."
    assert r.json().get("email") == "changed-profile@example.com"

    me = client.get("/api/auth/me", headers=auth_headers)
    assert me.json()["phone"] == "9000000001"
    assert me.json()["bio"] == "One good deed at a time."
    assert me.json()["email"] == "changed-profile@example.com"


def test_profile_update_rejects_duplicate_email(client, auth_headers):
    _, other_email = _register(client)
    r = client.put("/api/auth/profile", headers=auth_headers,
                   json={"email": other_email})
    assert r.status_code == 409, r.text


def test_avatar_upload_is_stored_and_returned(client, auth_headers):
    r = client.post("/api/auth/avatar", headers=auth_headers,
                    files={"avatar": ("me.jpg", make_image(), "image/jpeg")})
    assert r.status_code == 200, r.text
    avatar_path = r.json().get("avatar_path")
    assert avatar_path and avatar_path.startswith("/uploads/avatars/")

    me = client.get("/api/auth/me", headers=auth_headers)
    assert me.json().get("avatar_path") == avatar_path


def test_avatar_upload_rejects_non_image(client, auth_headers):
    r = client.post("/api/auth/avatar", headers=auth_headers,
                    files={"avatar": ("x.txt", b"not an image", "text/plain")})
    assert r.status_code == 400, r.text


def test_notification_preferences_default_and_persist(client, auth_headers):
    r = client.get("/api/auth/preferences", headers=auth_headers)
    assert r.status_code == 200, r.text
    assert r.json() == {
        "emailUpdates": True,
        "verificationAlerts": True,
        "weeklySummary": False,
    }

    r = client.put("/api/auth/preferences", headers=auth_headers,
                   json={"emailUpdates": False, "weeklySummary": True})
    assert r.status_code == 200, r.text

    r = client.get("/api/auth/preferences", headers=auth_headers)
    assert r.json() == {
        "emailUpdates": False,
        "verificationAlerts": True,
        "weeklySummary": True,
    }


def test_adopt_stores_latitude_longitude(client, auth_headers):
    r = client.post("/api/animals/adopt", headers=auth_headers,
                    data={
                        "animal_name": "Bruno",
                        "animal_type": "Dog",
                        "location": "Surat",
                        "details": "Friendly street dog looking for a home.",
                        "contact": "9876543210",
                        "age": "2 years",
                        "gender": "Male",
                        "latitude": "21.17",
                        "longitude": "72.83",
                    },
                    files={"photo": ("dog.jpg", make_image(), "image/jpeg")})
    assert r.status_code == 201, r.text
    assert r.json().get("latitude") == 21.17
    assert r.json().get("longitude") == 72.83

    listing = client.get("/api/animals/adopt", headers=auth_headers)
    assert listing.status_code == 200, listing.text
    matches = [a for a in listing.json() if a["animal_name"] == "Bruno"]
    assert matches and matches[0].get("latitude") == 21.17
