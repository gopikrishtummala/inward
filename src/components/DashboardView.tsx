'use client';

import { ArrowRight, Compass, Eye, FlaskConical, Layers } from 'lucide-react';
import type {
  BehavioralExperiment,
  PatternCardWithDetails,
  ReflectionEntry,
} from '@/types/inward';

interface DashboardViewProps {
  entries: ReflectionEntry[];
  cards: PatternCardWithDetails[];
  experiments: BehavioralExperiment[];
  onNavigate: (tab: 'talk' | 'observe' | 'patterns' | 'experiments' | 'profile') => void;
}

export function DashboardView({
  entries,
  cards,
  experiments,
  onNavigate,
}: DashboardViewProps) {
  const emotionCounts = entries.reduce<Record<string, number>>((acc, entry) => {
    entry.emotions.forEach((em) => {
      acc[em] = (acc[em] || 0) + 1;
    });
    return acc;
  }, {});

  const topEmotions = Object.entries(emotionCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const completedExperiments = experiments.filter((e) => e.status === 'completed').length;
  const plannedExperiments = experiments.filter((e) => e.status === 'planned').length;

  return (
    <div className="space-y-8">
      <div className="surface-card rounded-2xl p-6 space-y-3">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent-sage)]">
          Sakshi Bhava · Witnessing without identifying
        </p>
        <h2 className="font-serif-editorial text-2xl sm:text-3xl leading-snug">
          You are not every thought that arises, nor the pattern you have repeated.
        </h2>
        <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
          Use Inward to move quietly from <em>&ldquo;I keep doing this&rdquo;</em> to{' '}
          <em>&ldquo;I understand why this happens, and I have a choice in how I respond.&rdquo;</em>
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('talk')}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-medium text-[var(--bg-canvas)] hover:opacity-90"
          >
            Start a 1:1 voice/text reflection
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('observe')}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] px-4 py-2.5 text-xs font-medium hover:border-[var(--accent-sage)]"
          >
            Quick structured log
          </button>
        </div>
      </div>

      {/* Lightweight grounded counts (non-gamified) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('observe')}
          className="surface-card rounded-2xl p-5 text-left transition hover:border-[var(--accent-sage)]"
        >
          <Eye className="h-4 w-4 text-[var(--accent-sage)]" />
          <p className="mt-3 font-serif-editorial text-3xl">{entries.length}</p>
          <p className="text-xs text-[var(--ink-secondary)]">Moments observed</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('patterns')}
          className="surface-card rounded-2xl p-5 text-left transition hover:border-[var(--accent-sage)]"
        >
          <Layers className="h-4 w-4 text-[var(--accent-sage)]" />
          <p className="mt-3 font-serif-editorial text-3xl">{cards.length}</p>
          <p className="text-xs text-[var(--ink-secondary)]">Pattern Cards explored</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('experiments')}
          className="surface-card rounded-2xl p-5 text-left transition hover:border-[var(--accent-sage)]"
        >
          <FlaskConical className="h-4 w-4 text-[var(--accent-sage)]" />
          <p className="mt-3 font-serif-editorial text-3xl">
            {completedExperiments}
            <span className="ml-1.5 text-sm font-sans text-[var(--ink-muted)]">
              / {experiments.length}
            </span>
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            Experiments reflected on ({plannedExperiments} planned)
          </p>
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Recurring emotions observed */}
        <div className="surface-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-editorial text-xl">Recurring Emotions Observed</h3>
            <Compass className="h-4 w-4 text-[var(--ink-muted)]" />
          </div>
          {topEmotions.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              As you log moments, recurring emotions will appear here as simple observations.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {topEmotions.map(([emotion, count]) => (
                <span
                  key={emotion}
                  className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs text-[var(--ink-primary)]"
                >
                  {emotion} <span className="text-[var(--ink-muted)]">· {count}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Recent Observations */}
        <div className="surface-card rounded-2xl p-5 space-y-3">
          <h3 className="font-serif-editorial text-xl">Recent Observations</h3>
          {entries.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">No entries yet.</p>
          ) : (
            <ul className="space-y-3">
              {entries.slice(0, 4).map((entry) => (
                <li
                  key={entry.id}
                  className="border-b border-[var(--border-soft)] pb-2.5 last:border-0 last:pb-0"
                >
                  <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                    <span className="capitalize">{entry.contextArea}</span>
                    <span>{new Date(entry.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="mt-0.5 text-sm leading-snug text-[var(--ink-primary)]">
                    {entry.presentExperience}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Felt {entry.emotions.join(', ').toLowerCase()} → {entry.protectiveResponse}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
