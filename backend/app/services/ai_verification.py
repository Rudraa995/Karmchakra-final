"""Unified AI image verification for KarmaChakra submissions.

Combines seven checks:
  1. Image understanding (vision model description)
  2. Activity matching (vision model vs claimed activity + description)
  3. Image quality (blur, brightness, resolution via OpenCV/Pillow)
  4. Irrelevant image detection (part of activity matching)
  5. Duplicate detection (SHA-256 exact + dHash similar, cross-user/category)
  6. Suspicious metadata (EXIF/GPS/C2PA/software scoring)
  7. AI-generated / manipulated detection (vision model)

Returns a structured result with a recommendation:
  - "verified"   : acceptable, may be auto-approved by AI (admin still final)
  - "needs_review": suspicious/uncertain, saved as pending
  - "rejected"   : clear failure, submission must not be saved
"""
import base64
import io
import json
import os
import re
from dataclasses import dataclass, field
from typing import Optional

import cv2
import httpx
import numpy as np
from PIL import Image

from .image_metadata import ImageFacts, extract_image_facts, hamming_distance
from .photo_verification import _provider_config, _models_for, _image_data_url

# Quality thresholds
MIN_BLUR_VARIANCE = 40.0       # below = blurry
MIN_BRIGHTNESS = 30.0          # 0-255 mean gray; below = too dark
MAX_BRIGHTNESS = 245.0         # above = overexposed
MIN_SIDE_PX = 200
MAX_SIMILAR_HAMMING = 10       # dHash distance <= this => similar


@dataclass
class QualityResult:
    width: int
    height: int
    blur_variance: float
    brightness: float
    quality: str = "good"          # good | acceptable | poor
    issues: list = field(default_factory=list)


