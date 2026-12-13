"""Provenance / AI-generation signature verification.

Checks supported provider-specific signals:
  - OpenAI Content Provenance API (if configured): calls the endpoint with the
    ORIGINAL image bytes and records issuer/model/timestamp.
  - C2PA Content Credentials: detects the C2PA/JUMBF marker in the file and
    reports marker presence. Full signature validation requires the optional
    `c2pa` Python package (not installed by default); without it we report
    "marker_present_unvalidated".
  - SynthID (Google): there is NO publicly available universal detection API.
    We report "not_available" and never claim authenticity from its absence.

Honest limits:
  - OpenAI provenance only covers OpenAI-generated content; a NOT_DETECTED
    result is NOT proof of a genuine photograph.
  - C2PA marker presence alone is not proof of authenticity (markers can be
    stripped or forged); only a *validated* signature counts.
  - Missing provenance never auto-rejects by itself; it only contributes to
    the overall review recommendation.
"""
import os
import io
import json
import hashlib
from dataclasses import dataclass, field
from typing import Optional, Any

import httpx
from PIL import Image

OPENAI_PROVENANCE_URL = os.getenv(
    "OPENAI_PROVENANCE_URL", "https://api.openai.com/v1/content_provenance"
)
OPENAI_PROVENANCE_KEY = os.getenv("OPENAI_PROVENANCE_API_KEY", "") or os.getenv("OPENAI_API_KEY", "")


@dataclass
class ProvenanceResult:
    openai_status: str = "not_checked"          # detected | not_detected | service_unavailable | error
    openai_issuer: Optional[str] = None
    openai_model: Optional[str] = None
    openai_timestamp: Optional[str] = None
    openai_raw: Optional[dict] = None

    c2pa_marker: bool = False
    c2pa_status: str = "missing"               # missing | marker_present_unvalidated | valid | invalid
    c2pa_issuer: Optional[str] = None

    synthid_status: str = "not_available"      # not_available | detected | not_detected

    overall_ai_signal: str = "none"            # none | openai_detected | c2pa_present | inconclusive
    provider_attribution: Optional[str] = None # only set when a verified provider signal exists
    notes: list = field(default_factory=list)

    def to_dict(self) -> dict:
        return {
            "openai_status": self.openai_status,
            "openai_issuer": self.openai_issuer,
            "openai_model": self.openai_model,
            "openai_timestamp": self.openai_timestamp,
            "openai_raw": self.openai_raw,
            "c2pa_marker": self.c2pa_marker,
            "c2pa_status": self.c2pa_status,
            "c2pa_issuer": self.c2pa_issuer,
            "synthid_status": self.synthid_status,
            "overall_ai_signal": self.overall_ai_signal,
            "provider_attribution": self.provider_attribution,
            "notes": self.notes,
        }


async def check_openai_provenance(file_data: bytes, filename: str = "image.jpg") -> dict:
    """Call the OpenAI Content Provenance API if configured. Returns a dict."""
    if not OPENAI_PROVENANCE_KEY:
        return {"status": "service_unavailable", "reason": "OPENAI_PROVENANCE_API_KEY not configured"}

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            files = {"file": (filename, file_data)}
            headers = {"Authorization": f"Bearer {OPENAI_PROVENANCE_KEY}"}
            response = await client.post(OPENAI_PROVENANCE_URL, headers=headers, files=files)
        if response.status_code == 404:
            return {"status": "service_unavailable", "reason": "endpoint not found (API may not be available)"}
        if response.status_code != 200:
            return {"status": "error", "reason": f"HTTP {response.status_code}"}
        data = response.json()
        # Expected (hypothetical) shape: {"detected": bool, "issuer":..., "model":..., "timestamp":...}
        detected = bool(data.get("detected", False))
        return {
            "status": "detected" if detected else "not_detected",
            "issuer": data.get("issuer"),
            "model": data.get("model"),
            "timestamp": data.get("timestamp") or data.get("created_at"),
            "raw": data,
        }
    except Exception as e:
        return {"status": "error", "reason": str(type(e).__name__)}


def check_c2pa_marker(file_data: bytes) -> tuple[bool, str]:
    """Detect C2PA/JUMBF marker bytes. Returns (marker_present, status)."""
    marker = b"jumb" in file_data and b"c2pa" in file_data
    if not marker:
        return False, "missing"
    # Without the c2pa library we cannot validate the signature.
    try:
        import c2pa  # noqa: F401
        # If available, a real implementation would validate here.
        return True, "marker_present_unvalidated"
    except ImportError:
        return True, "marker_present_unvalidated"


def check_synthid() -> str:
    """SynthID (Google) has no public universal detection API. Report not_available."""
    return "not_available"


async def verify_provenance(file_data: bytes, filename: str = "image.jpg") -> ProvenanceResult:
    result = ProvenanceResult()

    # C2PA marker
    marker, c2pa_status = check_c2pa_marker(file_data)
    result.c2pa_marker = marker
    result.c2pa_status = c2pa_status

    # OpenAI provenance
    oa = await check_openai_provenance(file_data, filename)
    result.openai_status = oa.get("status", "error")
    result.openai_issuer = oa.get("issuer")
    result.openai_model = oa.get("model")
    result.openai_timestamp = oa.get("timestamp")
    result.openai_raw = oa.get("raw")

    # SynthID
    result.synthid_status = check_synthid()

    # Overall signal + provider attribution (only on verified provider signal)
    if result.openai_status == "detected":
        result.overall_ai_signal = "openai_detected"
        result.provider_attribution = "OpenAI"
        result.notes.append("OpenAI provenance signal detected; image likely AI-generated by OpenAI.")
    elif result.c2pa_marker:
        result.overall_ai_signal = "c2pa_present"
        result.notes.append("C2PA marker present but signature not validated; treat as unverified provenance.")
    else:
        result.overall_ai_signal = "none"
        result.notes.append("No provider-specific AI provenance signal detected. This is NOT proof of a genuine photograph.")

    if result.openai_status in ("service_unavailable", "error"):
        result.notes.append(f"OpenAI provenance check: {result.openai_status} ({oa.get('reason', '')}).")
    if result.synthid_status == "not_available":
        result.notes.append("SynthID verification not available (no public universal API).")

    return result
