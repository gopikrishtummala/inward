from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Optional

import httpx

from .audio_cues import extract_emotions
from .schemas import (
    ChatTurn,
    ContextArea,
    ConverseRequest,
    ConverseResponse,
    Distillation,
    OnionLayer,
    SafetyFlag,
    VocalCues,
)

OLLAMA_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")

CRISIS_PATTERNS = [
    re.compile(r"\b(kill myself|end my life|want to die|suicide|suicidal)\b", re.I),
    re.compile(r"\b(hurt myself|self[- ]harm|cut myself|overdose)\b", re.I),
    re.compile(r"\b(no reason to live|better off dead|can't go on living)\b", re.I),
]

CONVERSE_CONTRACT = """
CONVERSATIONAL 1:1 MODE ("Peeling the Onion"):
You are speaking 1-on-1 with a person who may be speaking aloud and listening to your reply.
- Keep every reply brief, warm, grounded, and natural to hear aloud: 2 to 3 short sentences max.
- First briefly mirror one concrete thing they said (and if vocalCues are provided, you may gently reference ONE observable vocal cue like a pause or brisk pace as a question, NEVER as a diagnosis).
- Then ask EXACTLY ONE gentle, deep Socratic question that peels the onion one layer deeper:
  1. "moment" -> clarify what happened
  2. "feeling" -> explore the emotion & body sensation
  3. "story" -> uncover the immediate thought/interpretation
  4. "protection" -> explore what they did and what that habit is trying to protect them from
  5. "echoes" -> gently ask whether this feels situational or familiar from earlier experiences (never assume childhood!)
  6. "choice" -> invite one small behavioral experiment they could try next time
- Never give bullet lists, never lecture, never claim certainty.

Return STRICT JSON (no markdown fences):
{
  "reply": "string (2-3 natural spoken sentences ending with 1 question)",
  "layer": "moment" | "feeling" | "story" | "protection" | "echoes" | "choice",
  "safetyFlag": { "triggered": boolean, "message": "string" }
}
"""

_SKILL_CACHE: Optional[str] = None


def load_inward_coach_skill() -> str:
    global _SKILL_CACHE
    if _SKILL_CACHE is not None:
        return _SKILL_CACHE

    # Look in repo root (../.agents) or container (/app/.agents)
    candidates = [
        Path(__file__).resolve().parents[2] / ".agents" / "skills" / "inward-coach",
        Path(__file__).resolve().parents[1] / ".agents" / "skills" / "inward-coach",
    ]
    skill_root = next((p for p in candidates if p.exists()), None)
    if not skill_root:
        _SKILL_CACHE = ""
        return _SKILL_CACHE

    files = [
        skill_root / "SKILL.md",
        skill_root / "references" / "inquiry-lenses.md",
        skill_root / "references" / "experiment-templates.md",
    ]
    parts = [f.read_text(encoding="utf-8") for f in files if f.exists()]
    _SKILL_CACHE = "\n\n---\n\n".join(parts)
    return _SKILL_CACHE


def detect_crisis(text: str) -> bool:
    return any(p.search(text) for p in CRISIS_PATTERNS)


def infer_context_area(text: str) -> ContextArea:
    if re.search(r"\b(boss|colleague|meeting|work|office|manager|project|team|client|job)\b", text, re.I):
        return "work"
    if re.search(r"\b(mom|dad|mother|father|parent|brother|sister|family)\b", text, re.I):
        return "family"
    if re.search(r"\b(partner|wife|husband|girlfriend|boyfriend|friend|text|message|reply|love)\b", text, re.I):
        return "relationships"
    if re.search(r"\b(scroll|phone|coffee|eat|shop|youtube|netflix|habit|procrastinat)\b", text, re.I):
        return "habits"
    if re.search(r"\b(alone|solitude|quiet|silence|by myself)\b", text, re.I):
        return "solitude"
    return "other"


def _snippet(text: str, limit: int = 80) -> str:
    clean = re.sub(r"\s+", " ", text.strip())
    return clean if len(clean) <= limit else clean[: limit - 1] + "…"