def check_quality(file_data: bytes) -> QualityResult:
    try:
        arr = np.frombuffer(file_data, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("decode failed")
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        blur = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        brightness = float(gray.mean())
        h, w = img.shape[:2]
    except Exception:
        # fallback to Pillow
        try:
            im = Image.open(io.BytesIO(file_data)).convert("L")
            w, h = im.size
            arr = np.array(im)
            blur = float(cv2.Laplacian(arr, cv2.CV_64F).var()) if False else 0.0
            brightness = float(arr.mean())
        except Exception:
            w, h = 0, 0
            blur = 0.0
            brightness = 0.0

    issues = []
    if min(w, h) < MIN_SIDE_PX:
        issues.append("image resolution is very low")
    if blur < MIN_BLUR_VARIANCE and blur > 0:
        issues.append("image appears blurry")
    if brightness < MIN_BRIGHTNESS:
        issues.append("image is too dark")
    if brightness > MAX_BRIGHTNESS:
        issues.append("image is overexposed")

    if not issues:
        quality = "good"
    elif len(issues) == 1:
        quality = "acceptable"
    else:
        quality = "poor"

    return QualityResult(
        width=w, height=h, blur_variance=round(blur, 2),
        brightness=round(brightness, 2), quality=quality, issues=issues,
    )


@dataclass
class DuplicateResult:
    exact_duplicate: bool = False
    similar_matches: list = field(default_factory=list)   # list of {sha256, user_id, distance}
    is_duplicate: bool = False
    cross_user: bool = False


def check_duplicates(db, user_id: Optional[int], facts: ImageFacts, category: str) -> DuplicateResult:
    result = DuplicateResult()
    try:
        from ..models import ImageAsset
    except Exception:
        return result

    # exact sha256
    exact = db.query(ImageAsset).filter(ImageAsset.sha256 == facts.sha256).first()
    if exact is not None:
        result.exact_duplicate = True
        result.is_duplicate = True
        if exact.user_id is not None and user_id is not None and exact.user_id != user_id:
            result.cross_user = True
        result.similar_matches.append({
            "sha256": exact.sha256, "user_id": exact.user_id,
            "distance": 0, "type": "exact",
        })
        return result

    # similar dhash
    if facts.dhash:
        candidates = db.query(ImageAsset).filter(ImageAsset.dhash.isnot(None)).all()
        for c in candidates:
            try:
                dist = hamming_distance(facts.dhash, c.dhash)
            except Exception:
                continue
            if dist <= MAX_SIMILAR_HAMMING:
                result.similar_matches.append({
                    "sha256": c.sha256, "user_id": c.user_id,
                    "distance": dist, "type": "similar",
                })
                result.is_duplicate = True
                if c.user_id is not None and user_id is not None and c.user_id != user_id:
                    result.cross_user = True

    return result


def check_metadata_suspicious(facts: ImageFacts) -> dict:
    indicators = []
    score = 0
    if not facts.exif_present:
        indicators.append("no EXIF metadata (common for WhatsApp/screenshots; not proof of fraud)")
    if facts.exif_software:
        sw = facts.exif_software.lower()
        if any(w in sw for w in ("photoshop", "gimp", "lightroom", "snapseed", "picsart", "canva")):
            indicators.append(f"editing software detected: {facts.exif_software}")
            score += 2
    if facts.c2pa_marker:
        indicators.append("C2PA content credentials marker present")
    if facts.exif_gps_lat is None and facts.exif_gps_lon is None and facts.exif_present:
        indicators.append("EXIF present but no GPS data")
    # datetime sanity
    if facts.exif_datetime:
        indicators.append(f"EXIF datetime: {facts.exif_datetime}")

    suspicious = score >= 2
    return {
        "suspicious": suspicious,
        "indicators": indicators,
        "score": score,
    }


# ---------- Vision analysis (activity matching + fake detection) ----------

_VISION_PROMPT = (
    "You are verifying a proof photo for KarmChakra, a platform that rewards "
    "real-world good actions. Analyze the image carefully.\n"
    "The user claims this photo shows the activity: {activity}.\n"
    "The user's written description: {description}\n\n"
    "Return ONLY a JSON object with these fields:\n"
    "  image_description: short description of what is visible\n"
    "  detected_objects: list of objects/people/animals visible\n"
    "  detected_activity: the main activity shown (e.g. tree planting, animal feeding)\n"
    "  activity_match: true if the image clearly matches the claimed activity, false otherwise\n"
    "  relevance_score: 0-100 how relevant the image is as evidence for the claim\n"
    "  irrelevant: true if the image has no connection to the claim\n"
    "  ai_generated: classify the image. Use \"potentially_ai_generated\" if you see ANY sign of AI generation (too-perfect lighting, plastic skin, extra fingers, gibberish text, surreal blending, illustration/cartoon/3D render style, no camera noise, overly smooth gradients). Use \"potentially_manipulated\" if edited/composited. Use \"likely_authentic\" ONLY for genuine real photographs with natural imperfections. When in doubt between authentic and AI, choose \"potentially_ai_generated\".\n"
    "  ai_reason: one short sentence\n"
    "  verdict: \"real\" | \"ai_generated\" | \"uncertain\"\n"
    'Example: {"image_description":"...","detected_objects":["tree","person"],"detected_activity":"tree planting","activity_match":true,"relevance_score":85,"irrelevant":false,"ai_generated":"likely_authentic","ai_reason":"...","verdict":"real"}'
)


async def vision_analyze(file_path: str, claimed_activity: str, description: str) -> dict:
    from .photo_verification import _provider_configs, _models_for, _image_data_url

    data_url = _image_data_url(file_path)
    if not data_url:
        return {
            "image_description": "", "detected_objects": [], "detected_activity": "",
            "activity_match": None, "relevance_score": None, "irrelevant": False,
            "ai_generated": "inconclusive", "ai_reason": "photo could not be prepared",
            "verdict": "uncertain",
        }

    prompt = _VISION_PROMPT.replace("{activity}", claimed_activity).replace("{description}", description or "")

    configs = _provider_configs()
    if not configs:
        return {
            "image_description": "", "detected_objects": [], "detected_activity": "",
            "activity_match": None, "relevance_score": None, "irrelevant": False,
            "ai_generated": "inconclusive", "ai_reason": "vision AI key not configured",
            "verdict": "uncertain",
        }

    result = None
    async with httpx.AsyncClient() as client:
        for api_key, base_url, is_openrouter in configs:
            models = _models_for(base_url)
            for model in models:
                try:
                    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
                    if is_openrouter:
                        headers["HTTP-Referer"] = os.getenv("OPENROUTER_HTTP_REFERER", "http://localhost:3100")
                        headers["X-Title"] = "KarmChakra Image Verification"
                    payload = {
                        "model": model,
                        "temperature": 0.1,
                        "max_tokens": 1500,
                        "messages": [
                            {"role": "system", "content": "You are a careful image verification assistant. Reply with ONLY a JSON object."},
                            {"role": "user", "content": [
                                {"type": "text", "text": prompt},
                                {"type": "image_url", "image_url": {"url": data_url}},
                            ]},
                        ],
                    }
                    if is_openrouter:
                        payload["reasoning"] = {"exclude": True}
                    response = await client.post(
                        f"{base_url}/chat/completions", headers=headers, json=payload,
                        timeout=30.0,
                    )
                    if response.status_code != 200:
                        continue
                    data = response.json()
                    text = data.get("choices", [{}])[0].get("message", {}).get("content", "") or ""
                    match = re.search(r"\{.*\}", text, flags=re.DOTALL)
                    if match:
                        parsed = json.loads(match.group(0))
                        result = {
                            "image_description": str(parsed.get("image_description", "")).strip()[:500],
                            "detected_objects": [str(x) for x in (parsed.get("detected_objects") or [])][:20],
                            "detected_activity": str(parsed.get("detected_activity", "")).strip()[:200],
                            "activity_match": bool(parsed.get("activity_match", False)),
                            "relevance_score": _clamp_score(parsed.get("relevance_score")),
                            "irrelevant": bool(parsed.get("irrelevant", False)),
                            "ai_generated": str(parsed.get("ai_generated", "inconclusive")).strip().lower(),
                            "ai_reason": str(parsed.get("ai_reason", "")).strip()[:300],
                            "verdict": str(parsed.get("verdict", "uncertain")).strip().lower(),
                        }
                        break
                except Exception as e:
                    print(f"vision analyze model {model} failed: {e}")
                    continue
            if result is not None:
                break

    if result is None:
        result = {
            "image_description": "", "detected_objects": [], "detected_activity": "",
            "activity_match": None, "relevance_score": None, "irrelevant": False,
            "ai_generated": "inconclusive", "ai_reason": "vision AI was unsure or unavailable",
            "verdict": "uncertain",
        }
    return result


def _clamp_score(v):
    try:
        n = int(v)
    except (TypeError, ValueError):
        try:
            n = int(float(v))
        except (TypeError, ValueError):
            return None
    return max(0, min(100, n))


# ---------- Combined verification ----------

async def verify_image(
    db,
    user_id: Optional[int],
    file_data: bytes,
    saved_image,
    claimed_activity: str,
    description: str,
    category: str = "general",
) -> dict:
    """Run all checks and return a structured result dict."""
    facts = extract_image_facts(file_data)

    quality = check_quality(file_data)
    duplicates = check_duplicates(db, user_id, facts, category)
    metadata = check_metadata_suspicious(facts)

    vision = await vision_analyze(saved_image.display_file, claimed_activity, description)

    # Provenance / AI-generation signature check (uses ORIGINAL bytes).
    from .provenance_verification import verify_provenance
    provenance = None
    try:
        _fn = os.path.basename(getattr(saved_image, "original_file", "image.jpg"))
        provenance = await verify_provenance(file_data, _fn or "image.jpg")
    except Exception as e:
        print(f"provenance check failed: {e}")
        provenance = None

    # Decision logic
    reject = False
    reject_reason = ""
    recommendation = "needs_review"

    # Exact duplicate -> reject
    if duplicates.exact_duplicate:
        reject = True
        reject_reason = "This exact image has already been submitted (duplicate)."
        recommendation = "rejected"
    # Similar duplicate (cross-user) -> reject
    elif duplicates.is_duplicate and duplicates.cross_user:
        reject = True
        reject_reason = "A very similar image has already been submitted by another user."
        recommendation = "rejected"
    # AI-generated / manipulated -> reject
    elif vision.get("verdict") == "ai_generated":
        reject = True
        reject_reason = "The photo appears to be AI-generated or not a real photograph."
        recommendation = "rejected"
    elif vision.get("ai_generated") in ("potentially_ai_generated", "potentially_manipulated"):
        reject = True
        reject_reason = "The photo shows signs of being AI-generated or digitally manipulated."
        recommendation = "rejected"
    # Verified provider provenance signal (OpenAI/C2PA) -> reject
    elif provenance is not None and provenance.overall_ai_signal in ("openai_detected",):
        reject = True
        reject_reason = "A verified AI-generation provenance signal was detected in the image."
        recommendation = "rejected"
    # Activity mismatch / irrelevant image with high confidence -> reject
    elif (
        (vision.get("activity_match") is False or vision.get("irrelevant") is True)
        and (vision.get("relevance_score") is None or (vision.get("relevance_score") or 0) < 50)
    ):
        reject = True
        reject_reason = (
            f"Image does not match the claimed activity '{claimed_activity}'. "
            f"Detected: {vision.get('detected_activity') or 'unknown'}."
        )
        recommendation = "rejected"
    # Very poor quality -> reject
    elif quality.quality == "poor" and len(quality.issues) >= 2:
        reject = True
        reject_reason = "Image quality is too poor: " + ", ".join(quality.issues) + "."
        recommendation = "rejected"
    else:
        # needs review vs verified
        if (
            vision.get("activity_match") is True
            and (vision.get("relevance_score") or 0) >= 60
            and quality.quality in ("good", "acceptable")
            and not duplicates.is_duplicate
            and not metadata["suspicious"]
            and vision.get("ai_generated") in ("likely_authentic", "inconclusive", "")
        ):
            recommendation = "verified"
        else:
            recommendation = "needs_review"

    # Build explanation
    parts = []
    if vision.get("image_description"):
        parts.append(f"Image shows: {vision['image_description']}.")
    if vision.get("detected_activity"):
        parts.append(f"Detected activity: {vision['detected_activity']}.")
    parts.append(f"Claimed activity: {claimed_activity}.")
    if vision.get("activity_match") is not None:
        parts.append(f"Activity match: {'yes' if vision['activity_match'] else 'no'}.")
    if vision.get("relevance_score") is not None:
        parts.append(f"Relevance score: {vision['relevance_score']}/100.")
    if quality.issues:
        parts.append("Quality issues: " + ", ".join(quality.issues) + ".")
    if duplicates.is_duplicate:
        parts.append("Duplicate image detected.")
    if metadata["indicators"]:
        parts.append("Metadata: " + "; ".join(metadata["indicators"]) + ".")
    if vision.get("ai_reason"):
        parts.append(f"AI assessment: {vision['ai_reason']}")
    if reject_reason:
        parts.append("REJECTED: " + reject_reason)
    explanation = " ".join(parts)

    result = {
        "image_description": vision.get("image_description", ""),
        "detected_objects": vision.get("detected_objects", []),
        "detected_activity": vision.get("detected_activity", ""),
        "claimed_activity": claimed_activity,
        "activity_match": vision.get("activity_match"),
        "relevance_score": vision.get("relevance_score"),
        "image_quality": {
            "quality": quality.quality,
            "width": quality.width,
            "height": quality.height,
            "blur_variance": quality.blur_variance,
            "brightness": quality.brightness,
            "issues": quality.issues,
        },
        "irrelevant_image": vision.get("irrelevant", False),
        "duplicate_detected": duplicates.is_duplicate,
        "duplicate_matches": duplicates.similar_matches,
        "metadata_analysis": {
            "suspicious": metadata["suspicious"],
            "indicators": metadata["indicators"],
            "score": metadata["score"],
            "exif_present": facts.exif_present,
            "exif_make": facts.exif_make,
            "exif_model": facts.exif_model,
            "exif_software": facts.exif_software,
            "exif_datetime": facts.exif_datetime,
            "exif_gps_lat": facts.exif_gps_lat,
            "exif_gps_lon": facts.exif_gps_lon,
            "c2pa_marker": facts.c2pa_marker,
            "dhash": facts.dhash,
            "sha256": facts.sha256,
        },
        "suspicious_indicators": metadata["indicators"],
        "manipulation_assessment": vision.get("ai_generated", "inconclusive"),
        "ai_generated_assessment": vision.get("ai_generated", "inconclusive"),
        "authenticity_assessment": vision.get("ai_generated", "inconclusive"),
        "provenance_analysis": provenance.to_dict() if provenance is not None else None,
        "verification_recommendation": recommendation,
        "explanation": explanation,
        "reject": reject,
        "reject_reason": reject_reason,
    }
    return result
