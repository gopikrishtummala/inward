'use client';

import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, Sparkles } from 'lucide-react';
import {
  CONTEXT_AREAS,
  EMOTION_OPTIONS,
  type AIMode,
  type AIReflectionResponse,
  type ContextArea,
  type PatternCardWithDetails,
  type ReflectionEntry,
} from '@/types/inward';
import {
  addHypothesisToCard,
  addObservationToCard,
  addReflectionEntry,
  createPatternCardWithInitialData,
} from '@/lib/db';
import { buildLocalReflection } from '@/lib/localReflector';
import { CrisisBanner } from './CrisisBanner';

interface ObserveFormProps {
  aiOptIn: boolean;
  recentEntries: ReflectionEntry[];
  patternCards: PatternCardWithDetails[];
  onSaved: () => void;
}

export function ObserveForm({
  aiOptIn,
  recentEntries,
  patternCards,
  onSaved,
}: ObserveFormProps) {
  const [contextArea, setContextArea] = useState<ContextArea>('work');
  const [presentExperience, setPresentExperience] = useState('');
  const [immediateInterpretation, setImmediateInterpretation] = useState('');
  const [emotions, setEmotions] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [bodyNote, setBodyNote] = useState('');
  const [protectiveResponse, setProtectiveResponse] = useState('');

  const [showDeeper, setShowDeeper] = useState(false);
  const [possibleOrigins, setPossibleOrigins] = useState('');
  const [shortTermReliefAndCost, setShortTermReliefAndCost] = useState('');

  const [aiMode, setAiMode] = useState<AIMode>('explore');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIReflectionResponse | null>(null);
  const [lastSavedEntry, setLastSavedEntry] = useState<ReflectionEntry | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string>('new');

  const toggleEmotion = (emotion: string) => {
    setEmotions((prev) =>
      prev.includes(emotion) ? prev.filter((e) => e !== emotion) : [...prev, emotion]
    );
  };

  const canSave =
    presentExperience.trim().length > 3 &&
    protectiveResponse.trim().length > 2 &&
    emotions.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;

    setLoading(true);
    setSavedNotice(null);
    try {
      const entry = await addReflectionEntry({
        contextArea,
        presentExperience: presentExperience.trim(),
        immediateInterpretation: immediateInterpretation.trim(),
        emotions,
        intensity,
        bodyNote: bodyNote.trim() || undefined,
        protectiveResponse: protectiveResponse.trim(),
        possibleOrigins: possibleOrigins.trim() || undefined,
        shortTermReliefAndCost: shortTermReliefAndCost.trim() || undefined,
        aiProcessingAllowed: aiOptIn,
      });
      setLastSavedEntry(entry);

      const reqPayload = {
        mode: aiMode,
        entry: {
          contextArea: entry.contextArea,
          presentExperience: entry.presentExperience,
          immediateInterpretation: entry.immediateInterpretation,
          emotions: entry.emotions,
          protectiveResponse: entry.protectiveResponse,
          possibleOrigins: entry.possibleOrigins,
        },
        recentSummaries: recentEntries.slice(0, 5).map((r) => ({
          id: r.id,
          contextArea: r.contextArea,
          emotions: r.emotions,
          protectiveResponse: r.protectiveResponse,
          presentExperience: r.presentExperience,
        })),
      };

      let reflection: AIReflectionResponse;
      if (aiOptIn) {
        const res = await fetch('/api/reflect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reqPayload),
        });
        reflection = res.ok ? await res.json() : buildLocalReflection(reqPayload);
      } else {
        reflection = buildLocalReflection(reqPayload);
      }

      setResult(reflection);
      onSaved();
    } finally {
      setLoading(false);
    }
  };

  const handleLinkToPattern = async () => {
    if (!result || !lastSavedEntry) return;

    if (selectedCardId === 'new') {
      await createPatternCardWithInitialData({
        title:
          result.suggestedPatternTitle ||
          `${lastSavedEntry.emotions[0]} in ${lastSavedEntry.contextArea}`,
        contextArea: lastSavedEntry.contextArea,
        observationSummary: result.observedSummary,
        sourceEntryIds: [lastSavedEntry.id],
        hypothesisStatement: result.possibleInterpretation?.statement,
        hypothesisSource: 'ai',
        hypothesisStatus: 'proposed',
        confidenceNote: result.possibleInterpretation?.confidenceNote,
        unknownsNote: result.unknowns[0],
      });
      setSavedNotice('Created a new Pattern Card with this observation.');
    } else {
      await addObservationToCard(selectedCardId, result.observedSummary, [lastSavedEntry.id]);
      if (result.possibleInterpretation?.statement) {
        await addHypothesisToCard(
          selectedCardId,
          result.possibleInterpretation.statement,
          'ai',
          'proposed'
        );
      }
      setSavedNotice('Added observation to your Pattern Card.');
    }
    onSaved();
  };

  const resetForm = () => {
    setPresentExperience('');
    setImmediateInterpretation('');
    setEmotions([]);
    setIntensity(3);
    setBodyNote('');
    setProtectiveResponse('');
    setPossibleOrigins('');
    setShortTermReliefAndCost('');
    setResult(null);
    setLastSavedEntry(null);
    setSavedNotice(null);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h2 className="font-serif-editorial text-3xl">Observe a moment</h2>
        <p className="text-sm text-[var(--ink-secondary)]">
          Capture the Pattern Loop (<span className="font-medium">Feelings ↔ Thoughts ↔ Beliefs ↔ Actions</span>) while it is fresh. Emotions are information worth exploring, not instructions to obey.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="surface-card rounded-2xl p-6 space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
            Context
          </label>
          <div className="flex flex-wrap gap-2">
            {CONTEXT_AREAS.map((area) => (
              <button
                key={area.value}
                type="button"
                onClick={() => setContextArea(area.value)}
                className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
                  contextArea === area.value
                    ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] font-medium text-[var(--ink-primary)]'
                    : 'border-[var(--border-soft)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                }`}
              >
                {area.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-sm font-medium">
              1. Present experience — What happened?
            </label>
            <textarea
              rows={3}
              required
              value={presentExperience}
              onChange={(e) => setPresentExperience(e.target.value)}
              placeholder="Stick to the observable event (e.g., A colleague questioned my estimate in front of the team)."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-sage)]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium">
              2. Immediate interpretation — What did I tell myself?
            </label>
            <textarea
              rows={3}
              value={immediateInterpretation}
              onChange={(e) => setImmediateInterpretation(e.target.value)}
              placeholder="The instant story or meaning (e.g., They think I don't know what I'm doing)."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-sage)]"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-medium">
              3. Emotion &amp; body response — What arose?
            </label>
            <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <span>Intensity:</span>
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setIntensity(lvl)}
                  className={`h-6 w-6 rounded-full border text-xs transition ${
                    intensity === lvl
                      ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                      : 'border-[var(--border-soft)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {EMOTION_OPTIONS.map((group) => (
              <div key={group.group} className="flex flex-wrap gap-1.5">
                {group.items.map((emotion) => {
                  const active = emotions.includes(emotion);
                  return (
                    <button
                      key={emotion}
                      type="button"
                      onClick={() => toggleEmotion(emotion)}
                      className={`rounded-full border px-3 py-1 text-xs transition ${
                        active
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                          : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                      }`}
                    >
                      {emotion}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <input
            type="text"
            value={bodyNote}
            onChange={(e) => setBodyNote(e.target.value)}
            placeholder="Optional body cue (e.g., tight chest, restless urge to check phone)"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium">
            4. Protective response — What did I do, avoid, or seek?
          </label>
          <input
            type="text"
            required
            value={protectiveResponse}
            onChange={(e) => setProtectiveResponse(e.target.value)}
            placeholder="e.g., Immediately defended my estimate / went quiet / scrolled for 30 minutes"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        <div className="border-t border-[var(--border-soft)] pt-4">
          <button
            type="button"
            onClick={() => setShowDeeper((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sage)]"
          >
            {showDeeper ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            Optional deeper inquiry (Possible origins &amp; reinforcement)
          </button>

          {showDeeper && (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  5. Possible origins — When else have I felt this?
                </label>
                <textarea
                  rows={2}
                  value={possibleOrigins}
                  onChange={(e) => setPossibleOrigins(e.target.value)}
                  placeholder="Could be an earlier experience, current workload, fatigue, or a specific dynamic."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  6. Current reinforcement — Short-term relief vs. cost
                </label>
                <textarea
                  rows={2}
                  value={shortTermReliefAndCost}
                  onChange={(e) => setShortTermReliefAndCost(e.target.value)}
                  placeholder="e.g., Felt safer in the moment, but left tension unresolved."
                  className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-soft)] pt-4">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[var(--ink-muted)] mr-1">Mirror mode:</span>
            {(['reflect', 'explore', 'connect'] as AIMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAiMode(mode)}
                className={`rounded-full px-3 py-1 text-xs capitalize transition ${
                  aiMode === mode
                    ? 'bg-[var(--accent-sage-soft)] font-medium text-[var(--accent-sage)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={!canSave || loading}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-sm font-medium text-[var(--bg-canvas)] transition hover:opacity-90 disabled:opacity-40"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Saving & reflecting…' : 'Save & reflect'}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-4">
          {result.safetyFlag?.triggered ? (
            <CrisisBanner message={result.safetyFlag.message} />
          ) : (
            <div className="surface-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-0.5 text-xs font-medium capitalize text-[var(--accent-sage)]">
                    {result.mode} mode
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {result.provider === 'gemini' ? 'Socratic AI' : 'Local Mirror'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-[var(--ink-muted)] underline-offset-4 hover:underline"
                >
                  Log another moment
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                  Observed
                </p>
                <p className="text-sm leading-relaxed">{result.observedSummary}</p>
              </div>

              {result.possibleInterpretation && (
                <div className="surface-subtle rounded-xl p-4 space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    Possible interpretation (hypothesis)
                  </p>
                  <p className="text-sm leading-relaxed">
                    {result.possibleInterpretation.statement}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {result.possibleInterpretation.confidenceNote}
                  </p>
                </div>
              )}

              {result.socraticQuestions.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    Questions to consider
                  </p>
                  <ul className="space-y-1 text-sm text-[var(--ink-secondary)]">
                    {result.socraticQuestions.map((q, idx) => (
                      <li key={idx}>• {q}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.unknowns.length > 0 && (
                <p className="text-xs text-[var(--ink-muted)]">
                  <strong>Unknown:</strong> {result.unknowns[0]}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-soft)] pt-4">
                <select
                  value={selectedCardId}
                  onChange={(e) => setSelectedCardId(e.target.value)}
                  className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 py-2 text-xs outline-none"
                >
                  <option value="new">Create new Pattern Card</option>
                  {patternCards.map((c) => (
                    <option key={c.id} value={c.id}>
                      Add to: {c.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleLinkToPattern}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage)] px-4 py-2 text-xs font-medium text-white transition hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save to Pattern Cards
                </button>
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--accent-sage)]">
                    <Check className="h-3.5 w-3.5" />
                    {savedNotice}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
