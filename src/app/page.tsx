'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CircleDot,
  Compass,
  Eye,
  FlaskConical,
  Layers,
  MessageCircle,
  Shield,
} from 'lucide-react';
import type {
  AudioRecordingLog,
  BehavioralExperiment,
  CircleCheckin,
  CircleObservationLog,
  ConsentRecord,
  DiaryEntry,
  PatternCardWithDetails,
  ReflectionEntry,
  SelfProfileSnapshot,
} from '@/types/inward';
import {
  getAllExperiments,
  getAudioRecordings,
  getCircleCheckins,
  getCircleLogs,
  getConsent,
  getDiaryEntries,
  getLatestProfileSnapshot,
  getPatternCardsWithDetails,
  getReflectionEntries,
} from '@/lib/db';
import { OnboardingFlow } from '@/components/OnboardingFlow';
import { DashboardView } from '@/components/DashboardView';
import { TalkSessionView } from '@/components/TalkSessionView';
import { DiaryView } from '@/components/DiaryView';
import { LifeCirclesView } from '@/components/LifeCirclesView';
import { ObserveForm } from '@/components/ObserveForm';
import { PatternCardsView } from '@/components/PatternCardsView';
import { ExperimentsView } from '@/components/ExperimentsView';
import { ProfileAndPrivacyView } from '@/components/ProfileAndPrivacyView';

type TabKey =
  | 'talk'
  | 'circles'
  | 'diary'
  | 'dashboard'
  | 'observe'
  | 'patterns'
  | 'experiments'
  | 'profile';

export default function HomePage() {
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState<ConsentRecord | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<TabKey>('talk');

  const [entries, setEntries] = useState<ReflectionEntry[]>([]);
  const [cards, setCards] = useState<PatternCardWithDetails[]>([]);
  const [experiments, setExperiments] = useState<BehavioralExperiment[]>([]);
  const [audioLogs, setAudioLogs] = useState<AudioRecordingLog[]>([]);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [circleCheckins, setCircleCheckins] = useState<CircleCheckin[]>([]);
  const [circleLogs, setCircleLogs] = useState<CircleObservationLog[]>([]);
  const [latestProfile, setLatestProfile] = useState<SelfProfileSnapshot | undefined>(undefined);
  const [prefillExpCard, setPrefillExpCard] = useState<PatternCardWithDetails | null>(null);

  const loadAll = useCallback(async () => {
    const [c, e, p, ex, prof, audios, diary, cCheckins, cLogs] = await Promise.all([
      getConsent(),
      getReflectionEntries(),
      getPatternCardsWithDetails(),
      getAllExperiments(),
      getLatestProfileSnapshot(),
      getAudioRecordings(),
      getDiaryEntries(),
      getCircleCheckins(),
      getCircleLogs(),
    ]);
    setConsent(c);
    setEntries(e);
    setCards(p);
    setExperiments(ex);
    setLatestProfile(prof);
    setAudioLogs(audios);
    setDiaryEntries(diary);
    setCircleCheckins(cCheckins);
    setCircleLogs(cLogs);
    setReady(true);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--ink-muted)]">
        Opening Inward…
      </div>
    );
  }

  if (!consent?.onboardingCompleted) {
    return <OnboardingFlow onComplete={loadAll} />;
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'talk', label: '1:1 Talk', icon: <MessageCircle className="h-4 w-4" /> },
    { key: 'circles', label: 'Life Circles', icon: <CircleDot className="h-4 w-4" /> },
    { key: 'diary', label: 'Diary', icon: <BookOpen className="h-4 w-4" /> },
    { key: 'dashboard', label: 'Overview', icon: <Compass className="h-4 w-4" /> },
    { key: 'observe', label: 'Quick Log', icon: <Eye className="h-4 w-4" /> },
    { key: 'patterns', label: 'Patterns', icon: <Layers className="h-4 w-4" /> },
    { key: 'experiments', label: 'Practice', icon: <FlaskConical className="h-4 w-4" /> },
    { key: 'profile', label: 'Profile & Privacy', icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-10 border-b border-[var(--border-soft)] bg-[var(--bg-canvas)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="font-serif-editorial text-2xl tracking-tight">Inward</span>
            <span className="hidden rounded-full border border-[var(--border-soft)] px-2.5 py-0.5 text-[11px] text-[var(--ink-muted)] sm:inline-block">
              {consent.aiReflectionOptIn ? 'Socratic AI on' : 'Local-only mode'}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-1">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activeTab === item.key
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        {activeTab === 'talk' && (
          <TalkSessionView
            aiOptIn={consent.aiReflectionOptIn}
            onSaved={loadAll}
            onGoToPatterns={() => setActiveTab('patterns')}
          />
        )}

        {activeTab === 'circles' && (
          <LifeCirclesView
            checkins={circleCheckins}
            logs={circleLogs}
            onChanged={loadAll}
            onGoToPatterns={() => setActiveTab('patterns')}
          />
        )}

        {activeTab === 'diary' && (
          <DiaryView
            entries={diaryEntries}
            aiOptIn={consent.aiReflectionOptIn}
            onChanged={loadAll}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            entries={entries}
            cards={cards}
            experiments={experiments}
            audioLogs={audioLogs}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'observe' && (
          <ObserveForm
            aiOptIn={consent.aiReflectionOptIn}
            recentEntries={entries}
            patternCards={cards}
            onSaved={loadAll}
          />
        )}

        {activeTab === 'patterns' && (
          <PatternCardsView
            cards={cards}
            onChanged={loadAll}
            onStartExperiment={(card) => {
              setPrefillExpCard(card);
              setActiveTab('experiments');
            }}
          />
        )}

        {activeTab === 'experiments' && (
          <ExperimentsView
            experiments={experiments}
            cards={cards}
            prefillCard={prefillExpCard}
            onClearPrefill={() => setPrefillExpCard(null)}
            onChanged={loadAll}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileAndPrivacyView
            latestProfile={latestProfile}
            entries={entries}
            aiOptIn={consent.aiReflectionOptIn}
            onChanged={loadAll}
            onResetAll={() => {
              setActiveTab('dashboard');
              loadAll();
            }}
          />
        )}
      </main>

      <footer className="border-t border-[var(--border-soft)] py-5 text-center text-xs text-[var(--ink-muted)]">
        Inward · Local-first self-reflection tool, not therapy or clinical diagnosis.
      </footer>
    </div>
  );
}
