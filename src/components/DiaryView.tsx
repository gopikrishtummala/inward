'use client';

import { useState } from 'react';
import { BookOpen, Check, Sparkles, Trash2 } from 'lucide-react';
import { EMOTION_OPTIONS, type DiaryEntry } from '@/types/inward';
import { addDiaryEntry, deleteDiaryEntry, updateDiaryEntry } from '@/lib/db';
import { buildLocalConverseReply } from '@/lib/localConverse';
import { VoiceDictationButton } from './VoiceDictationButton';

interface DiaryViewProps {
  entries: DiaryEntry[];
  aiOptIn: boolean;
  onChanged: () => void;
}

export function DiaryView({ entries, aiOptIn, onChanged }: DiaryViewProps) {
  const [whatIDid, setWhatIDid] = useState('');
  const [whatILearned, setWhatILearned] = useState('');
  const [howIFeltNote, setHowIFeltNote] = useState('');
  const [feelings, setFeelings] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [saving, setSaving] = useState(false);

  const [activeFollowUpId, setActiveFollowUpId] = useState<string | null>(null);
  const [followUpDraft, setFollowUpDraft] = useState('');

  const toggleFeeling = (emotion: string) => {
    setFeelings((prev) =>
      prev.includes(emotion) ? prev.filter((e) => e !== emotion) : [...prev, emotion]
    );
  };

  const canSave =
    whatIDid.trim().length > 0 ||
    whatILearned.trim().length > 0 ||
    howIFeltNote.trim().length > 0;

  const handleSave = async (askFollowUp: boolean) => {
    if (!canSave || saving) return;
    setSaving(true);
    try {
      let followUpQuestion: string | undefined;

      if (askFollowUp) {
        const combined = [
          whatIDid.trim() ? `What I did: ${whatIDid.trim()}` : '',
          whatILearned.trim() ? `What I learned: ${whatILearned.trim()}` : '',
          feelings.length ? `Feelings: ${feelings.join(', ')} (${intensity}/5)` : '',
          howIFeltNote.trim() ? `How I felt: ${howIFeltNote.trim()}` : '',
        ]
          .filter(Boolean)
          .join('. ');

        const turns = [
          {
            role: 'coach' as const,
            text: 'Tell me about your day — what you did, what you learned, and how you felt.',
            timestamp: new Date().toISOString(),
          },
          { role: 'user' as const, text: combined, timestamp: new Date().toISOString() },
        ];

        try {
          const res = await fetch('/api/converse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              turns,
              preferEngine: 'auto',
              allowCloudAi: aiOptIn,
            }),
          });
          const data = res.ok ? await res.json() : buildLocalConverseReply(turns);
          followUpQuestion = data.reply;
        } catch {
          followUpQuestion = buildLocalConverseReply(turns).reply;
        }
      }

      const saved = await addDiaryEntry({
        entryDate: new Date().toISOString().slice(0, 10),
        whatIDid: whatIDid.trim() || undefined,
        whatILearned: whatILearned.trim() || undefined,
        howIFeltNote: howIFeltNote.trim() || undefined,
        feelings,
        intensity,
        followUpQuestion,
      });

      setWhatIDid('');
      setWhatILearned('');
      setHowIFeltNote('');
      setFeelings([]);
      setIntensity(3);

      if (followUpQuestion) {
        setActiveFollowUpId(saved.id);
        setFollowUpDraft('');
      }
      onChanged();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveFollowUpAnswer = async (id: string) => {
    if (!followUpDraft.trim()) return;
    await updateDiaryEntry(id, { followUpAnswer: followUpDraft.trim() });
    setActiveFollowUpId(null);
    setFollowUpDraft('');
    onChanged();
  };

  const handleDelete = async (id: string) => {
    await deleteDiaryEntry(id);
    onChanged();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[var(--accent-sage)]" />
          <h2 className="font-serif-editorial text-3xl">Daily Diary</h2>
        </div>
        <p className="text-sm text-[var(--ink-secondary)]">
          A simple daily log of what you did, what you learned, and how you felt — saved locally on
          your device.
        </p>
      </div>

      {/* Simple 3-Part Daily Log Card */}
      <div className="surface-card rounded-2xl p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              What did I do today?
            </label>
            <VoiceDictationButton
              onTranscript={(text) =>
                setWhatIDid((prev) => (prev ? `${prev} ${text}`.trim() : text))
              }
            />
          </div>
          <textarea
            rows={3}
            value={whatIDid}
            onChange={(e) => setWhatIDid(e.target.value)}
            placeholder="Key moments from work, home, family, habits, or health…"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-medium text-[var(--ink-primary)]">
              What did I learn or notice?
            </label>
            <VoiceDictationButton
              onTranscript={(text) =>
                setWhatILearned((prev) => (prev ? `${prev} ${text}`.trim() : text))
              }
            />
          </div>
          <textarea
            rows={2}
            value={whatILearned}
            onChange={(e) => setWhatILearned(e.target.value)}
            placeholder="An insight, a pattern you caught, something technical or personal…"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[var(--ink-primary)]">
                How did I feel?
              </label>
              <VoiceDictationButton
                onTranscript={(text) =>
                  setHowIFeltNote((prev) => (prev ? `${prev} ${text}`.trim() : text))
                }
              />
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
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

          <div className="space-y-1.5">
            {EMOTION_OPTIONS.map((group) => (
              <div key={group.group} className="flex flex-wrap gap-1.5">
                {group.items.map((em) => {
                  const active = feelings.includes(em);
                  return (
                    <button
                      key={em}
                      type="button"
                      onClick={() => toggleFeeling(em)}
                      className={`rounded-full border px-3 py-1 text-xs transition ${
                        active
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                          : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                      }`}
                    >
                      {em}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <textarea
            rows={2}
            value={howIFeltNote}
            onChange={(e) => setHowIFeltNote(e.target.value)}
            placeholder="Optional note on your mood, energy, or what stayed with you…"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3 text-sm outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            disabled={!canSave || saving}
            onClick={() => handleSave(false)}
            className="rounded-full bg-[var(--ink-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-40"
          >
            {saving ? 'Saving…' : 'Save entry'}
          </button>
          <button
            type="button"
            disabled={!canSave || saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-sage)] disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
            Save &amp; ask 1 reflection question
          </button>
        </div>
      </div>

      {/* Chronological Diary Feed */}
      <section className="space-y-4">
        <h3 className="font-serif-editorial text-2xl">Past Entries ({entries.length})</h3>

        {entries.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--ink-secondary)]">
            No diary entries yet. Log today&apos;s highlights, learnings, and feelings above.
          </div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <article key={entry.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                  <span>{new Date(entry.createdAt).toLocaleString()}</span>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="text-[var(--ink-muted)] hover:text-[var(--accent-terracotta)]"
                    title="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {entry.feelings.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {entry.feelings.map((f) => (
                      <span
                        key={f}
                        className="rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-0.5 text-[11px] text-[var(--accent-sage)]"
                      >
                        {f}
                      </span>
                    ))}
                    <span className="text-[11px] text-[var(--ink-muted)]">
                      · intensity {entry.intensity}/5
                    </span>
                  </div>
                )}

                {entry.whatIDid && (
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                      What I did
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{entry.whatIDid}</p>
                  </div>
                )}

                {entry.whatILearned && (
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent-sage)]">
                      What I learned
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">
                      {entry.whatILearned}
                    </p>
                  </div>
                )}

                {entry.howIFeltNote && (
                  <div className="space-y-0.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                      How I felt
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">
                      {entry.howIFeltNote}
                    </p>
                  </div>
                )}

                {/* Backwards-compatible display for any earlier prompt-based entries */}
                {!entry.whatIDid && !entry.whatILearned && entry.content && (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{entry.content}</p>
                )}

                {entry.followUpQuestion && (
                  <div className="surface-subtle rounded-xl p-4 space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent-sage)]">
                      Reflection question
                    </p>
                    <p className="text-sm leading-relaxed">{entry.followUpQuestion}</p>

                    {entry.followUpAnswer ? (
                      <div className="border-t border-[var(--border-soft)] pt-2">
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">
                          {entry.followUpAnswer}
                        </p>
                      </div>
                    ) : activeFollowUpId === entry.id ? (
                      <div className="space-y-2 pt-1">
                        <textarea
                          rows={2}
                          value={followUpDraft}
                          onChange={(e) => setFollowUpDraft(e.target.value)}
                          placeholder="Jot a quick follow-up thought…"
                          className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2.5 text-sm outline-none focus:border-[var(--accent-sage)]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveFollowUpId(null)}
                            className="px-3 py-1 text-xs text-[var(--ink-muted)]"
                          >
                            Later
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveFollowUpAnswer(entry.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-sage)] px-3.5 py-1 text-xs font-medium text-white"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveFollowUpId(entry.id);
                          setFollowUpDraft('');
                        }}
                        className="text-xs font-medium text-[var(--accent-sage)] hover:underline"
                      >
                        Add a quick note →
                      </button>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
