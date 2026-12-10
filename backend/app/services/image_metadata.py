"""Phase 3: read facts (metadata) and fingerprints from the PRIVATE ORIGINAL photo.

IMPORTANT (honest limits):
  * These are FACTS and HINTS, not a verdict. Missing EXIF is common (WhatsApp, screenshots,
    many phones strip it) so "no EXIF" alone never rejects a photo.
  * EXIF can be edited or faked by a determined person. We only use it as one signal later.
  * The C2PA check here only looks for the C2PA/JUMBF marker bytes. It does NOT validate the
    signature. It means "this file claims to carry Content Credentials".

Fingerprints:
  * sha256: identical file bytes (exact duplicate).
  * dhash : 64-bit "difference hash" of the picture (similar-looking picture, even after resize
            or re-save). Compare two hashes with hamming_distance(); small number = similar.
Everything uses only Pillow (free, already installed). No extra package.
"""
import hashlib
import io
import json
from dataclasses import dataclass, field
from typing import Optional

from PIL import Image, ImageOps

EXIF_IFD = 0x8769
GPS_IFD = 0x8825
TAG_MAKE, TAG_MODEL, TAG_SOFTWARE, TAG_DATETIME = 0x010F, 0x0110, 0x0131, 0x0132
TAG_DATETIME_ORIGINAL = 0x9003


@dataclass
class ImageFacts:
    sha256: str
    dhash: Optional[str] = None
    exif_present: bool = False
    exif_make: Optional[str] = None
    exif_model: Optional[str] = None
    exif_software: Optional[str] = None
    exif_datetime: Optional[str] = None      # as written by the camera, e.g. "2026:11:20 10:30:00"
    exif_gps_lat: Optional[float] = None
    exif_gps_lon: Optional[float] = None
    c2pa_marker: bool = False
    notes: list = field(default_factory=list)

    def extra_json(self) -> str:
        return json.dumps({"notes": self.notes})


def compute_dhash(image: Image.Image) -> str:
    """64-bit difference hash as 16 hex characters."""
    gray = ImageOps.exif_transpose(image).convert("L").resize((9, 8), Image.LANCZOS)
    px = gray.tobytes()                       # 72 bytes, row by row
    bits = 0
    for row in range(8):
        for col in range(8):
            bits = (bits << 1) | (1 if px[row * 9 + col] > px[row * 9 + col + 1] else 0)
    return f"{bits:016x}"


def hamming_distance(hash_a: str, hash_b: str) -> int:
    """How many of the 64 bits differ. 0 = same picture; about <= 8-10 = very similar."""
    return bin(int(hash_a, 16) ^ int(hash_b, 16)).count("1")


def _clean(value) -> Optional[str]:
    if value is None:
        return None
    if isinstance(value, bytes):
        value = value.decode("utf-8", "ignore")
    value = str(value).replace("\x00", "").strip()
    return value[:100] or None


def _to_degrees(parts, ref) -> Optional[float]:
    try:
        deg, minutes, seconds = (float(p) for p in parts)
        value = deg + minutes / 60 + seconds / 3600
        if str(ref).upper() in ("S", "W"):
            value = -value
        return round(value, 6)
    except Exception:
        return None


def extract_image_facts(file_data: bytes) -> ImageFacts:
    """Read fingerprints + metadata from the original bytes. Never raises."""
    facts = ImageFacts(sha256=hashlib.sha256(file_data).hexdigest())

    facts.c2pa_marker = b"jumb" in file_data and b"c2pa" in file_data

    try:
        with Image.open(io.BytesIO(file_data)) as image:
            image.load()
            facts.dhash = compute_dhash(image)

            exif = image.getexif()
            if len(exif):
                facts.exif_present = True
                try:
                    sub = exif.get_ifd(EXIF_IFD)
                except Exception:
                    sub = {}
                facts.exif_make = _clean(exif.get(TAG_MAKE))
                facts.exif_model = _clean(exif.get(TAG_MODEL))
                facts.exif_software = _clean(exif.get(TAG_SOFTWARE))
                facts.exif_datetime = _clean(sub.get(TAG_DATETIME_ORIGINAL) or exif.get(TAG_DATETIME))

                try:
                    gps = exif.get_ifd(GPS_IFD)
                except Exception:
                    gps = {}
                if gps.get(2) and gps.get(4):
                    facts.exif_gps_lat = _to_degrees(gps[2], gps.get(1, "N"))
                    facts.exif_gps_lon = _to_degrees(gps[4], gps.get(3, "E"))
                    if facts.exif_gps_lat is None or facts.exif_gps_lon is None:
                        facts.notes.append("GPS tags exist but could not be read")
            else:
                facts.notes.append("no EXIF metadata (common for WhatsApp/screenshots; not proof of anything)")
    except Exception as error:   # metadata must never block an upload
        facts.notes.append(f"metadata read failed: {type(error).__name__}")

    return facts
