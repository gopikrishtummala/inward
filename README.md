# Inward

**Understand the patterns behind your reactions.**

Inward is a quiet, local-first personal pattern-discovery web application that helps people move from *"I keep doing this"* to *"I understand why this happens, and I have a choice in how I respond."*

> **Core philosophy:** *Awareness before change. Curiosity before judgment. Understanding before intervention.*

---

## Why Inward Exists

Most self-improvement apps optimize external outcomes—streaks, scores, productivity, or forced positivity. Inward focuses on the **internal patterns** that quietly drive everyday reactions, decisions, and relationships—without turning self-awareness into another score to optimize or another reason to judge yourself.

- **No single aggregate score:** Six independent self-reflection dimensions are never collapsed into a reductive human-worth number.
- **Evidence discipline:** Every reflection clearly separates **Observed facts**, **Possible Interpretations (hypotheses)**, **User-Confirmed Beliefs**, and **Unknowns**. You remain the authority on your own experience.
- **100% local-first by default:** All reflections live in your browser's IndexedDB. Works completely offline/locally with zero API keys, supports local LLMs via **Ollama**, and only uses cloud AI if you explicitly opt in.
- **Not therapy or diagnosis:** Inward is a structured environment for self-observation and behavioral learning, with built-in crisis escalation resources.

---

## Core Capabilities

| Capability | In the App | What It Helps You Do |
| :--- | :--- | :--- |
| **1. Talk (1:1 Voice & Text)** | `1:1 Talk` | Speak or type freely while Inward asks one calm Socratic question at a time—peeling the onion across 6 layers (*Moment → Feeling → Story → Protection → Echoes → Choice*). |
| **2. Observe** | `Quick Log` | Capture a moment in under 60 seconds using the present-first 6-step flow and bidirectional Pattern Loop (`Feelings ↔ Thoughts ↔ Beliefs ↔ Actions`). |
| **3. Understand & Re-examine** | `Patterns` | Group recurring observations into **Pattern Cards**. Confirm, edit, or reject every hypothesis, and test interpretations against present evidence. |
| **4. Practice** | `Practice` | Attach small **Behavioral Experiments** (`Old Response → New Experiment → Observe → Learning`) with non-judgmental outcomes (`Helpful`, `Mixed`, `Not helpful`, `Too difficult right now`). |
| **5. Profile & Privacy** | `Profile & Privacy` | Reflect on 6 independent dimensions (`1–5` + confidence + real example), manage AI opt-in, export JSON/Markdown, or erase all local data in one click. |

---

## Architecture Overview

```mermaid
flowchart LR
    UI["Browser UI (Next.js + React)<br/>WAV Audio Capture · Web Speech · TTS"] --> IDB["Local IndexedDB (Dexie)<br/>7 Decoupled Tables"]
    UI --> PY["Python FastAPI Backend (backend/, :8000)<br/>Vocal Prosody Cues + Socratic Coach"]
    SKILL[".agents/skills/inward-coach/<br/>SKILL.md + Inquiry Lenses"] --> PY
    PY --> CUES["Local Acoustic DSP (NumPy)<br/>Pace · Pauses · Pitch · Energy"]
    PY --> OLLAMA["1. Local Ollama<br/>(127.0.0.1:11434 — 100% On-Device)"]
    PY --> GEMINI["2. Optional Gemini API<br/>(Only if user opts in + key set)"]
    PY --> LOCAL["3. Built-in Local Socratic Coach<br/>(Zero setup, zero cloud)"]
```

---

## Quick Start

### 1. Run Frontend (100% Local, Zero API Keys Required)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Run Python Backend (Local Vocal Prosody Cues + Unified Coach)

```bash
cd backend
uv venv .venv && uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

When running, the **1:1 Talk** tab captures a real local WAV clip alongside speech-to-text, extracts **observable vocal cues** (speaking pace, hesitation pauses, vocal energy, pitch variability, and linguistic framing), displays them beneath your spoken turn, and shares them gently with the Socratic coach.

### 2. Optional: Full On-Device LLM via Ollama (100% Private)

If you have [Ollama](https://ollama.com) installed locally:

```bash
ollama pull llama3.2   # or gemma3 / qwen2.5 / mistral
ollama serve
```

Inward automatically detects your running Ollama instance on `http://127.0.0.1:11434` and injects the `inward-coach` skill into your local model—nothing ever leaves your machine.

### 3. Optional: Cloud Gemini Support

Copy `.env.example` to `.env.local` and add your API key:

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash
```

Cloud AI is only used when the user explicitly opts in via the onboarding screen or **Profile & Privacy**.

---

## Agent Skill (`inward-coach`)

This repository includes a reusable Socratic coaching skill at [`.agents/skills/inward-coach/SKILL.md`](.agents/skills/inward-coach/SKILL.md), backed by researched inquiry lenses:
- [`references/inquiry-lenses.md`](.agents/skills/inward-coach/references/inquiry-lenses.md) — ACT cognitive defusion, Schema coping styles, IFS protector curiosity, guilt vs. shame reframing, and contemplative lenses (*Sakshi Bhava*, *Svadhyaya*, *Atma Vichara*, *Choiceless Awareness*).
- [`references/experiment-templates.md`](.agents/skills/inward-coach/references/experiment-templates.md) — Behavioral experiment structure and the 6 independent self-relationship dimensions.

The server routes load these exact files at runtime so the web app and agent skill share a single source of truth.

---

## Deployment (Docker / Google Cloud Run)

A production `Dockerfile` (Next.js standalone output) is included:

```bash
# Local Docker build & run
docker build -t inward .
docker run -p 8080:8080 inward

# Google Cloud Run
gcloud run deploy inward --source . --region us-central1 --allow-unauthenticated
```

---

## Further Documentation

- [Architecture & Data Model](docs/ARCHITECTURE.md)
- [Philosophy & Psychological Foundations](docs/PHILOSOPHY.md)
- [Privacy, Consent & Safety](docs/PRIVACY_AND_SAFETY.md)

---

## Disclaimer

Inward is a self-reflection and behavioral learning tool. It is **not** a medical device, clinical assessment, or substitute for licensed psychotherapy or crisis care. If you are experiencing severe distress or thoughts of self-harm, please reach out to a qualified professional or local crisis helpline (such as `988` in the US/Canada, `14416` Tele-MANAS in India, `116 123` in the UK, or [findahelpline.com](https://findahelpline.com)).

## License

[MIT](LICENSE)