def build_distillation(turns: list[ChatTurn]) -> Optional[Distillation]:
    user_turns = [t.text.strip() for t in turns if t.role == "user" and t.text.strip()]
    if len(user_turns) < 2:
        return None
    all_text = " ".join(user_turns)
    emotions = extract_emotions(all_text) or ["Unsettled"]
    area = infer_context_area(all_text)

    present = user_turns[0]
    interp = user_turns[2] if len(user_turns) > 2 else user_turns[1]
    protective = user_turns[3] if len(user_turns) > 3 else user_turns[1]
    origins = user_turns[4] if len(user_turns) > 4 else None
    experiment = user_turns[5] if len(user_turns) > 5 else None

    hypothesis = (
        f'One possibility is that when situations like "{_snippet(present, 65)}" arise, '
        f'the story "{_snippet(interp, 65)}" activates "{_snippet(protective, 55)}" as a protective response.'
        if len(user_turns) >= 3
        else f"One possibility is that this moment touched a recurring sensitivity around feeling {emotions[0].lower()}."
    )

    return Distillation(
        title=f"{emotions[0]} in {area}",
        contextArea=area,
        presentExperience=present,
        immediateInterpretation=interp,
        emotions=emotions,
        protectiveResponse=protective,
        possibleOrigins=origins,
        possibleHypothesis=hypothesis,
        suggestedExperiment=experiment,
    )


def build_local_reply(turns: list[ChatTurn], vocal_cues: Optional[VocalCues] = None) -> ConverseResponse:
    user_turns = [t for t in turns if t.role == "user"]
    latest = user_turns[-1].text if user_turns else ""
    all_text = " ".join(t.text for t in user_turns)
    emotions = extract_emotions(all_text)

    if detect_crisis(latest):
        return ConverseResponse(
            reply=(
                "It sounds like you are carrying something very heavy right now. "
                "Inward is a self-reflection tool and cannot provide crisis care — please reach out "
                "to a trusted person or one of the confidential crisis resources below."
            ),
            layer="moment",
            provider="local",
            detectedEmotions=emotions,
            vocalCues=vocal_cues,
            safetyFlag=SafetyFlag(
                triggered=True,
                message="You do not have to navigate severe distress alone. Please reach out to one of the confidential helplines below.",
            ),
        )

    idx = len(user_turns)
    distillation = build_distillation(turns)

    vocal_note = ""
    if vocal_cues:
        if vocal_cues.pace_label == "Brisk / hurried":
            vocal_note = "I also noticed your pace sped up as you described that — "
        elif vocal_cues.long_pause_count >= 2:
            vocal_note = "I noticed a couple of longer pauses while you were putting that into words — "
        elif vocal_cues.energy_level == "Soft / subdued":
            vocal_note = "Your voice sounded noticeably softer there — "

    if idx == 1:
        latest_em = extract_emotions(latest)
        ack = (
            f"It sounds like some {' and '.join(latest_em).lower()} showed up right away. "
            if latest_em
            else "Thank you for sharing that honestly. "
        )
        reply = (
            f"{ack}{vocal_note}stay with that moment for a second: what did you actually feel emotionally, "
            f"and did you notice anything in your body (like tightness, heaviness, or restlessness)?"
        )
        layer: OnionLayer = "feeling"
    elif idx == 2:
        reply = (
            f"{vocal_note}Let's look right underneath that feeling. In that exact moment, "
            f"what was the immediate story or sentence your mind told you about yourself or the other person?"
        )
        layer = "story"
    elif idx == 3:
        reply = (
            f"{vocal_note}And right after that thought hit, what did you actually do — or feel pulled to do? "
            f"If that reaction had a job, what was it trying to protect you from?"
        )
        layer = "protection"
    elif idx == 4:
        reply = (
            "That makes sense as a protective habit. Looking at how strongly this hit: does it feel specific "
            "to this exact situation and your current energy, or does it feel like an echo of an older rule or earlier experience?"
        )
        layer = "echoes"
    elif idx == 5:
        reply = (
            "You have a much clearer view of the whole loop now. If a similar moment shows up this week, "
            "what is one small, realistic experiment you'd be curious to try instead of running the old autopilot?"
        )
        layer = "choice"
    else:
        reply = (
            "Stay curious about that without turning it into a perfection test. Would you like to keep peeling "
            "another layer of this moment, or distill what we uncovered into a Pattern Card?"
        )
        layer = "choice"

    return ConverseResponse(
        reply=reply,
        layer=layer,
        provider="local",
        detectedEmotions=emotions,
        vocalCues=vocal_cues,
        distillation=distillation,
    )


