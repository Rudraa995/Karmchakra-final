"""AI proof-photo verification for karma submissions.

When a user submits karma with proof photos, this module asks a vision
model (OpenRouter free chain, same models as Karma Guru chat) whether
each photo looks like a real photograph or an AI-generated/fake image.

Verdicts:
  - "real"         -> submission is saved as verified (points awarded)
  - "ai_generated" -> submission is rejected, nothing is saved,
                      no points are awarded
  - "unknown"      -> AI unreachable / no key / unsure: the submission
                      falls back to the previous pending flow

The check is deliberately conservative: imperfect, blurry or dark real
photos must pass; only clear AI-generation signs produce a rejection.
"""

import base64
import io
import json
import os
import re

import httpx
from PIL import Image

# Same free vision chain as the Karma Guru chat (frontend openrouter.ts),
# ordered for verification: the fast VL specialist first, router last.
FREE_VISION_MODELS = [
    "nvidia/nemotron-3.5-super-vl:free",
    "google/gemma-4-31b-it:free",
    "google/gemma-4-26b-a4b-it:free",
    "openrouter/free",
]

FAKE_PHOTO_MESSAGE = (
    "This photo looks AI-generated/fake, so this karma was not submitted "
    "and no Mudrā were added. Please upload a real photo of your karma."
)

MAX_VERIFY_PHOTOS = 3
PER_MODEL_TIMEOUT = 30.0

_SYSTEM_PROMPT = (
    "You verify proof photos for KarmChakra, a platform that rewards "
    "real-world good actions. Decide whether the photo is a REAL photograph "
    "taken in the physical world, or an AI-GENERATED / fake image.\n"
    "Real phone photos are often imperfect: blurry, dark, tilted, cluttered. "
    "Do NOT reject those.\n"
    "Choose ai_generated ONLY with clear signs such as: extra or merged "
    "fingers/limbs, impossible physics or anatomy, plastic airbrushed skin, "
    "gibberish text, objects melting into each other, or surreal blending "
    "that could not exist in reality. Paintings, digital illustrations, "
    "3D renders, cartoons and other digital artwork are NOT real "
    "photographs: choose ai_generated for those. Unusual composition, odd "
    "lighting, occlusion (an object partly covering another), motion blur "
    "or a strange angle are NOT by themselves proof of AI generation — "
    "name a concrete impossible artifact before choosing ai_generated; "
    "when in doubt, choose uncertain.\n"
    "If you are not sure, choose uncertain.\n"
    'Reply with ONLY one JSON object: '
    '{"verdict": "real" | "ai_generated" | "uncertain", "reason": "one short sentence"}'
)


class FakePhotoError(ValueError):
    """The proof photo looks AI-generated; submission must be rejected."""


