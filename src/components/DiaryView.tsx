'use client';

import { useState } from 'react';
import { BookOpen, Check, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import {
  DIARY_PROMPT_THEMES,
  EMOTION_OPTIONS,
  type DiaryEntry,
  type DiaryPromptTheme,
} from '@/types/inward';
import { addDiaryEntry, deleteDiaryEntry, updateDiaryEntry } from '@/lib/db';
import { buildLocalConverseReply } from '@/lib/localConverse';

interface DiaryViewProps {
  entries: DiaryEntry[];
  aiOptIn: boolean;
  onChanged: () => void;
}

export function DiaryView({ entries, aiOptIn, onChanged }: DiaryViewProps) {
  const [selectedTheme, setSelectedTheme] = useState<DiaryPromptTheme>('feelings');
  const [promptIndex, setPromptIndex] = useState(0);
  const [customPromptMode, setCustomPromptMode] = useState(false);

  const [feelings, setFeelings] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [bodyCue, setBodyCue] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const [activeFollowUpId, setActiveFollowUpId] = useState<string | null>(null);
  const [followUpDraft, setFollowUpDraft] = useState('');
  const [filterTheme, setFilterTheme] = useState<DiaryPromptTheme | 'all'>('all');

  const themeObj =
    DIARY_PROMPT_THEMES.find((t) => t.key === selectedTheme) || DIARY_PROMPT_THEMES[0];
  const currentPrompt = customPromptMode
    ? 'Open reflection — write whatever is present right now.'
    : themeObj.prompts[promptIndex % themeObj.prompts.length];

  const toggleFeeling = (emotion: string) => {
    setFeelings((prev) =>
      prev.includes(emotion) ? prev.filter((e) => e !== emotion) : [...prev, emotion]
    );
  };

  const handleNextPrompt = () => {
    setCustomPromptMode(false);
    setPromptIndex((i) => (i + 1) % themeObj.prompts.length);
  };

  const handleSelectTheme = (key: DiaryPromptTheme) => {
    setSelectedTheme(key);
    setPromptIndex(0);
    setCustomPromptMode(false);
  };

  const handleSave = async (askFollowUp: boolean) => {
    if (!content.trim() || saving) return;
    setSaving(true);
    try {
      let followUpQuestion: string | undefined;

      if (askFollowUp) {
        const turns = [
          { role: 'coach' as const, text: currentPrompt, timestamp: new Date().toISOString() },
          {
            role: 'user' as const,
            text: `${feelings.length ? `Feelings: ${feelings.join(', ')} (${intensity}/5). ` : ''}${
              bodyCue.trim() ? `Body: ${bodyCue.trim()}. ` : ''
            }${content.trim()}`,
            timestamp: new Date().toISOString(),
          },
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
        promptTheme: selectedTheme,
        promptText: currentPrompt,
        feelings,
        intensity,
        bodyCue: bodyCue.trim() || undefined,
        content: content.trim(),
        followUpQuestion,
      });

      setContent('');
      setFeelings([]);
      setIntensity(3);
      setBodyCue('');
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

  const filteredEntries =
    filterTheme === 'all' ? entries : entries.filter((e) => e.promptTheme === filterTheme);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-[var(--accent-sage)]" />
          <h2 className="font-serif-editorial text-3xl">Diary &amp; Probing Questions</h2>
        </div>
        <p className="text-sm text-[var(--ink-secondary)]">
          Slow down and look beneath the surface. Pick a probing question, name what you are
          feeling, and write honestly — everything stays local on your device.
        </p>
      </div>

      {/* Theme Selector */}
      <div className="flex flex-wrap gap-2">
        {DIARY_PROMPT_THEMES.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => handleSelectTheme(t.key)}
            className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
              selectedTheme === t.key
                ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] font-medium text-[var(--accent-sage)]'
                : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Probing Question + Writing Card */}
      <div className="surface-card rounded-2xl p-6 space-y-5">
        <div className="surface-subtle rounded-xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent-sage)]">
              Probing Question · {themeObj.label}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleNextPrompt}
                className="inline-flex items-center gap-1 text-xs text-[var(--accent-sage)] hover:underline"
              >
                <RefreshCw className="h-3 w-3" />
                Next question
              </button>
              <button
                type="button"
                onClick={() => setCustomPromptMode((v) => !v)}
                className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                {customPromptMode ? 'Use prompt' : 'Write freely'}
              </button>
            </div>
          </div>

          <p className="font-serif-editorial text-xl leading-snug text-[var(--ink-primary)]">
            {currentPrompt}
          </p>
          <p className="text-xs text-[var(--ink-muted)]">{themeObj.subtitle}</p>
        </div>

        {/* Feelings Check-in */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              What feelings are present right now?
            </label>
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

          <input
            type="text"
            value={bodyCue}
            onChange={(e) => setBodyCue(e.target.value)}
            placeholder="Optional body cue (e.g., tight jaw, heavy chest, restless energy)"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        {/* Diary Writing Surface */}
        <div className="space-y-1.5">
          <textarea
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write without editing or judging yourself. You can notice what arose without turning it into a verdict about who you are…"
            className="w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed outline-none focus:border-[var(--accent-sage)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={!content.trim() || saving}
            onClick={() => handleSave(false)}
            className="rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-sage)] disabled:opacity-40"
          >
            Save to diary
          </button>
          <button
            type="button"
            disabled={!content.trim() || saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90 disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : 'Save & ask a deeper question'}
          </button>
        </div>
      </div>

      {/* Diary Entries Archive */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-serif-editorial text-2xl">
            Past Diary Entries ({filteredEntries.length})
          </h3>
          <select
            value={filterTheme}
            onChange={(e) => setFilterTheme(e.target.value as DiaryPromptTheme | 'all')}
            className="rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs outline-none"
          >
            <option value="all">All themes</option>
            {DIARY_PROMPT_THEMES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--ink-secondary)]">
            No diary entries yet. Answer one probing question above to begin.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEntries.map((entry) => {
              const label =
                DIARY_PROMPT_THEMES.find((t) => t.key === entry.promptTheme)?.label ||
                entry.promptTheme;
              return (
                <article key={entry.id} className="surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]">
                        {label}
                      </span>
                      <span>{new Date(entry.createdAt).toLocaleString()}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="text-[var(--ink-muted)] hover:text-[var(--accent-terracotta)]"
                      title="Delete diary entry"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="font-serif-editorial text-base italic text-[var(--ink-secondary)]">
                    “{entry.promptText}”
                  </p>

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
                      {entry.bodyCue && (
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          · body: {entry.bodyCue}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-primary)]">
                    {entry.content}
                  </p>

                  {entry.followUpQuestion && (
                    <div className="surface-subtle rounded-xl p-4 space-y-2.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--accent-sage)]">
                        Deeper probing question
                      </p>
                      <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                        {entry.followUpQuestion}
                      </p>

                      {entry.followUpAnswer ? (
                        <div className="border-t border-[var(--border-soft)] pt-2.5">
                          <p className="text-[11px] text-[var(--ink-muted)] mb-1">Your reflection:</p>
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink-primary)]">
                            {entry.followUpAnswer}
                          </p>
                        </div>
                      ) : activeFollowUpId === entry.id ? (
                        <div className="space-y-2 pt-1">
                          <textarea
                            rows={3}
                            value={followUpDraft}
                            onChange={(e) => setFollowUpDraft(e.target.value)}
                            placeholder="Sit with that question and write what comes up…"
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
                              Save reflection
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
                          Answer this question →
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