async def detect_ollama_model() -> Optional[str]:
    env_model = os.getenv("OLLAMA_MODEL")
    if env_model:
        return env_model
    try:
        async with httpx.AsyncClient(timeout=1.2) as client:
            res = await client.get(f"{OLLAMA_URL}/api/tags")
            if res.status_code == 200:
                models = res.json().get("models") or []
                if models:
                    return models[0].get("name")
    except Exception:
        return None
    return None


async def run_converse(req: ConverseRequest) -> ConverseResponse:
    user_turns = [t for t in req.turns if t.role == "user"]
    latest = user_turns[-1].text if user_turns else ""
    if detect_crisis(latest):
        return build_local_reply(req.turns, req.vocalCues)

    all_text = " ".join(t.text for t in user_turns)
    emotions = extract_emotions(all_text)
    distillation = build_distillation(req.turns)

    cue_context = ""
    if req.vocalCues and req.vocalCues.summary_chips:
        cue_context = (
            f"\n\nOBSERVABLE VOCAL CUES ON LATEST TURN (treat as gentle observations, never diagnosis): "
            f"{', '.join(req.vocalCues.summary_chips)}."
        )

    system_prompt = f"{load_inward_coach_skill()}\n\n---\n{CONVERSE_CONTRACT}{cue_context}"

    # 1. Local Ollama first
    if req.preferEngine in ("auto", "ollama"):
        model = await detect_ollama_model()
        if model:
            try:
                async with httpx.AsyncClient(timeout=30.0) as client:
                    res = await client.post(
                        f"{OLLAMA_URL}/api/chat",
                        json={
                            "model": model,
                            "stream": False,
                            "format": "json",
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                *[
                                    {
                                        "role": "assistant" if t.role == "coach" else "user",
                                        "content": t.text,
                                    }
                                    for t in req.turns
                                ],
                            ],
                        },
                    )
                if res.status_code == 200:
                    content = (res.json().get("message") or {}).get("content")
                    if content:
                        parsed = json.loads(content)
                        sf = parsed.get("safetyFlag") or {}
                        return ConverseResponse(
                            reply=parsed.get("reply") or build_local_reply(req.turns, req.vocalCues).reply,
                            layer=parsed.get("layer", "feeling"),
                            provider="ollama",
                            modelName=model,
                            detectedEmotions=emotions,
                            vocalCues=req.vocalCues,
                            distillation=distillation,
                            safetyFlag=SafetyFlag(**sf) if sf.get("triggered") else None,
                        )
            except Exception:
                pass

    # 2. Optional Cloud Gemini
    gemini_key = os.getenv("GEMINI_API_KEY")
    if req.preferEngine in ("auto", "gemini") and req.allowCloudAi and gemini_key:
        model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                res = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                    params={"key": gemini_key},
                    json={
                        "systemInstruction": {"parts": [{"text": system_prompt}]},
                        "contents": [
                            {
                                "role": "model" if t.role == "coach" else "user",
                                "parts": [{"text": t.text}],
                            }
                            for t in req.turns
                        ],
                        "generationConfig": {
                            "temperature": 0.5,
                            "responseMimeType": "application/json",
                        },
                    },
                )
            if res.status_code == 200:
                candidates = res.json().get("candidates") or []
                raw = (
                    candidates[0].get("content", {}).get("parts", [{}])[0].get("text")
                    if candidates
                    else None
                )
                if raw:
                    parsed = json.loads(raw)
                    sf = parsed.get("safetyFlag") or {}
                    return ConverseResponse(
                        reply=parsed.get("reply") or build_local_reply(req.turns, req.vocalCues).reply,
                        layer=parsed.get("layer", "feeling"),
                        provider="gemini",
                        modelName=model,
                        detectedEmotions=emotions,
                        vocalCues=req.vocalCues,
                        distillation=distillation,
                        safetyFlag=SafetyFlag(**sf) if sf.get("triggered") else None,
                    )
        except Exception:
            pass

    return build_local_reply(req.turns, req.vocalCues)
