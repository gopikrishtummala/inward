# Privacy, Consent & Safety

Personal reflections about relationships, family, work, and emotions are deeply sensitive. Inward treats privacy and psychological safety as first-class engineering requirements.

---

## 1. Local-First Storage

- **Default storage:** All reflections, pattern cards, behavioral experiments, and profile snapshots are stored locally in your browser's **IndexedDB** (`inward_local_v1`).
- **No account required:** You can use the entire application without creating an account or sending data to a remote database.
- **Honest browser limitation:** IndexedDB keeps data on your device profile rather than a remote server, but browser storage is **not** a hardware-encrypted vault. Avoid using Inward on shared browser profiles if you require strict confidentiality.
- **Full data ownership:** You can export all data as **JSON** or **Markdown** at any time, or permanently erase all local data in one click from **Profile & Privacy**.

---

## 2. AI Consent & Data Flow

Inward supports three operating modes with clear boundaries:

1. **100% Local (Built-in Socratic Coach):** Zero network calls to any external AI provider. All processing stays on your machine.
2. **100% Local On-Device LLM (Ollama):** Requests go only to your own local Ollama server (`http://127.0.0.1:11434`). Nothing leaves your computer.
3. **Optional Cloud AI (Gemini):**
   - Disabled by default; requires explicit user opt-in (recorded in `consent_records`) and a configured `GEMINI_API_KEY`.
   - Sends only the current entry and brief summaries of recent entries—never dumps your entire archive unnecessarily.
   - Note: Deleting local IndexedDB data immediately erases all records on your device; transient API requests sent while cloud AI was opted in are governed by the configured AI provider's API retention policy.

---

## 3. Psychological Safety & Crisis Escalation

- **Non-clinical boundary:** Inward is a self-reflection tool, not a substitute for psychotherapy, medical advice, or crisis intervention.
- **Crisis detection:** Both local engines and server routes check for acute distress or self-harm signals (`src/lib/safety.ts` + model-level `safetyFlag`). When triggered, Socratic probing pauses immediately and displays confidential crisis support resources:
  - **US & Canada:** Call or text `988` (Suicide & Crisis Lifeline)
  - **India:** `14416` (Tele-MANAS) or `+91 9999 666 555` (Vandrevala Foundation)
  - **UK:** Call `116 123` (Samaritans)
  - **International:** [findahelpline.com](https://findahelpline.com)
