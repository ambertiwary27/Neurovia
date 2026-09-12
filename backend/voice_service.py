"""Optional Flask voice adapter for browsers without SpeechRecognition.

This service is deliberately provider-based: the UI can keep using browser or
on-device Whisper recognition, while a deployment may plug in IndicConformer
without changing the frontend. Audio is held in memory only and is never logged.
"""
from __future__ import annotations

import os
import tempfile
from dataclasses import dataclass
from typing import Any, Protocol

from flask import Flask, jsonify, request
try:
    from .voice_intents import parse_intent
except ImportError:  # pragma: no cover - supports `python backend/voice_service.py`
    from voice_intents import parse_intent


class TranscriptionProvider(Protocol):
    def transcribe(self, audio: bytes, language: str, filename: str) -> str: ...


@dataclass
class IndicConformerProvider:
    """AI4Bharat IndicConformer adapter, enabled only when installed locally."""

    def transcribe(self, audio: bytes, language: str, filename: str) -> str:
        try:
            from transformers import pipeline  # type: ignore
        except Exception as exc:
            raise RuntimeError("IndicConformer is not installed on this server") from exc
        # The exact checkpoint can be configured per deployment; no API key is used.
        model = os.getenv("INDICCONFORMER_MODEL")
        if not model:
            raise RuntimeError("Set INDICCONFORMER_MODEL to an AI4Bharat checkpoint before enabling server transcription")
        with tempfile.NamedTemporaryFile(suffix=os.path.splitext(filename)[1] or ".webm") as handle:
            handle.write(audio)
            handle.flush()
            recognizer = pipeline("automatic-speech-recognition", model=model)
            result: Any = recognizer(handle.name, generate_kwargs={"language": language})
        text = str(result.get("text", "")).strip() if isinstance(result, dict) else ""
        if not text:
            raise RuntimeError("No speech was detected")
        return text


def create_app(provider: TranscriptionProvider | None = None) -> Flask:
    app = Flask(__name__)
    active_provider = provider or IndicConformerProvider()

    @app.post("/api/voice/transcribe")
    def transcribe():
        upload = request.files.get("audio")
        language = str(request.form.get("language", "en-IN"))
        if upload is None:
            return jsonify({"error": "Please provide an audio recording."}), 400
        try:
            text = active_provider.transcribe(upload.read(), language, upload.filename or "voice.webm")
            return jsonify({"text": text, "language": language, "provider": "indicconformer"})
        except Exception:
            return jsonify({"error": "Voice transcription is unavailable right now. Please use browser speech or try again."}), 503

    @app.post("/api/voice/process")
    def process():
        body = request.get_json(silent=True) or {}
        text = str(body.get("text", "")).strip()
        language = str(body.get("language", "en-IN"))
        if not text:
            return jsonify({"intent": "unknown_command", "language": language, "parameters": {}}), 400
        # The frontend registry remains the source of truth; this is the
        # server-side fallback for browsers that cannot run it locally.
        return jsonify(parse_intent(text, language))

    @app.post("/api/voice/speak")
    def speak():
        return jsonify({"error": "Server TTS is not configured. Use browser speech synthesis."}), 501

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("VOICE_PORT", "5050")))
