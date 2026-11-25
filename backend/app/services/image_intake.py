"""Safe handling of uploaded photos.

What this module does for every uploaded photo:
  1. Checks the REAL file content with Pillow (not only the file name or the
     "Content-Type" header, which a user can fake).
  2. Rejects files that are too big, too small, or have too many pixels
     (a "decompression bomb" is a tiny file that expands into a huge image).
  3. Saves the ORIGINAL file, byte for byte, in a PRIVATE folder that the web server
     does not publish. Later phases read EXIF/GPS metadata from this original.
  4. Saves a clean DISPLAY COPY (re-encoded JPEG, no EXIF/GPS) in the public uploads
     folder. Only this copy is shown to users.

The original and the display copy share the same random name (the "stem"), so they
can be linked later, e.g. 3f9a....jpg (public) and 3f9a....png (private).
"""
import hashlib
import io
import os
import uuid
import warnings
from dataclasses import dataclass

from PIL import Image, ImageOps

# ---- Limits (change here if needed) ----
MAX_FILE_SIZE = 10 * 1024 * 1024      # 10 MB
MAX_PIXELS = 40_000_000               # 40 megapixels
MIN_SIDE = 100                        # pixels; smaller than this is not a usable photo
DISPLAY_MAX_SIDE = 1600               # display copy is resized to fit inside 1600 x 1600
DISPLAY_JPEG_QUALITY = 85
ALLOWED_FORMATS = {"JPEG": ".jpg", "PNG": ".png"}   # the REAL formats we accept

APP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # backend/app
PUBLIC_UPLOAD_ROOT = os.path.join(APP_DIR, "uploads")                    # served at /uploads
PRIVATE_UPLOAD_ROOT = os.path.join(APP_DIR, "private_uploads")           # NOT served

Image.MAX_IMAGE_PIXELS = MAX_PIXELS


class ImageRejected(ValueError):
    """The photo cannot be accepted. The message is safe to show to the user."""


@dataclass
class SavedImage:
    display_url_path: str      # e.g. "/uploads/trees/<stem>.jpg"  (store this in the database)
    display_file: str          # full path on disk of the public display copy
    original_file: str         # full path on disk of the private original
    stem: str                  # random name shared by both files
    real_format: str           # "JPEG" or "PNG" (what the file REALLY is)
    width: int
    height: int
    sha256: str                # fingerprint of the original file


def _open_and_check(file_data: bytes) -> Image.Image:
    """Return a fully loaded Pillow image, or raise ImageRejected."""
    if not file_data:
        raise ImageRejected("The uploaded image is empty.")
    if len(file_data) > MAX_FILE_SIZE:
        raise ImageRejected("Image size cannot exceed 10 MB.")

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            probe = Image.open(io.BytesIO(file_data))
            real_format = probe.format
            probe.verify()                       # quick structure check
            image = Image.open(io.BytesIO(file_data))   # verify() closes the file, so reopen
            image.load()                         # decode every pixel; fails on broken/truncated files
    except (Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise ImageRejected("This image has too many pixels. Please upload a smaller photo.")
    except Exception:
        raise ImageRejected("The file is not a valid image. Please upload a JPG or PNG photo.")

    if real_format not in ALLOWED_FORMATS:
        raise ImageRejected("Only real JPG, JPEG and PNG images are allowed.")

    width, height = image.size
    if min(width, height) < MIN_SIDE:
        raise ImageRejected(f"The image is too small. Each side must be at least {MIN_SIDE} pixels.")
    if width * height > MAX_PIXELS:
        raise ImageRejected("This image has too many pixels. Please upload a smaller photo.")

    return image


def _make_display_copy(image: Image.Image) -> Image.Image:
    """Build a clean copy: correct rotation, no metadata, JPEG-ready (RGB), not too large."""
    image = ImageOps.exif_transpose(image)       # apply the camera's rotation BEFORE metadata is dropped

    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        rgba = image.convert("RGBA")
        background = Image.new("RGB", rgba.size, (255, 255, 255))
        background.paste(rgba, mask=rgba.split()[-1])
        image = background
    else:
        image = image.convert("RGB")

    image.thumbnail((DISPLAY_MAX_SIDE, DISPLAY_MAX_SIDE))
    return image


def save_uploaded_image(file_data: bytes, subfolder: str = "trees") -> SavedImage:
    """Validate the photo, then save the private original and the public display copy."""
    image = _open_and_check(file_data)
    real_format = image.format
    width, height = image.size
    sha256 = hashlib.sha256(file_data).hexdigest()

    display_image = _make_display_copy(image)

    stem = uuid.uuid4().hex
    public_dir = os.path.join(PUBLIC_UPLOAD_ROOT, subfolder)
    private_dir = os.path.join(PRIVATE_UPLOAD_ROOT, subfolder)
    os.makedirs(public_dir, exist_ok=True)
    os.makedirs(private_dir, exist_ok=True)

    original_file = os.path.join(private_dir, stem + ALLOWED_FORMATS[real_format])
    display_file = os.path.join(public_dir, stem + ".jpg")

    try:
        with open(original_file, "wb") as f:
            f.write(file_data)                                    # untouched original
        display_image.save(display_file, "JPEG", quality=DISPLAY_JPEG_QUALITY, optimize=True)
    except Exception:
        for path in (original_file, display_file):
            if os.path.exists(path):
                os.remove(path)
        raise

    return SavedImage(
        display_url_path=f"/uploads/{subfolder}/{stem}.jpg",
        display_file=display_file,
        original_file=original_file,
        stem=stem,
        real_format=real_format,
        width=width,
        height=height,
        sha256=sha256,
    )


def remove_saved_image(saved: SavedImage) -> None:
    """Delete both files (used when saving the database record fails)."""
    for path in (saved.display_file, saved.original_file):
        try:
            if os.path.exists(path):
                os.remove(path)
        except OSError:
            pass
