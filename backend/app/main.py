from __future__ import annotations

import os
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from .audio_cues import analyze_wav_cues
from .coach import detect_ollama_model, run_converse
from .schemas import ConverseRequest, ConverseResponse, VocalCues

app = FastAPI(
    title="Inward Python Backend",
    description="Local-first vocal prosody cue extraction and Socratic coaching API.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    ollama_model = await detect_ollama_model()
    return {
        "status": "ok",
        "pythonBackend": True,
        "ollamaAvailable": bool(ollama_model),
        "ollamaModel": ollama_model,
        "geminiConfigured": bool(os.getenv("GEMINI_API_KEY")),
    }


@app.post("/api/analyze-voice", response_model=VocalCues)
async def analyze_voice(
    audio: UploadFile = File(...),
    transcript: str = Form(default=""),
):
    raw = await audio.read()
    if len(raw) < 44:
        raise HTTPException(status_code=400, detail="Audio clip too short to analyze.")
    try:
        return analyze_wav_cues(raw, transcript=transcript)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse WAV audio: {exc}") from exc


@app.post("/api/converse", response_model=ConverseResponse)
async def converse(req: ConverseRequest):
    if not req.turns or not any(t.role == "user" and t.text.strip() for t in req.turns):
        raise HTTPException(status_code=400, detail="At least one user message is required.")
    return await run_converse(req)