def _provider_configs() -> list[tuple[str, str, bool]]:
    """Return available provider configs in priority order (OpenAI first, then OpenRouter, then legacy)."""
    configs: list[tuple[str, str, bool]] = []
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if openai_key:
        base_url = (os.getenv("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
        configs.append((openai_key, base_url, "openrouter.ai" in base_url))
    openrouter_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    if openrouter_key:
        configs.append((openrouter_key, "https://openrouter.ai/api/v1", True))
    legacy_key = os.getenv("GURU_LLM_API_KEY", "").strip()
    if legacy_key:
        base_url = (os.getenv("GURU_LLM_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
        configs.append((legacy_key, base_url, "openrouter.ai" in base_url))
    return configs


def _provider_config() -> tuple[str, str, bool] | None:
    configs = _provider_configs()
    return configs[0] if configs else None


def _models_for(base_url: str) -> list[str]:
    forced = os.getenv("VERIFY_MODEL", "").strip() or os.getenv(
        "OPENROUTER_MODEL", ""
    ).strip()
    if forced:
        return [forced]
    if "openrouter.ai" in base_url:
        return FREE_VISION_MODELS
    if "openai.com" in base_url:
        return [os.getenv("OPENAI_VISION_MODEL", "").strip() or "gpt-4o"]
    return [os.getenv("GURU_LLM_MODEL", "").strip() or "gpt-4o-mini"]


def _image_data_url(file_path: str) -> str | None:
    """Downscale to a vision-friendly JPEG data URL (max 1024px side)."""
    try:
        with Image.open(file_path) as image:
            image = image.convert("RGB")
            image.thumbnail((1024, 1024))
            buffer = io.BytesIO()
            image.save(buffer, "JPEG", quality=80)
    except Exception:
        return None
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{encoded}"


def _parse_verdict(content: str) -> tuple[str, str]:
    match = re.search(r"\{.*\}", content, flags=re.DOTALL)
    if not match:
        return "uncertain", ""
    try:
        parsed = json.loads(match.group(0))
    except Exception:
        return "uncertain", ""
    verdict = str(parsed.get("verdict", "")).strip().lower()
    reason = str(parsed.get("reason", "")).strip()[:200]
    if verdict in {"real", "ai_generated", "fake", "uncertain"}:
        return ("ai_generated" if verdict == "fake" else verdict), reason
    return "uncertain", reason


async def _ask_model(
    client: httpx.AsyncClient,
    api_key: str,
    base_url: str,
    is_openrouter: bool,
    model: str,
    image_urls: list[str],
    hint: str,
) -> tuple[str, str]:
    content: list[dict] = [
        {"type": "text", "text": f"Proof for this karma submission: {hint}"}
    ]
    for url in image_urls:
        content.append({"type": "image_url", "image_url": {"url": url}})

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    if is_openrouter:
        headers["HTTP-Referer"] = os.getenv(
            "OPENROUTER_HTTP_REFERER", "http://localhost:3100"
        )
        headers["X-Title"] = "KarmChakra Karma Verification"

    payload: dict = {
        "model": model,
        "temperature": 0.1,
        "max_tokens": 600,
        "messages": [
            {"role": "system", "content": _SYSTEM_PROMPT},
            {"role": "user", "content": content},
        ],
    }
    if is_openrouter:
        # Some free router models reason silently and would spend the
        # whole token budget before answering; keep the verdict visible.
        payload["reasoning"] = {"exclude": True}

    response = await client.post(
        f"{base_url}/chat/completions",
        headers=headers,
        json=payload,
        timeout=PER_MODEL_TIMEOUT,
    )
    if response.status_code != 200:
        raise RuntimeError(f"vision model {model} responded {response.status_code}")

    data = response.json()
    text = data.get("choices", [{}])[0].get("message", {}).get("content", "")
    return _parse_verdict(text if isinstance(text, str) else "")


async def verify_photos(file_paths: list[str], hint: str) -> tuple[str, str]:
    """Return (verdict, reason). Verdict: real | ai_generated | unknown."""
    configs = _provider_configs()
    if not configs:
        return "unknown", "verification AI key is not configured"

    image_paths = [
        path for path in file_paths[:MAX_VERIFY_PHOTOS] if path.lower().endswith((".jpg", ".jpeg", ".png"))
    ]
    if not image_paths:
        return "unknown", "no image proof to verify"

    image_urls = []
    for path in image_paths:
        url = _image_data_url(path)
        if url:
            image_urls.append(url)
    if not image_urls:
        return "unknown", "photo could not be prepared for verification"

    for api_key, base_url, is_openrouter in configs:
        models = _models_for(base_url)
        fake_votes = 0
        fake_reason = ""
        async with httpx.AsyncClient() as client:
            for model in models:
                try:
                    verdict, reason = await _ask_model(
                        client, api_key, base_url, is_openrouter, model, image_urls, hint
                    )
                except Exception as error:  # busy / rate-limited / retired model
                    print(f"photo verification model {model} failed: {error}")
                    continue
                if verdict == "real" and fake_votes == 0:
                    return "real", reason
                if verdict == "ai_generated":
                    fake_votes += 1
                    fake_reason = reason
                    artwork_words = (
                        "illustration",
                        "painting",
                        "artwork",
                        "digital art",
                        "3d render",
                        "cartoon",
                        "not a real photograph",
                        "not a photograph",
                    )
                    if any(word in reason.lower() for word in artwork_words):
                        return "ai_generated", fake_reason
                    if fake_votes >= 2:
                        return "ai_generated", fake_reason

        if fake_votes == 1 and len(models) == 1:
            return "ai_generated", fake_reason

    return "unknown", "verification AI was unsure or unavailable"


async def enforce_real_photo(file_paths: list[str], hint: str) -> str:
    """Gate a submission on AI photo verification.

    Returns "verified" when the AI confirms a real photo, "pending" when
    verification is unavailable/unsure (previous behaviour), and raises
    FakePhotoError when the photo looks AI-generated.
    """
    verdict, reason = await verify_photos(file_paths, hint)
    if verdict == "ai_generated":
        detail = f" {reason}" if reason else ""
        raise FakePhotoError(FAKE_PHOTO_MESSAGE + detail)
    return "verified" if verdict == "real" else "pending"
