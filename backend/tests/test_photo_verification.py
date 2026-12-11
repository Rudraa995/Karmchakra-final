"""Unit tests for the AI photo-verification parsing/gating logic.

No network: these cover verdict parsing and the no-key fallback only.
The live vision behaviour is exercised manually against the real API.
"""

import asyncio

from app.services.photo_verification import (
    FakePhotoError,
    _parse_verdict,
    enforce_real_photo,
)


def test_parse_real():
    verdict, reason = _parse_verdict('{"verdict": "real", "reason": "natural light"}')
    assert verdict == "real"
    assert reason == "natural light"


def test_parse_ai_generated():
    verdict, _ = _parse_verdict('{"verdict": "ai_generated", "reason": "extra fingers"}')
    assert verdict == "ai_generated"


def test_parse_fake_alias():
    verdict, _ = _parse_verdict('{"verdict": "fake", "reason": "digital painting"}')
    assert verdict == "ai_generated"


def test_parse_fenced_json():
    verdict, _ = _parse_verdict('```json\n{"verdict": "real", "reason": "ok"}\n```')
    assert verdict == "real"


def test_parse_garbage_is_uncertain():
    verdict, _ = _parse_verdict("this photo looks fine to me")
    assert verdict == "uncertain"


def test_no_key_falls_back_to_pending(monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    monkeypatch.delenv("GURU_LLM_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    # Even a fake-sounding path must not be rejected when AI is unconfigured:
    # the submission proceeds through the previous pending flow.
    result = asyncio.run(enforce_real_photo(["/does/not/matter.jpg"], "test"))
    assert result == "pending"
