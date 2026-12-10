"""Phase 3 tests: fingerprints (SHA-256, dHash) and metadata (EXIF, GPS, C2PA marker)."""
import hashlib
import io

from PIL import Image, ImageDraw

from app.services.image_metadata import compute_dhash, extract_image_facts, hamming_distance
from .test_phase2 import TREE_FORM, make_image


def picture(size=(400, 300)):
    img = Image.new("RGB", size, (240, 240, 240))
    d = ImageDraw.Draw(img)
    d.ellipse((50, 40, 250, 240), fill=(20, 120, 40))
    d.rectangle((300, 200, 380, 290), fill=(120, 60, 20))
    return img


def jpeg_bytes(img, **kw):
    buf = io.BytesIO()
    img.save(buf, "JPEG", **kw)
    return buf.getvalue()


def test_sha256_matches_file_bytes():
    data = jpeg_bytes(picture())
    assert extract_image_facts(data).sha256 == hashlib.sha256(data).hexdigest()


def test_dhash_same_for_resized_and_resaved_copy():
    original = picture((800, 600))
    small = original.resize((400, 300))
    a = compute_dhash(Image.open(io.BytesIO(jpeg_bytes(original))))
    b = compute_dhash(Image.open(io.BytesIO(jpeg_bytes(small, quality=60))))
    assert hamming_distance(a, b) <= 6


def test_dhash_differs_for_different_picture():
    other = Image.new("RGB", (400, 300), (255, 255, 255))
    d = ImageDraw.Draw(other)
    d.rectangle((0, 0, 200, 300), fill=(0, 0, 0))
    a = compute_dhash(picture())
    b = compute_dhash(other)
    assert hamming_distance(a, b) > 10


def test_no_exif_is_a_note_not_an_error():
    facts = extract_image_facts(jpeg_bytes(picture()))
    assert facts.exif_present is False
    assert facts.dhash and len(facts.dhash) == 16
    assert any("no EXIF" in n for n in facts.notes)


def test_exif_and_gps_are_read():
    exif = Image.Exif()
    exif[0x010F] = "TestMaker"
    exif[0x0110] = "TestModel"
    exif[0x0131] = "EditorX"
    exif.get_ifd(0x8769)[0x9003] = "2026:11:20 10:30:00"
    gps = exif.get_ifd(0x8825)
    gps[1], gps[2] = "N", (18.0, 31.0, 12.0)
    gps[3], gps[4] = "E", (73.0, 51.0, 0.0)
    facts = extract_image_facts(jpeg_bytes(picture(), exif=exif))
    assert facts.exif_present
    assert (facts.exif_make, facts.exif_model, facts.exif_software) == ("TestMaker", "TestModel", "EditorX")
    assert facts.exif_datetime == "2026:11:20 10:30:00"
    assert abs(facts.exif_gps_lat - 18.52) < 0.001
    assert abs(facts.exif_gps_lon - 73.85) < 0.001


def test_south_west_gps_is_negative():
    exif = Image.Exif()
    gps = exif.get_ifd(0x8825)
    gps[1], gps[2], gps[3], gps[4] = "S", (10.0, 0.0, 0.0), "W", (20.0, 30.0, 0.0)
    facts = extract_image_facts(jpeg_bytes(picture(), exif=exif))
    assert facts.exif_gps_lat == -10.0 and facts.exif_gps_lon == -20.5


def test_c2pa_marker_detected_only_when_present():
    plain = jpeg_bytes(picture())
    assert extract_image_facts(plain).c2pa_marker is False
    assert extract_image_facts(plain + b"jumbf....c2pa").c2pa_marker is True


def test_broken_bytes_never_raise():
    facts = extract_image_facts(b"not an image")
    assert facts.dhash is None and facts.exif_present is False


def test_upload_saves_image_asset_row(client, auth_headers):
    from app.database import SessionLocal
    from app.models import ImageAsset
    data = jpeg_bytes(picture())
    r = client.post("/api/trees/", data=TREE_FORM, files={"tree_photo": ("t.jpg", data, "image/jpeg")},
                    headers=auth_headers)
    assert r.status_code == 200, r.text
    with SessionLocal() as db:
        asset = db.query(ImageAsset).filter_by(tree_submission_id=r.json()["id"]).one()
        assert asset.sha256 == hashlib.sha256(data).hexdigest()
        assert asset.file_size == len(data)
        assert asset.original_path.startswith("trees/")
        assert asset.display_path == r.json()["photo_path"]
        assert asset.user_id is not None
