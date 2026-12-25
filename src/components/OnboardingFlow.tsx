'use client';

import { useState } from 'react';
import { ArrowRight, Check, Edit3, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  CONTEXT_AREAS,
  EMOTION_OPTIONS,
  type AIReflectionResponse,
  type ContextArea,
} from '@/types/inward';
import {
  addReflectionEntry,
  createPatternCardWithInitialData,
  saveConsent,
} from '@/lib/db';
import { buildLocalReflection } from '@/lib/localReflector';
import { CrisisBanner } from './CrisisBanner';

interface OnboardingFlowProps {
  onComplete: () => void;
}

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<'welcome' | 'questions' | 'reflection'>('welcome');
  const [aiOptIn, setAiOptIn] = useState(false);

  const [curiosityReason, setCuriosityReason] = useState('');
  const [contextArea, setContextArea] = useState<ContextArea>('relationships');
  const [presentExperience, setPresentExperience] = useState('');
  const [emotions, setEmotions] = useState<string[]>([]);
  const [protectiveResponse, setProtectiveResponse] = useState('');
  const [preferredResponse, setPreferredResponse] = useState('');

  const [loading, setLoading] = useState(false);
  const [reflection, setReflection] = useState<AIReflectionResponse | null>(null);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);

  const [hypothesisDecision, setHypothesisDecision] = useState<
    'pending' | 'confirmed' | 'edited' | 'rejected'
  >('pending');
  const [editingHypothesis, setEditingHypothesis] = useState(false);
  const [editedText, setEditedText] = useState('');

  const toggleEmotion = (emotion: string) => {
    setEmotions((prev) =>
      prev.includes(emotion) ? prev.filter((e) => e !== emotion) : [...prev, emotion]
    );
  };

  const canGenerate =
    presentExperience.trim().length > 4 &&
    protectiveResponse.trim().length > 2 &&
    emotions.length > 0;

  const handleGenerateReflection = async () => {
    if (!canGenerate) return;
    setLoading(true);
    try {
      await saveConsent({
        aiReflectionOptIn: aiOptIn,
        curiosityReason: curiosityReason.trim() || undefined,
        primaryArea: contextArea,
        onboardingCompleted: false,
      });

      const entry = await addReflectionEntry({
        contextArea,
        presentExperience: presentExperience.trim(),
        immediateInterpretation: curiosityReason.trim()
          ? `Exploring: ${curiosityReason.trim()}`
          : '',
        emotions,
        intensity: 3,
        protectiveResponse: protectiveResponse.trim(),
        preferredResponse: preferredResponse.trim() || undefined,
        aiProcessingAllowed: aiOptIn,
        isOnboarding: true,
      });
      setSavedEntryId(entry.id);

      const payload = {
        mode: 'explore' as const,
        entry: {
          contextArea,
          presentExperience: entry.presentExperience,
          immediateInterpretation: entry.immediateInterpretation,
          emotions: entry.emotions,
          protectiveResponse: entry.protectiveResponse,
          preferredResponse: entry.preferredResponse,
        },
      };

      let result: AIReflectionResponse;
      if (aiOptIn) {
        const res = await fetch('/api/reflect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        result = res.ok ? await res.json() : buildLocalReflection(payload);
      } else {
        result = buildLocalReflection(payload);
      }

      setReflection(result);
      setEditedText(result.possibleInterpretation?.statement || '');
      setStep('reflection');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishOnboarding = async () => {
    if (reflection && savedEntryId && !reflection.safetyFlag?.triggered) {
      const hasHypothesis =
        reflection.possibleInterpretation && hypothesisDecision !== 'rejected';
      await createPatternCardWithInitialData({
        title:
          reflection.suggestedPatternTitle ||
          `${emotions[0] || 'Reaction'} in ${contextArea}`,
        contextArea,
        observationSummary: reflection.observedSummary,
        sourceEntryIds: [savedEntryId],
        hypothesisStatement: hasHypothesis
          ? hypothesisDecision === 'edited'
            ? editedText
            : reflection.possibleInterpretation?.statement
          : undefined,
        hypothesisSource: hypothesisDecision === 'edited' ? 'user' : 'ai',
        hypothesisStatus:
          hypothesisDecision === 'pending' ? 'proposed' : hypothesisDecision,
        confidenceNote: reflection.possibleInterpretation?.confidenceNote,
        unknownsNote: reflection.unknowns[0],
      });
    }

    await saveConsent({
      aiReflectionOptIn: aiOptIn,
      curiosityReason: curiosityReason.trim() || undefined,
      primaryArea: contextArea,
      onboardingCompleted: true,
    });
    onComplete();
  };

  if (step === 'welcome') {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="space-y-8">
          <div className="space-y-4">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--accent-sage)]">
              Inward · Personal Pattern Discovery
            </p>
            <h1 className="font-serif-editorial text-4xl leading-tight tracking-tight sm:text-5xl">
              Understand the patterns behind your reactions.
            </h1>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              A quiet space to observe your thoughts, explore your conditioning, and practice
              responding with greater awareness and freedom.
            </p>
          </div>

          <div className="surface-card rounded-2xl p-6 space-y-4">
            <p className="font-serif-editorial text-lg">
              Awareness before change. Curiosity before judgment.
            </p>
            <div className="grid gap-3 text-sm text-[var(--ink-secondary)] sm:grid-cols-2">
              <div className="surface-subtle rounded-xl p-3.5">
                <span className="font-medium text-[var(--ink-primary)]">1. Observe</span>
                <p className="mt-1 text-xs leading-relaxed">
                  Capture a real moment, emotion, interpretation, and response in under a minute.
                </p>
              </div>
              <div className="surface-subtle rounded-xl p-3.5">
                <span className="font-medium text-[var(--ink-primary)]">2. Understand</span>
                <p className="mt-1 text-xs leading-relaxed">
                  Separate observed facts from tentative hypotheses. You stay the authority.
                </p>
              </div>
              <div className="surface-subtle rounded-xl p-3.5">
                <span className="font-medium text-[var(--ink-primary)]">3. Re-examine</span>
                <p className="mt-1 text-xs leading-relaxed">
                  Distinguish past expectations from present evidence without self-judgment.
                </p>
              </div>
              <div className="surface-subtle rounded-xl p-3.5">
                <span className="font-medium text-[var(--ink-primary)]">4. Practice</span>
                <p className="mt-1 text-xs leading-relaxed">
                  Test one small alternative response and treat every outcome as information.
                </p>
              </div>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-sage)]" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Local-first privacy by default</p>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Your reflections stay in your browser&apos;s IndexedDB on this device. Nothing
                    is sent to an AI service unless you explicitly opt in below.
                  </p>
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-3.5">
              <input
                type="checkbox"
                checked={aiOptIn}
                onChange={(e) => setAiOptIn(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--accent-sage)]"
              />
              <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                <strong className="text-[var(--ink-primary)]">
                  Optional: Enable Socratic AI reflection
                </strong>{' '}
                — Send only minimal excerpts of my entry to generate tentative observations and
                questions. I can switch back to 100% Local Mode anytime.
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => setStep('questions')}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] transition hover:opacity-90"
            >
              Begin 3-minute reflection
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={async () => {
                await saveConsent({ aiReflectionOptIn: aiOptIn, onboardingCompleted: true });
                onComplete();
              }}
              className="text-xs text-[var(--ink-muted)] underline-offset-4 hover:underline"
            >
              Skip to workspace
            </button>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Inward is a structured self-reflection tool, not a personality test, therapy
            replacement, or clinical diagnostic instrument.
          </p>
        </div>
      </div>
    );
  }

  if (step === 'questions') {
    return (
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="space-y-8">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-sage)]">
              First Reflection · 3–4 minutes
            </p>
            <h2 className="font-serif-editorial text-3xl">Start with one real moment.</h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              Instead of a long quiz, let&apos;s look directly at a recent reaction you want to
              understand better.
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                1. What made you curious about understanding yourself right now?{' '}
                <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
              </label>
              <input
                type="text"
                value={curiosityReason}
                onChange={(e) => setCuriosityReason(e.target.value)}
                placeholder="e.g., I keep reacting defensively when I feel overlooked"
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 text-sm outline-none focus:border-[var(--accent-sage)]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                2. Which area would you like to explore first?
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {CONTEXT_AREAS.slice(0, 5).map((area) => (
                  <button
                    key={area.value}
                    type="button"
                    onClick={() => setContextArea(area.value)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      contextArea === area.value
                        ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] font-medium text-[var(--ink-primary)]'
                        : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                    }`}
                  >
                    {area.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                3. Think of a recent moment when you reacted differently from how you wanted to.
                What happened?
              </label>
              <textarea
                rows={3}
                value={presentExperience}
                onChange={(e) => setPresentExperience(e.target.value)}
                placeholder="e.g., In a meeting, my suggestion wasn't acknowledged and the conversation moved on."
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 text-sm outline-none focus:border-[var(--accent-sage)]"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-medium">
                4. What did you feel?{' '}
                <span className="font-normal text-[var(--ink-muted)]">(pick 1–3)</span>
              </label>
              <div className="space-y-2.5">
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
                              : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                          }`}
                        >
                          {emotion}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">5. What did you do?</label>
              <input
                type="text"
                value={protectiveResponse}
                onChange={(e) => setProtectiveResponse(e.target.value)}
                placeholder="e.g., I went quiet and withdrew from the rest of the conversation."
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 text-sm outline-none focus:border-[var(--accent-sage)]"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                6. What would you have preferred to do?{' '}
                <span className="font-normal text-[var(--ink-muted)]">(optional)</span>
              </label>
              <input
                type="text"
                value={preferredResponse}
                onChange={(e) => setPreferredResponse(e.target.value)}
                placeholder="e.g., Stay engaged and clarify my point calmly without shutting down."
                className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 text-sm outline-none focus:border-[var(--accent-sage)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep('welcome')}
              className="text-sm text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={!canGenerate || loading}
              onClick={handleGenerateReflection}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] transition hover:opacity-90 disabled:opacity-40"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'Reflecting…' : 'Generate first reflection'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="space-y-6">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-sage)]">
            First Reflection · {reflection?.provider === 'gemini' ? 'Socratic AI' : 'Local Mirror'}
          </p>
          <h2 className="font-serif-editorial text-3xl">Does this fit what happened?</h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            Every interpretation is only a hypothesis. You remain the authority on your experience.
          </p>
        </div>

        {reflection?.safetyFlag?.triggered ? (
          <CrisisBanner message={reflection.safetyFlag.message} />
        ) : (
          reflection && (
            <div className="space-y-4">
              <div className="surface-card rounded-2xl p-5 space-y-2">
                <span className="inline-block rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-sage)]">
                  Observed
                </span>
                <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                  {reflection.observedSummary}
                </p>
              </div>

              {reflection.possibleInterpretation && (
                <div className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-block rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                      Possible interpretation (hypothesis)
                    </span>
                    {hypothesisDecision !== 'pending' && (
                      <span className="text-xs capitalize text-[var(--accent-sage)]">
                        Marked: {hypothesisDecision}
                      </span>
                    )}
                  </div>

                  {editingHypothesis ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={editedText}
                        onChange={(e) => setEditedText(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-sage)]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setHypothesisDecision('edited');
                          setEditingHypothesis(false);
                        }}
                        className="rounded-full bg-[var(--accent-sage)] px-4 py-1.5 text-xs font-medium text-white"
                      >
                        Save my wording
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                      {hypothesisDecision === 'edited'
                        ? editedText
                        : reflection.possibleInterpretation.statement}
                    </p>
                  )}

                  <p className="text-xs text-[var(--ink-muted)]">
                    {reflection.possibleInterpretation.confidenceNote}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setHypothesisDecision('confirmed')}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                        hypothesisDecision === 'confirmed'
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                          : 'border-[var(--border-soft)] hover:border-[var(--accent-sage)]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Fits for me
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingHypothesis(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] px-3 py-1.5 text-xs hover:border-[var(--ink-muted)]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit wording
                    </button>
                    <button
                      type="button"
                      onClick={() => setHypothesisDecision('rejected')}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                        hypothesisDecision === 'rejected'
                          ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta)]'
                          : 'border-[var(--border-soft)] hover:border-[var(--accent-terracotta)]'
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                      Doesn&apos;t fit
                    </button>
                  </div>
                </div>
              )}

              {reflection.socraticQuestions.length > 0 && (
                <div className="surface-subtle rounded-2xl p-5 space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    Questions to sit with
                  </p>
                  <ul className="space-y-1.5 text-sm text-[var(--ink-primary)]">
                    {reflection.socraticQuestions.map((q, i) => (
                      <li key={i} className="leading-relaxed">
                        • {q}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {reflection.unknowns.length > 0 && (
                <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                  <strong>Still unknown:</strong> {reflection.unknowns[0]}
                </p>
              )}
            </div>
          )
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleFinishOnboarding}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-6 py-3 text-sm font-medium text-[var(--bg-canvas)] transition hover:opacity-90"
          >
            Enter Inward workspace
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
