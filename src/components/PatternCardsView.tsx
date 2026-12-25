'use client';

import { useState } from 'react';
import { Check, Edit3, FlaskConical, HelpCircle, Plus, X } from 'lucide-react';
import {
  CONTEXT_AREAS,
  type ContextArea,
  type PatternCardWithDetails,
  type PatternHypothesis,
} from '@/types/inward';
import {
  addHypothesisToCard,
  createPatternCardWithInitialData,
  updateHypothesis,
  updatePatternCardNotes,
} from '@/lib/db';

interface PatternCardsViewProps {
  cards: PatternCardWithDetails[];
  onChanged: () => void;
  onStartExperiment: (card: PatternCardWithDetails) => void;
}

export function PatternCardsView({
  cards,
  onChanged,
  onStartExperiment,
}: PatternCardsViewProps) {
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArea, setNewArea] = useState<ContextArea>('work');
  const [newObs, setNewObs] = useState('');
  const [newHyp, setNewHyp] = useState('');

  const [editingHypId, setEditingHypId] = useState<string | null>(null);
  const [editingHypText, setEditingHypText] = useState('');
  const [addingHypCardId, setAddingHypCardId] = useState<string | null>(null);
  const [manualHypText, setManualHypText] = useState('');

  const [reexamineCardId, setReexamineCardId] = useState<string | null>(null);
  const [reEvidence, setReEvidence] = useState('');
  const [reProtection, setReProtection] = useState('');
  const [reAlternative, setReAlternative] = useState('');
  const [reUnknowns, setReUnknowns] = useState('');

  const openReexamine = (card: PatternCardWithDetails) => {
    setReexamineCardId(card.id);
    setReEvidence(card.reexamineEvidence || '');
    setReProtection(card.reexamineProtection || '');
    setReAlternative(card.reexamineAlternative || '');
    setReUnknowns(card.unknownsNote || '');
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newObs.trim()) return;
    await createPatternCardWithInitialData({
      title: newTitle.trim(),
      contextArea: newArea,
      observationSummary: newObs.trim(),
      sourceEntryIds: [],
      hypothesisStatement: newHyp.trim() || undefined,
      hypothesisSource: 'user',
      hypothesisStatus: 'confirmed',
    });
    setNewTitle('');
    setNewObs('');
    setNewHyp('');
    setCreating(false);
    onChanged();
  };

  const handleStatusChange = async (
    hyp: PatternHypothesis,
    status: PatternHypothesis['status']
  ) => {
    await updateHypothesis(hyp.id, { status });
    onChanged();
  };

  const handleSaveEditedHyp = async (id: string) => {
    if (!editingHypText.trim()) return;
    await updateHypothesis(id, {
      status: 'edited',
      userEditedText: editingHypText.trim(),
    });
    setEditingHypId(null);
    setEditingHypText('');
    onChanged();
  };

  const handleAddManualHyp = async (cardId: string) => {
    if (!manualHypText.trim()) return;
    await addHypothesisToCard(cardId, manualHypText.trim(), 'user', 'confirmed');
    setAddingHypCardId(null);
    setManualHypText('');
    onChanged();
  };

  const handleSaveReexamine = async (cardId: string) => {
    await updatePatternCardNotes(cardId, {
      reexamineEvidence: reEvidence.trim() || undefined,
      reexamineProtection: reProtection.trim() || undefined,
      reexamineAlternative: reAlternative.trim() || undefined,
      unknownsNote: reUnknowns.trim() || undefined,
    });
    setReexamineCardId(null);
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif-editorial text-3xl">Pattern Cards</h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            Separate what was observed from tentative interpretations. Confirm, edit, or reject any
            hypothesis — you are the authority on your experience.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreating((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-sage)]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Pattern Card
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreateCard} className="surface-card rounded-2xl p-5 space-y-4">
          <p className="text-sm font-medium">Create a Pattern Card</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Pattern name (e.g., Withdrawing after criticism)"
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-sage)]"
            />
            <select
              value={newArea}
              onChange={(e) => setNewArea(e.target.value as ContextArea)}
              className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none"
            >
              {CONTEXT_AREAS.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={newObs}
            onChange={(e) => setNewObs(e.target.value)}
            placeholder="Observed fact (e.g., I went quiet after receiving unexpected feedback twice this week.)"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-sage)]"
          />
          <input
            type="text"
            value={newHyp}
            onChange={(e) => setNewHyp(e.target.value)}
            placeholder="Optional belief or hypothesis (e.g., I treat criticism as a judgment of my overall worth)"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-sage)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-3 py-1.5 text-xs text-[var(--ink-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--ink-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
            >
              Create card
            </button>
          </div>
        </form>
      )}

      {cards.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-2">
          <p className="font-serif-editorial text-xl">No Pattern Cards yet</p>
          <p className="text-sm text-[var(--ink-secondary)]">
            Log a moment in <strong>Observe</strong> and save it as a Pattern Card, or create one
            above.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {cards.map((card) => {
            const proposed = card.hypotheses.filter((h) => h.status === 'proposed');
            const confirmed = card.hypotheses.filter(
              (h) => h.status === 'confirmed' || h.status === 'edited'
            );
            const rejected = card.hypotheses.filter((h) => h.status === 'rejected');

            return (
              <article key={card.id} className="surface-card rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] capitalize text-[var(--ink-secondary)]">
                      {card.contextArea}
                    </span>
                    <h3 className="mt-1.5 font-serif-editorial text-2xl">{card.title}</h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openReexamine(card)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] px-3.5 py-1.5 text-xs font-medium hover:border-[var(--accent-sage)]"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      Re-examine
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartExperiment(card)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage)] px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                      Design experiment
                    </button>
                  </div>
                </div>

                {/* 4-Part Evidence Discipline Grid */}
                <div className="grid gap-4 md:grid-cols-2">
                  {/* 1. Observed */}
                  <div className="surface-subtle rounded-xl p-4 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-sage)]">
                      Observed ({card.observations.length})
                    </p>
                    <ul className="space-y-2 text-sm text-[var(--ink-primary)]">
                      {card.observations.map((obs) => (
                        <li key={obs.id} className="leading-relaxed">
                          • {obs.summary}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* 2. User-Confirmed Beliefs */}
                  <div className="surface-subtle rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                        User-Confirmed Beliefs ({confirmed.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => setAddingHypCardId(card.id)}
                        className="text-[11px] text-[var(--accent-sage)] hover:underline"
                      >
                        + Add belief
                      </button>
                    </div>

                    {confirmed.length === 0 ? (
                      <p className="text-xs text-[var(--ink-muted)]">
                        No belief confirmed yet. Confirm or edit a hypothesis below, or write your
                        own.
                      </p>
                    ) : (
                      <ul className="space-y-2 text-sm">
                        {confirmed.map((h) => (
                          <li key={h.id} className="leading-relaxed">
                            • {h.userEditedText || h.statement}
                          </li>
                        ))}
                      </ul>
                    )}

                    {addingHypCardId === card.id && (
                      <div className="mt-2 space-y-2">
                        <input
                          type="text"
                          value={manualHypText}
                          onChange={(e) => setManualHypText(e.target.value)}
                          placeholder="Write your own belief or interpretation..."
                          className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleAddManualHyp(card.id)}
                            className="rounded-full bg-[var(--ink-primary)] px-3 py-1 text-[11px] text-[var(--bg-canvas)]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingHypCardId(null)}
                            className="text-[11px] text-[var(--ink-muted)]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Possible Interpretations (Pending Review) */}
                {proposed.length > 0 && (
                  <div className="rounded-xl border border-dashed border-[var(--border-soft)] p-4 space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Possible Interpretations (Hypotheses awaiting your review)
                    </p>
                    {proposed.map((hyp) => (
                      <div key={hyp.id} className="space-y-2">
                        {editingHypId === hyp.id ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={editingHypText}
                              onChange={(e) => setEditingHypText(e.target.value)}
                              className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-2.5 text-sm outline-none"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveEditedHyp(hyp.id)}
                                className="rounded-full bg-[var(--accent-sage)] px-3 py-1 text-xs text-white"
                              >
                                Save my wording
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingHypId(null)}
                                className="text-xs text-[var(--ink-muted)]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm leading-relaxed">{hyp.statement}</p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(hyp, 'confirmed')}
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] px-2.5 py-1 text-xs hover:border-[var(--accent-sage)]"
                              >
                                <Check className="h-3 w-3" /> Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingHypId(hyp.id);
                                  setEditingHypText(hyp.statement);
                                }}
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] px-2.5 py-1 text-xs hover:border-[var(--ink-muted)]"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(hyp, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] px-2.5 py-1 text-xs hover:border-[var(--accent-terracotta)]"
                              >
                                <X className="h-3 w-3" /> Reject
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. Unknowns & Re-examine Summary */}
                <div className="space-y-2 border-t border-[var(--border-soft)] pt-3 text-xs text-[var(--ink-secondary)]">
                  <p>
                    <strong className="text-[var(--ink-primary)]">Unknown:</strong>{' '}
                    {card.unknownsNote || 'Origins and broader triggers are still open.'}
                  </p>
                  {card.reexamineAlternative && (
                    <p>
                      <strong className="text-[var(--accent-sage)]">
                        Alternative perspective:
                      </strong>{' '}
                      {card.reexamineAlternative}
                    </p>
                  )}
                  {rejected.length > 0 && (
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {rejected.length} rejected AI hypothesis{rejected.length > 1 ? 'es' : ''}{' '}
                      (kept out of your beliefs).
                    </p>
                  )}
                </div>

                {/* Re-examine Inline Drawer */}
                {reexamineCardId === card.id && (
                  <div className="surface-subtle rounded-xl p-4 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-sage)]">
                      Re-examine this pattern
                    </p>
                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          What present evidence supports this interpretation — and what contradicts
                          it?
                        </label>
                        <textarea
                          rows={2}
                          value={reEvidence}
                          onChange={(e) => setReEvidence(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          What is this protective response trying to guard me from?
                        </label>
                        <input
                          type="text"
                          value={reProtection}
                          onChange={(e) => setReProtection(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          What alternative interpretation might also be true?
                        </label>
                        <input
                          type="text"
                          value={reAlternative}
                          onChange={(e) => setReAlternative(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium mb-1">
                          What remains unknown?
                        </label>
                        <input
                          type="text"
                          value={reUnknowns}
                          onChange={(e) => setReUnknowns(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReexamineCardId(null)}
                        className="px-3 py-1 text-xs text-[var(--ink-muted)]"
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveReexamine(card.id)}
                        className="rounded-full bg-[var(--ink-primary)] px-4 py-1.5 text-xs font-medium text-[var(--bg-canvas)]"
                      >
                        Save re-examination
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
