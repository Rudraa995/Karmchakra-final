"""Phase 2 automatic tests: login required, safe image handling, private originals,
rate limit, CORS. Run from the backend folder with:  pytest -v"""
import io
import os

import pytest
from PIL import Image

from app.services import image_intake
from app.services.rate_limit import RateLimiter

TREE_FORM = {
    "tree_name": "Neem", "location": "Pune", "latitude": "18.52", "longitude": "73.85",
    "description": "A young neem tree planted near the school.",
}


def make_image(fmt="JPEG", size=(400, 300), color=(30, 140, 60)):
    buf = io.BytesIO()
    Image.new("RGB", size, color).save(buf, fmt)
    return buf.getvalue()


def post_tree(client, headers, data, name="tree.jpg", ctype="image/jpeg"):
    files = {"tree_photo": (name, data, ctype)}
    return client.post("/api/trees/", data=TREE_FORM, files=files, headers=headers or {})


# ---------- login ----------
def test_tree_submit_without_login_is_rejected(client):
    r = post_tree(client, None, make_image())
    assert r.status_code in (401, 403)


def test_tree_submit_with_login_saves_user_id(client, auth_headers):
    r = post_tree(client, auth_headers, make_image())
    assert r.status_code == 200, r.text
    me = client.get("/api/auth/me", headers=auth_headers).json()
    from app.database import SessionLocal
    from app.models import TreeSubmission
    with SessionLocal() as db:
        tree = db.get(TreeSubmission, r.json()["id"])
        assert tree.user_id == me["id"]
        assert tree.status == "pending"


def test_wrong_password_gives_401(client, auth_headers):
    r = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrongpass1"})
    assert r.status_code == 401


# ---------- image safety ----------
def test_fake_image_is_rejected(client, auth_headers):
    r = post_tree(client, auth_headers, b"this is not an image at all", name="fake.jpg")
    assert r.status_code == 400


def test_text_file_renamed_to_png_is_rejected(client, auth_headers):
    r = post_tree(client, auth_headers, b"hello world" * 50, name="x.png", ctype="image/png")
    assert r.status_code == 400


def test_gif_is_rejected_even_if_named_jpg(client, auth_headers):
    r = post_tree(client, auth_headers, make_image("GIF"), name="x.jpg")
    assert r.status_code == 400


def test_tiny_image_is_rejected(client, auth_headers):
    r = post_tree(client, auth_headers, make_image(size=(50, 50)))
    assert r.status_code == 400


def test_too_big_file_is_rejected(client, auth_headers):
    r = post_tree(client, auth_headers, b"\xff\xd8\xff" + b"0" * (image_intake.MAX_FILE_SIZE + 10))
    assert r.status_code == 400


def test_png_is_accepted_and_shown_as_jpg(client, auth_headers):
    r = post_tree(client, auth_headers, make_image("PNG"), name="a.png", ctype="image/png")
    assert r.status_code == 200, r.text
    assert r.json()["photo_path"].endswith(".jpg")


# ---------- private original + clean public copy ----------
def test_original_is_private_and_copy_has_no_exif(temp_upload_folders):
    img = Image.new("RGB", (400, 300), (10, 200, 10))
    exif = Image.Exif()
    exif[0x010F] = "SecretCameraMaker"          # camera make
    buf = io.BytesIO()
    img.save(buf, "JPEG", exif=exif)
    original_bytes = buf.getvalue()

    saved = image_intake.save_uploaded_image(original_bytes, subfolder="trees")

    assert saved.original_file.startswith(str(temp_upload_folders / "private"))
    assert saved.display_file.startswith(str(temp_upload_folders / "public"))
    with open(saved.original_file, "rb") as f:
        assert f.read() == original_bytes                 # original is untouched
    with Image.open(saved.display_file) as shown:
        assert len(shown.getexif()) == 0                  # public copy has no metadata
    assert len(saved.sha256) == 64


def test_exif_rotation_is_applied_to_display_copy(temp_upload_folders):
    img = Image.new("RGB", (400, 200), (0, 0, 255))
    exif = Image.Exif()
    exif[0x0112] = 6                                      # "rotate 90 degrees"
    buf = io.BytesIO()
    img.save(buf, "JPEG", exif=exif)
    saved = image_intake.save_uploaded_image(buf.getvalue())
    with Image.open(saved.display_file) as shown:
        assert shown.size == (200, 400)


def test_large_photo_is_resized(temp_upload_folders):
    saved = image_intake.save_uploaded_image(make_image(size=(3000, 2000)))
    with Image.open(saved.display_file) as shown:
        assert max(shown.size) <= image_intake.DISPLAY_MAX_SIDE


def test_private_folder_is_not_served(client, auth_headers, temp_upload_folders):
    r = post_tree(client, auth_headers, make_image())
    stem = os.path.basename(r.json()["photo_path"]).split(".")[0]
    assert client.get(f"/private_uploads/trees/{stem}.jpg").status_code == 404
    assert client.get(f"/uploads/trees/{stem}.jpg").status_code in (200, 404)  # public path only


def test_nosniff_header_is_present(client):
    assert client.get("/docs").headers.get("x-content-type-options") == "nosniff"


# ---------- rate limit ----------
def test_rate_limiter_blocks_after_limit(monkeypatch):
    monkeypatch.delenv("RATE_LIMIT_DISABLED", raising=False)
    limiter = RateLimiter("t", max_calls=3, window_seconds=60)
    for _ in range(3):
        limiter.check("ip1")
    with pytest.raises(Exception) as err:
        limiter.check("ip1")
    assert getattr(err.value, "status_code", None) == 429
    limiter.check("ip2")                                  # another visitor is not blocked


def test_login_rate_limit_end_to_end(client, monkeypatch):
    from app.services.rate_limit import login_limiter
    monkeypatch.delenv("RATE_LIMIT_DISABLED", raising=False)
    login_limiter.reset()
    codes = [client.post("/api/auth/login", json={"email": "a@b.com", "password": "wrongpass1"}).status_code
             for _ in range(11)]
    login_limiter.reset()
    assert codes[:10] == [401] * 10
    assert codes[10] == 429


# ---------- CORS ----------
def test_cors_allows_localhost_and_blocks_other_sites(client):
    ok = client.options("/api/trees/", headers={
        "Origin": "http://localhost:5500", "Access-Control-Request-Method": "POST"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5500"
    bad = client.options("/api/trees/", headers={
        "Origin": "https://evil.example.com", "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in bad.headers
