from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


OnionLayer = Literal["moment", "feeling", "story", "protection", "echoes", "choice"]
ContextArea = Literal["relationships", "work", "family", "habits", "solitude", "other"]


class VocalCues(BaseModel):
    duration_seconds: float
    active_speech_ratio: float
    words_per_minute: Optional[int] = None
    pace_label: str
    long_pause_count: int
    longest_pause_seconds: float
    energy_level: str
    energy_variability: str
    pitch_hz_median: Optional[float] = None
    pitch_variability: str
    linguistic_cues: list[str] = Field(default_factory=list)
    summary_chips: list[str] = Field(default_factory=list)
    gentle_observation: str
    disclaimer: str = (
        "Observable vocal cues only — pace, pauses, and pitch can also reflect fatigue, "
        "mic distance, or simply speaking quickly."
    )


class ChatTurn(BaseModel):
    role: Literal["coach", "user"]
    text: str
    timestamp: Optional[str] = None
    layer: Optional[OnionLayer] = None


class ConverseRequest(BaseModel):
    turns: list[ChatTurn]
    preferEngine: Literal["auto", "ollama", "gemini", "local"] = "auto"
    allowCloudAi: bool = False
    vocalCues: Optional[VocalCues] = None


class SafetyFlag(BaseModel):
    triggered: bool = False
    message: Optional[str] = None


class Distillation(BaseModel):
    title: str
    contextArea: ContextArea
    presentExperience: str
    immediateInterpretation: str
    emotions: list[str]
    protectiveResponse: str
    possibleOrigins: Optional[str] = None
    possibleHypothesis: str
    suggestedExperiment: Optional[str] = None


class ConverseResponse(BaseModel):
    reply: str
    layer: OnionLayer
    provider: Literal["ollama", "gemini", "local"]
    modelName: Optional[str] = None
    detectedEmotions: list[str] = Field(default_factory=list)
    vocalCues: Optional[VocalCues] = None
    safetyFlag: Optional[SafetyFlag] = None
    distillation: Optional[Distillation] = None
