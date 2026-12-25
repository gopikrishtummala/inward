'use client';

import { useEffect, useState } from 'react';
import { Check, Download, ShieldCheck, Trash2 } from 'lucide-react';
import {
  SELF_DIMENSIONS,
  type ConfidenceLevel,
  type ReflectionEntry,
  type SelfDimensionKey,
  type SelfProfileSnapshot,
} from '@/types/inward';
import {
  deleteAllLocalData,
  exportAllDataAsJson,
  exportAllDataAsMarkdown,
  saveConsent,
  saveProfileSnapshot,
} from '@/lib/db';

interface ProfileAndPrivacyViewProps {
  latestProfile?: SelfProfileSnapshot;
  entries: ReflectionEntry[];
  aiOptIn: boolean;
  onChanged: () => void;
  onResetAll: () => void;
}

function buildDefaultDimensions(): SelfProfileSnapshot['dimensions'] {
  return {
    self_awareness: { rating: 3, confidence: 'medium' },
    self_acceptance: { rating: 3, confidence: 'medium' },
    emotional_autonomy: { rating: 3, confidence: 'medium' },
    inner_coherence: { rating: 3, confidence: 'medium' },
    historical_integration: { rating: 2, confidence: 'low' },
    self_directed_growth: { rating: 3, confidence: 'medium' },
  };
}

export function ProfileAndPrivacyView({
  latestProfile,
  entries,
  aiOptIn,
  onChanged,
  onResetAll,
}: ProfileAndPrivacyViewProps) {
  const [dimensions, setDimensions] = useState<SelfProfileSnapshot['dimensions']>(
    latestProfile?.dimensions || buildDefaultDimensions()
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (latestProfile?.dimensions) {
      setDimensions(latestProfile.dimensions);
    }
  }, [latestProfile]);

  const updateDim = (
    key: SelfDimensionKey,
    patch: Partial<SelfProfileSnapshot['dimensions'][SelfDimensionKey]>
  ) => {
    setDimensions((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }));
  };

  const handleSaveProfile = async () => {
    await saveProfileSnapshot(dimensions);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
    onChanged();
  };

  const handleToggleAi = async (checked: boolean) => {
    await saveConsent({ aiReflectionOptIn: checked, onboardingCompleted: true });
    onChanged();
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = async () => {
    const json = await exportAllDataAsJson();
    downloadFile(json, `inward-export-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  };

  const handleExportMarkdown = async () => {
    const md = await exportAllDataAsMarkdown();
    downloadFile(md, `inward-export-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
  };

  const handleDeleteAll = async () => {
    await deleteAllLocalData();
    setConfirmDelete(false);
    onResetAll();
  };

  return (
    <div className="space-y-10">
      {/* Self-Relationship Profile (No aggregate score!) */}
      <section className="space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-serif-editorial text-3xl">Self-Relationship Profile</h2>
          <p className="text-sm text-[var(--ink-secondary)]">
            Six independent self-reported observations — never combined into a single total score.
            Notice natural asymmetry without turning any rating into a label about your worth.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {SELF_DIMENSIONS.map((dim) => {
            const current = dimensions[dim.key];
            return (
              <div key={dim.key} className="surface-card rounded-2xl p-5 space-y-3.5">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-editorial text-xl">{dim.title}</h3>
                    <span className="text-xs font-medium text-[var(--accent-sage)]">
                      {current.rating} / 5
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {dim.description}
                  </p>
                </div>

                {/* Rating selector */}
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateDim(dim.key, { rating: n })}
                      className={`h-8 flex-1 rounded-lg border text-xs font-medium transition ${
                        current.rating === n
                          ? 'border-[var(--accent-sage)] bg-[var(--accent-sage)] text-white'
                          : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <p className="text-xs italic text-[var(--ink-secondary)]">
                  “{dim.anchors[current.rating]}”
                </p>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--ink-muted)]">Confidence in rating:</span>
                  <div className="flex gap-1">
                    {(['low', 'medium', 'high'] as ConfidenceLevel[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateDim(dim.key, { confidence: c })}
                        className={`rounded-full px-2.5 py-0.5 capitalize transition ${
                          current.confidence === c
                            ? 'bg-[var(--bg-subtle)] font-medium text-[var(--ink-primary)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {entries.length > 0 && (
                  <select
                    value={current.exampleEntryId || ''}
                    onChange={(e) =>
                      updateDim(dim.key, { exampleEntryId: e.target.value || undefined })
                    }
                    className="w-full rounded-lg border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs outline-none"
                  >
                    <option value="">Link a real example from your entries (optional)</option>
                    {entries.slice(0, 12).map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {new Date(entry.createdAt).toLocaleDateString()} ·{' '}
                        {entry.presentExperience.slice(0, 55)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--accent-sage)]">
              <Check className="h-3.5 w-3.5" /> Profile snapshot saved locally
            </span>
          )}
          <button
            type="button"
            onClick={handleSaveProfile}
            className="rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90"
          >
            Save profile reflection
          </button>
        </div>
      </section>

      {/* Privacy & Data Ownership */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-[var(--accent-sage)]" />
          <div className="space-y-1">
            <h3 className="font-serif-editorial text-2xl">Privacy &amp; Data Ownership</h3>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              All reflections are stored locally in your browser&apos;s IndexedDB. Browser storage
              is convenient and private to this device profile, though not a hardware-encrypted
              vault — avoid sharing this browser profile if you want strict confidentiality.
            </p>
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-4">
          <input
            type="checkbox"
            checked={aiOptIn}
            onChange={(e) => handleToggleAi(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--accent-sage)]"
          />
          <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <p className="font-medium text-[var(--ink-primary)]">
              Socratic AI Reflection ({aiOptIn ? 'Enabled' : 'Off — 100% Local Mode'})
            </p>
            <p>
              When enabled, minimal excerpts of your current entry are sent to the configured AI
              provider solely to generate structured reflections and questions. Deleting local data
              removes everything on this device immediately; transient API requests are governed by
              the configured provider&apos;s API retention policy.
            </p>
          </div>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-sage)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-sage)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export Markdown
            </button>
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] px-4 py-2 text-xs text-[var(--accent-terracotta)] hover:border-[var(--accent-terracotta)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete all local data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--accent-terracotta)]">Permanently erase?</span>
              <button
                type="button"
                onClick={handleDeleteAll}
                className="rounded-full bg-[var(--accent-terracotta)] px-3.5 py-1.5 text-xs font-medium text-white"
              >
                Yes, erase all
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-[var(--ink-muted)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
