'use client';

import { useState } from 'react';
import { CheckCircle2, FlaskConical, Plus } from 'lucide-react';
import type {
  BehavioralExperiment,
  ExperimentOutcomeRating,
  PatternCardWithDetails,
} from '@/types/inward';
import { completeExperiment, createExperiment } from '@/lib/db';

interface ExperimentsViewProps {
  experiments: BehavioralExperiment[];
  cards: PatternCardWithDetails[];
  prefillCard?: PatternCardWithDetails | null;
  onClearPrefill: () => void;
  onChanged: () => void;
}

const OUTCOME_OPTIONS: Array<{ value: ExperimentOutcomeRating; label: string }> = [
  { value: 'helpful', label: 'Helpful' },
  { value: 'mixed', label: 'Mixed' },
  { value: 'not_helpful', label: 'Not helpful' },
  { value: 'too_difficult', label: 'Too difficult right now' },
];

export function ExperimentsView({
  experiments,
  cards,
  prefillCard,
  onClearPrefill,
  onChanged,
}: ExperimentsViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string>(prefillCard?.id || '');
  const [oldResponse, setOldResponse] = useState('');
  const [newExperiment, setNewExperiment] = useState('');

  const [reflectingId, setReflectingId] = useState<string | null>(null);
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [actualOutcome, setActualOutcome] = useState('');
  const [learningNote, setLearningNote] = useState('');
  const [outcomeRating, setOutcomeRating] = useState<ExperimentOutcomeRating>('helpful');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldResponse.trim() || !newExperiment.trim()) return;
    const card = cards.find((c) => c.id === (selectedCardId || prefillCard?.id));
    await createExperiment({
      patternCardId: card?.id,
      patternTitle: card?.title,
      oldResponse: oldResponse.trim(),
      newExperiment: newExperiment.trim(),
    });
    setOldResponse('');
    setNewExperiment('');
    setSelectedCardId('');
    onClearPrefill();
    onChanged();
  };

  const handleComplete = async (id: string) => {
    if (!actualOutcome.trim() || !learningNote.trim()) return;
    await completeExperiment(id, {
      expectedOutcome: expectedOutcome.trim() || 'Not specified',
      actualOutcome: actualOutcome.trim(),
      learningNote: learningNote.trim(),
      outcomeRating,
    });
    setReflectingId(null);
    setExpectedOutcome('');
    setActualOutcome('');
    setLearningNote('');
    onChanged();
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h2 className="font-serif-editorial text-3xl">Behavioral Experiments</h2>
        <p className="text-sm text-[var(--ink-secondary)]">
          Move from insight to choice. Test one small alternative response and treat every outcome
          as information — not success or failure.
        </p>
      </div>

      <form onSubmit={handleCreate} className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-[var(--accent-sage)]" />
          <h3 className="text-sm font-medium">Design a small experiment</h3>
        </div>

        {cards.length > 0 && (
          <div className="space-y-1">
            <label className="block text-xs text-[var(--ink-muted)]">
              Link to a Pattern Card (optional)
            </label>
            <select
              value={selectedCardId || prefillCard?.id || ''}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none"
            >
              <option value="">General experiment (unlinked)</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              Old automatic response
            </label>
            <textarea
              rows={2}
              required
              value={oldResponse}
              onChange={(e) => setOldResponse(e.target.value)}
              placeholder="e.g., Immediately explain why the other person is wrong."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-sage)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--accent-sage)]">
              New small experiment
            </label>
            <textarea
              rows={2}
              required
              value={newExperiment}
              onChange={(e) => setNewExperiment(e.target.value)}
              placeholder="e.g., Pause, ask one clarifying question, and wait before responding."
              className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-sage)]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            Save experiment
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {experiments.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--ink-secondary)]">
            No experiments yet. Pick one recurring reaction above and design a tiny shift to try
            next time.
          </div>
        ) : (
          experiments.map((exp) => (
            <div key={exp.id} className="surface-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      exp.status === 'completed'
                        ? 'bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {exp.status === 'completed' ? 'Completed' : 'Planned'}
                  </span>
                  {exp.patternTitle && (
                    <span className="text-xs text-[var(--ink-muted)]">
                      Pattern: {exp.patternTitle}
                    </span>
                  )}
                </div>
                {exp.outcomeRating && (
                  <span className="rounded-full border border-[var(--border-soft)] px-2.5 py-0.5 text-xs capitalize">
                    {exp.outcomeRating.replace('_', ' ')}
                  </span>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2 text-sm">
                <div className="surface-subtle rounded-xl p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Old response
                  </p>
                  <p className="mt-1">{exp.oldResponse}</p>
                </div>
                <div className="surface-subtle rounded-xl p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-[var(--accent-sage)]">
                    New experiment
                  </p>
                  <p className="mt-1">{exp.newExperiment}</p>
                </div>
              </div>

              {exp.status === 'completed' ? (
                <div className="space-y-1.5 border-t border-[var(--border-soft)] pt-3 text-sm text-[var(--ink-secondary)]">
                  <p>
                    <strong className="text-[var(--ink-primary)]">Expected vs. Actual:</strong>{' '}
                    {exp.expectedOutcome} → {exp.actualOutcome}
                  </p>
                  <p>
                    <strong className="text-[var(--ink-primary)]">Learning:</strong>{' '}
                    {exp.learningNote}
                  </p>
                </div>
              ) : reflectingId === exp.id ? (
                <div className="surface-subtle rounded-xl p-4 space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-sage)]">
                    Observe what happened
                  </p>
                  <input
                    type="text"
                    value={expectedOutcome}
                    onChange={(e) => setExpectedOutcome(e.target.value)}
                    placeholder="What did you expect would happen?"
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="text"
                    value={actualOutcome}
                    onChange={(e) => setActualOutcome(e.target.value)}
                    placeholder="What actually happened?"
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-2 text-xs outline-none"
                  />
                  <textarea
                    rows={2}
                    value={learningNote}
                    onChange={(e) => setLearningNote(e.target.value)}
                    placeholder="Did the new response give you more freedom, or did it simply suppress a legitimate concern?"
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2.5 text-xs outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    {OUTCOME_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setOutcomeRating(opt.value)}
                        className={`rounded-full border px-3 py-1 text-xs transition ${
                          outcomeRating === opt.value
                            ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                            : 'border-[var(--border-soft)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReflectingId(null)}
                      className="px-3 py-1 text-xs text-[var(--ink-muted)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => handleComplete(exp.id)}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--ink-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Save reflection
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setReflectingId(exp.id)}
                    className="rounded-full border border-[var(--border-soft)] px-4 py-1.5 text-xs font-medium hover:border-[var(--accent-sage)]"
                  >
                    Record what happened
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
