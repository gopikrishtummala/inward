'use client';

import { useState } from 'react';
import { ArrowRight, Check, CircleDot, HeartHandshake, Plus, Sparkles } from 'lucide-react';
import {
  LIFE_CIRCLES,
  summarizeCircleAnswers,
  type LifeCircleKey,
} from '@/lib/lifeCirclesData';
import type { CircleCheckin, CircleObservationLog, ContextArea } from '@/types/inward';
import {
  addCircleLog,
  createExperiment,
  createPatternCardWithInitialData,
  saveCircleCheckin,
} from '@/lib/db';

interface LifeCirclesViewProps {
  checkins: CircleCheckin[];
  logs: CircleObservationLog[];
  onChanged: () => void;
  onGoToPatterns: () => void;
}

function mapCircleToContextArea(key: LifeCircleKey): ContextArea {
  switch (key) {
    case 'work':
      return 'work';
    case 'partner_kids':
      return 'relationships';
    case 'parents_siblings':
      return 'family';
    case 'food_weight':
      return 'habits';
    case 'solitude':
      return 'solitude';
  }
}

export function LifeCirclesView({
  checkins,
  logs,
  onChanged,
  onGoToPatterns,
}: LifeCirclesViewProps) {
  const [activeKey, setActiveKey] = useState<LifeCircleKey>('work');
  const [answersByCircle, setAnswersByCircle] = useState<
    Record<string, Record<string, number>>
  >({});
  const [latestSummary, setLatestSummary] = useState<{
    circleKey: LifeCircleKey;
    dominantTheme: string;
    reflection: string;
    suggestedExperiment: string;
  } | null>(null);
  const [promoted, setPromoted] = useState(false);

  // 7-Day Circle Log form state
  const [trigger, setTrigger] = useState('');
  const [thought, setThought] = useState('');
  const [emotion, setEmotion] = useState('');
  const [reaction, setReaction] = useState('');
  const [outcomeType, setOutcomeType] = useState<'solved' | 'temporary_relief' | 'mixed'>(
    'temporary_relief'
  );
  const [outcomeNote, setOutcomeNote] = useState('');

  const circle = LIFE_CIRCLES.find((c) => c.key === activeKey) || LIFE_CIRCLES[0];
  const currentAnswers = answersByCircle[activeKey] || {};
  const answeredCount = Object.keys(currentAnswers).length;
  const circleLogs = logs.filter((l) => l.circleKey === activeKey);
  const circleCheckins = checkins.filter((c) => c.circleKey === activeKey);

  const selectAnswer = (qId: string, optionIndex: number) => {
    setAnswersByCircle((prev) => ({
      ...prev,
      [activeKey]: {
        ...(prev[activeKey] || {}),
        [qId]: optionIndex,
      },
    }));
  };

  const handleExplorePatterns = async () => {
    if (answeredCount === 0) return;
    const summary = summarizeCircleAnswers(circle, currentAnswers);
    await saveCircleCheckin({
      circleKey: activeKey,
      answers: currentAnswers,
      dominantTheme: summary.dominantTheme,
      reflection: summary.reflection,
    });
    setLatestSummary({ circleKey: activeKey, ...summary });
    setPromoted(false);
    onChanged();
  };

  const handlePromoteToPatternCard = async () => {
    if (!latestSummary) return;
    const card = await createPatternCardWithInitialData({
      title: `${circle.label}: ${latestSummary.dominantTheme}`,
      contextArea: mapCircleToContextArea(circle.key),
      observationSummary: `Self-observation check-in in ${circle.label} (${answeredCount}/${circle.questions.length} answered).`,
      sourceEntryIds: [],
      hypothesisStatement: latestSummary.reflection,
      hypothesisSource: 'ai',
      hypothesisStatus: 'proposed',
      confidenceNote:
        'Based on your multiple-choice self-observation — edit or reject if another angle fits better.',
    });

    await createExperiment({
      patternCardId: card.id,
      patternTitle: card.title,
      oldResponse: latestSummary.dominantTheme,
      newExperiment: latestSummary.suggestedExperiment,
    });

    setPromoted(true);
    onChanged();
  };

  const handleAddCircleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trigger.trim() || !thought.trim() || !reaction.trim()) return;
    await addCircleLog({
      circleKey: activeKey,
      trigger: trigger.trim(),
      thought: thought.trim(),
      emotion: emotion.trim() || 'Unsettled',
      reaction: reaction.trim(),
      outcomeType,
      outcomeNote: outcomeNote.trim() || undefined,
    });
    setTrigger('');
    setThought('');
    setEmotion('');
    setReaction('');
    setOutcomeNote('');
    onChanged();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <CircleDot className="h-5 w-5 text-[var(--accent-sage)]" />
          <h2 className="font-serif-editorial text-3xl">Life Circles</h2>
        </div>
        <p className="text-sm text-[var(--ink-secondary)]">
          Environments change, but the mind often carries the same loops across work, family,
          relationships, food, and solitude. Explore each area as a hypothesis to investigate —
          never as a judgment.
        </p>
      </div>

      {/* Domain Switcher */}
      <div className="flex flex-wrap gap-2">
        {LIFE_CIRCLES.map((c) => {
          const count = logs.filter((l) => l.circleKey === c.key).length;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => {
                setActiveKey(c.key);
                setPromoted(false);
              }}
              className={`rounded-full border px-4 py-1.5 text-xs transition ${
                activeKey === c.key
                  ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] font-medium text-[var(--bg-canvas)]'
                  : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--accent-sage)]'
              }`}
            >
              {c.label}
              {count > 0 && <span className="ml-1.5 opacity-70">· {count}</span>}
            </button>
          );
        })}
      </div>

      {/* Central Question + Two Poles */}
      <div className="surface-card rounded-2xl p-6 space-y-5">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--accent-sage)]">
            {circle.label} · Central Question
          </p>
          <p className="font-serif-editorial text-2xl leading-snug text-[var(--ink-primary)]">
            “{circle.centralQuestion}”
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">{circle.tagline}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="surface-subtle rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-sage)]">
              {circle.groundedPole.title}
            </p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-primary)]">
              {circle.groundedPole.bullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>
          <div className="surface-subtle rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-terracotta)]">
              {circle.fearPole.title}
            </p>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-primary)]">
              {circle.fearPole.bullets.map((b, i) => (
                <li key={i}>• {b}</li>
              ))}
            </ul>
          </div>
        </div>

        {circle.careNote && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-sage)]" />
            <p>{circle.careNote}</p>
          </div>
        )}
      </div>

      {/* Recurring Psychological Loops */}
      <section className="space-y-3">
        <div>
          <h3 className="font-serif-editorial text-2xl">Common Recurring Circles</h3>
          <p className="text-xs text-[var(--ink-muted)]">
            Hypotheses to investigate — notice which loop feels familiar without assuming it
            defines you.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {circle.loops.map((loop) => (
            <div key={loop.name} className="surface-card rounded-2xl p-5 space-y-3">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent-terracotta)]">
                  {loop.coreDriver}
                </span>
                <h4 className="font-serif-editorial text-xl mt-0.5">{loop.name}</h4>
              </div>
              <ol className="space-y-1.5 text-xs text-[var(--ink-primary)]">
                {loop.steps.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                      {idx + 1}.
                    </span>
                    <span className="leading-snug">{s}</span>
                  </li>
                ))}
              </ol>
              <p className="border-t border-[var(--border-soft)] pt-2.5 text-[11px] italic text-[var(--ink-secondary)]">
                {loop.subtleTrap}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Self-Observation Exercise */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif-editorial text-2xl">
              Self-Observation Exercise · {circle.label}
            </h3>
            <p className="text-xs text-[var(--ink-secondary)]">
              Answer honestly rather than choosing what sounds ideal. Skip anything that doesn&apos;t
              fit.
            </p>
          </div>
          <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--ink-primary)]">
            {answeredCount} / {circle.questions.length} answered
          </span>
        </div>

        <div className="space-y-5">
          {circle.questions.map((q, qIdx) => (
            <div key={q.id} className="space-y-2">
              <p className="text-sm font-medium text-[var(--ink-primary)]">
                {qIdx + 1}. {q.prompt}
              </p>
              <div className="flex flex-wrap gap-2">
                {q.options.map((opt, optIdx) => {
                  const selected = currentAnswers[q.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => selectAnswer(q.id, optIdx)}
                      className={`rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                        selected
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                          : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
          <span className="text-xs text-[var(--ink-muted)]">
            {circleCheckins.length > 0
              ? `Last checked in: ${new Date(circleCheckins[0].createdAt).toLocaleDateString()}`
              : 'Saved locally in your browser'}
          </span>
          <button
            type="button"
            disabled={answeredCount === 0}
            onClick={handleExplorePatterns}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Explore my patterns
          </button>
        </div>

        {latestSummary && latestSummary.circleKey === activeKey && (
          <div className="surface-subtle rounded-xl p-5 space-y-3">
            <span className="inline-block rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-sage)]">
              Hypothesis to investigate · {latestSummary.dominantTheme}
            </span>
            <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
              {latestSummary.reflection}
            </p>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-primary)]">Suggested 7-day experiment:</strong>{' '}
              {latestSummary.suggestedExperiment}
            </p>
            <div className="pt-1">
              {promoted ? (
                <button
                  type="button"
                  onClick={onGoToPatterns}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sage)] hover:underline"
                >
                  <Check className="h-3.5 w-3.5" />
                  Saved to Pattern Cards &amp; Practice — View now
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePromoteToPatternCard}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage)] px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Save as Pattern Card &amp; Experiment
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 7-Day Circle Observation Log */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <div className="space-y-1">
          <h3 className="font-serif-editorial text-2xl">
            7-Day Observation Log · {circle.label}
          </h3>
          <p className="text-xs text-[var(--ink-secondary)]">
            Don&apos;t try to force behavior change yet — just observe repetitions. After 7 days, 20
            different moments often trace back to 2–3 core loops.
          </p>
        </div>

        <form onSubmit={handleAddCircleLog} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              placeholder="Trigger — What happened?"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
            />
            <input
              type="text"
              required
              value={thought}
              onChange={(e) => setThought(e.target.value)}
              placeholder="Thought — What immediately ran through your mind?"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
            />
            <input
              type="text"
              value={emotion}
              onChange={(e) => setEmotion(e.target.value)}
              placeholder="Emotion — Fear, guilt, inadequacy, fatigue, urge?"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
            />
            <input
              type="text"
              required
              value={reaction}
              onChange={(e) => setReaction(e.target.value)}
              placeholder="Reaction — Overwork, eat, scroll, withdraw, compare?"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--ink-muted)]">Outcome:</span>
              {(
                [
                  { v: 'temporary_relief', label: 'Temporary relief only' },
                  { v: 'mixed', label: 'Mixed' },
                  { v: 'solved', label: 'Actually solved it' },
                ] as const
              ).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setOutcomeType(o.v)}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    outcomeType === o.v
                      ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] font-medium text-[var(--accent-sage)]'
                      : 'border-[var(--border-soft)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Log observation
            </button>
          </div>
        </form>

        {circleLogs.length > 0 && (
          <div className="space-y-2.5 border-t border-[var(--border-soft)] pt-4">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Logged in {circle.label} ({circleLogs.length})
            </p>
            <div className="space-y-2">
              {circleLogs.slice(0, 10).map((log) => (
                <div
                  key={log.id}
                  className="surface-subtle rounded-xl p-3.5 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                    <span>{new Date(log.createdAt).toLocaleString()}</span>
                    <span className="rounded-full bg-[var(--bg-surface)] px-2 py-0.5 capitalize">
                      {log.outcomeType.replace('_', ' ')}
                    </span>
                  </div>
                  <p>
                    <strong>Trigger:</strong> {log.trigger} · <strong>Thought:</strong>{' '}
                    {log.thought}
                  </p>
                  <p className="text-[var(--ink-secondary)]">
                    <strong>Emotion:</strong> {log.emotion} → <strong>Reaction:</strong>{' '}
                    {log.reaction}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
