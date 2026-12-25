# Architecture & Data Model

Inward is built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Dexie (IndexedDB)** for local-first storage.

---

## 1. Core Architectural Principle: Decoupled Truth vs. Hypotheses

A central design decision in Inward is **separating raw user reflections from AI-generated interpretations**:

- `reflection_entries` stores what the user actually wrote and is never modified by AI.
- `pattern_observations` stores grounded summaries linked back to specific `sourceEntryIds`.
- `pattern_hypotheses` stores candidate interpretations with explicit provenance (`source: 'ai' | 'user'`) and lifecycle state (`status: 'proposed' | 'confirmed' | 'edited' | 'rejected'`).

This guarantees that users can edit or reject any interpretation without corrupting their original reflection, and prevents tentative hypotheses from being stored as objective facts.

---

## 2. IndexedDB Schema (`src/lib/db.ts`)

| Table | Purpose |
| :--- | :--- |
| `reflection_entries` | Immutable-by-AI user observations (`presentExperience`, `immediateInterpretation`, `emotions`, `intensity`, `bodyNote`, `protectiveResponse`, optional `possibleOrigins` and `shortTermReliefAndCost`). |
| `pattern_cards` | Named recurring patterns (`title`, `contextArea`, `unknownsNote`, and Re-examine notes). |
| `pattern_observations` | Factual observations linked to `patternCardId` and `sourceEntryIds`. |
| `pattern_hypotheses` | Tentative or user-confirmed beliefs with `status` (`proposed`, `confirmed`, `edited`, `rejected`). |
| `behavioral_experiments` | Practical micro-experiments (`oldResponse`, `newExperiment`, `expectedOutcome`, `actualOutcome`, `learningNote`, `outcomeRating`). |
| `self_profile_snapshots` | Timestamped self-reflections across the 6 independent dimensions (`1–5` rating + `confidence` + optional linked entry). No aggregate total is computed or stored. |
| `consent_records` | Explicit AI opt-in state, timestamp, policy version, and onboarding status. |

---

## 3. Server API Routes & Skill Injection

Both server routes load the coaching methodology directly from `.agents/skills/inward-coach/` via `src/lib/skillLoader.ts`:

- **`GET /api/converse`** — Reports whether a local Ollama daemon is reachable on `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434`) and whether `GEMINI_API_KEY` is configured.
- **`POST /api/converse`** — Powers the 1:1 Voice & Text conversation (`TalkSessionView`), peeling back the onion across 6 layers (`moment → feeling → story → protection → echoes → choice`).
  - **Provider Priority:**
    1. **Local Ollama** (100% on-device)
    2. **Cloud Gemini** (only when `allowCloudAi: true` and `GEMINI_API_KEY` is set)
    3. **Built-in Local Socratic Engine** (`src/lib/localConverse.ts`)
- **`POST /api/reflect`** — Powers structured Quick Log analysis in three explicit modes (`reflect`, `explore`, `connect`), returning strictly separated `observedSummary`, `possibleInterpretation`, `socraticQuestions`, and `unknowns`.

---

## 4. Browser Voice Pipeline (`src/components/TalkSessionView.tsx`)

- **Speech-to-Text:** Uses the browser's native `SpeechRecognition` / `webkitSpeechRecognition` API with live interim transcripts. No audio files are recorded or uploaded to Inward servers.
- **Text-to-Speech:** Uses `window.speechSynthesis` with a calm cadence and an instant mute/unmute toggle. Speech automatically cancels when the user starts speaking or submits a new message.

---

## 5. Project Structure

```text
.
├── .agents/skills/inward-coach/     # Single-source-of-truth Socratic coaching skill
│   ├── SKILL.md
│   └── references/
│       ├── inquiry-lenses.md
│       └── experiment-templates.md
├── docs/                            # Architecture, philosophy, and privacy/safety docs
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── converse/route.ts    # Multi-turn 1:1 conversation endpoint
│   │   │   └── reflect/route.ts     # Structured Reflect/Explore/Connect endpoint
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/                  # Editorial UI views
│   ├── lib/                         # IndexedDB, local engines, safety, skill loader
│   └── types/inward.ts              # Shared TypeScript contracts
├── Dockerfile                       # Cloud Run / standalone container build
└── README.md
```
