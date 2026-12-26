import Dexie, { type EntityTable } from 'dexie';
import type {
  AudioRecordingLog,
  BehavioralExperiment,
  CircleCheckin,
  CircleObservationLog,
  ConsentRecord,
  ContextArea,
  DiaryEntry,
  PatternCard,
  PatternCardWithDetails,
  PatternHypothesis,
  PatternObservation,
  ReflectionEntry,
  SelfProfileSnapshot,
} from '@/types/inward';

class InwardDatabase extends Dexie {
  reflection_entries!: EntityTable<ReflectionEntry, 'id'>;
  pattern_cards!: EntityTable<PatternCard, 'id'>;
  pattern_observations!: EntityTable<PatternObservation, 'id'>;
  pattern_hypotheses!: EntityTable<PatternHypothesis, 'id'>;
  behavioral_experiments!: EntityTable<BehavioralExperiment, 'id'>;
  self_profile_snapshots!: EntityTable<SelfProfileSnapshot, 'id'>;
  consent_records!: EntityTable<ConsentRecord, 'id'>;
  audio_recordings!: EntityTable<AudioRecordingLog, 'id'>;
  diary_entries!: EntityTable<DiaryEntry, 'id'>;
  circle_checkins!: EntityTable<CircleCheckin, 'id'>;
  circle_logs!: EntityTable<CircleObservationLog, 'id'>;

  constructor() {
    super('inward_local_v1');
    this.version(1).stores({
      reflection_entries: 'id, createdAt, contextArea',
      pattern_cards: 'id, updatedAt, contextArea',
      pattern_observations: 'id, patternCardId, createdAt',
      pattern_hypotheses: 'id, patternCardId, status, updatedAt',
      behavioral_experiments: 'id, patternCardId, status, createdAt',
      self_profile_snapshots: 'id, createdAt',
      consent_records: 'id, consentTimestamp',
    });
    this.version(2).stores({
      reflection_entries: 'id, createdAt, contextArea',
      pattern_cards: 'id, updatedAt, contextArea',
      pattern_observations: 'id, patternCardId, createdAt',
      pattern_hypotheses: 'id, patternCardId, status, updatedAt',
      behavioral_experiments: 'id, patternCardId, status, createdAt',
      self_profile_snapshots: 'id, createdAt',
      consent_records: 'id, consentTimestamp',
      audio_recordings: 'id, createdAt',
    });
    this.version(3).stores({
      reflection_entries: 'id, createdAt, contextArea',
      pattern_cards: 'id, updatedAt, contextArea',
      pattern_observations: 'id, patternCardId, createdAt',
      pattern_hypotheses: 'id, patternCardId, status, updatedAt',
      behavioral_experiments: 'id, patternCardId, status, createdAt',
      self_profile_snapshots: 'id, createdAt',
      consent_records: 'id, consentTimestamp',
      audio_recordings: 'id, createdAt',
      diary_entries: 'id, createdAt, promptTheme',
    });
    this.version(4).stores({
      reflection_entries: 'id, createdAt, contextArea',
      pattern_cards: 'id, updatedAt, contextArea',
      pattern_observations: 'id, patternCardId, createdAt',
      pattern_hypotheses: 'id, patternCardId, status, updatedAt',
      behavioral_experiments: 'id, patternCardId, status, createdAt',
      self_profile_snapshots: 'id, createdAt',
      consent_records: 'id, consentTimestamp',
      audio_recordings: 'id, createdAt',
      diary_entries: 'id, createdAt, promptTheme',
      circle_checkins: 'id, createdAt, circleKey',
      circle_logs: 'id, createdAt, circleKey',
    });
  }
}

export const db = new InwardDatabase();

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export const POLICY_VERSION = '2026-12-v1';

export async function getConsent(): Promise<ConsentRecord | undefined> {
  return db.consent_records.get('primary');
}

export async function saveConsent(
  updates: Partial<Omit<ConsentRecord, 'id' | 'policyVersion'>> & {
    aiReflectionOptIn: boolean;
  }
): Promise<ConsentRecord> {
  const existing = await getConsent();
  const record: ConsentRecord = {
    id: 'primary',
    policyVersion: POLICY_VERSION,
    consentTimestamp: new Date().toISOString(),
    onboardingCompleted: existing?.onboardingCompleted ?? false,
    curiosityReason: existing?.curiosityReason,
    primaryArea: existing?.primaryArea,
    ...updates,
  };
  await db.consent_records.put(record);
  return record;
}

export async function addReflectionEntry(
  input: Omit<ReflectionEntry, 'id' | 'createdAt'>
): Promise<ReflectionEntry> {
  const entry: ReflectionEntry = {
    ...input,
    id: createId('entry'),
    createdAt: new Date().toISOString(),
  };
  await db.reflection_entries.add(entry);
  return entry;
}

export async function getReflectionEntries(): Promise<ReflectionEntry[]> {
  return db.reflection_entries.orderBy('createdAt').reverse().toArray();
}

export async function createPatternCardWithInitialData(params: {
  title: string;
  contextArea: ContextArea;
  observationSummary: string;
  sourceEntryIds: string[];
  hypothesisStatement?: string;
  hypothesisSource?: 'ai' | 'user';
  hypothesisStatus?: PatternHypothesis['status'];
  confidenceNote?: string;
  unknownsNote?: string;
}): Promise<PatternCard> {
  const now = new Date().toISOString();
  const card: PatternCard = {
    id: createId('pattern'),
    title: params.title,
    contextArea: params.contextArea,
    createdAt: now,
    updatedAt: now,
    unknownsNote:
      params.unknownsNote ||
      'Whether this pattern originated earlier in life or reflects current circumstances is not yet clear.',
  };

  await db.transaction(
    'rw',
    db.pattern_cards,
    db.pattern_observations,
    db.pattern_hypotheses,
    async () => {
      await db.pattern_cards.add(card);
      await db.pattern_observations.add({
        id: createId('obs'),
        patternCardId: card.id,
        summary: params.observationSummary,
        sourceEntryIds: params.sourceEntryIds,
        createdAt: now,
      });
      if (params.hypothesisStatement?.trim()) {
        await db.pattern_hypotheses.add({
          id: createId('hyp'),
          patternCardId: card.id,
          statement: params.hypothesisStatement.trim(),
          source: params.hypothesisSource ?? 'ai',
          status: params.hypothesisStatus ?? 'proposed',
          confidenceNote: params.confidenceNote,
          updatedAt: now,
        });
      }
    }
  );

  return card;
}

export async function getPatternCardsWithDetails(): Promise<PatternCardWithDetails[]> {
  const [cards, observations, hypotheses, experiments] = await Promise.all([
    db.pattern_cards.orderBy('updatedAt').reverse().toArray(),
    db.pattern_observations.toArray(),
    db.pattern_hypotheses.toArray(),
    db.behavioral_experiments.orderBy('createdAt').reverse().toArray(),
  ]);

  return cards.map((card) => ({
    ...card,
    observations: observations.filter((o) => o.patternCardId === card.id),
    hypotheses: hypotheses.filter((h) => h.patternCardId === card.id),
    experiments: experiments.filter((e) => e.patternCardId === card.id),
  }));
}

export async function updateHypothesis(
  id: string,
  updates: Partial<Pick<PatternHypothesis, 'status' | 'userEditedText' | 'statement'>>
): Promise<void> {
  await db.pattern_hypotheses.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function addHypothesisToCard(
  patternCardId: string,
  statement: string,
  source: 'ai' | 'user' = 'user',
  status: PatternHypothesis['status'] = 'confirmed'
): Promise<PatternHypothesis> {
  const hyp: PatternHypothesis = {
    id: createId('hyp'),
    patternCardId,
    statement,
    source,
    status,
    updatedAt: new Date().toISOString(),
  };
  await db.pattern_hypotheses.add(hyp);
  await db.pattern_cards.update(patternCardId, { updatedAt: hyp.updatedAt });
  return hyp;
}

export async function addObservationToCard(
  patternCardId: string,
  summary: string,
  sourceEntryIds: string[]
): Promise<PatternObservation> {
  const obs: PatternObservation = {
    id: createId('obs'),
    patternCardId,
    summary,
    sourceEntryIds,
    createdAt: new Date().toISOString(),
  };
  await db.pattern_observations.add(obs);
  await db.pattern_cards.update(patternCardId, { updatedAt: obs.createdAt });
  return obs;
}

export async function updatePatternCardNotes(
  id: string,
  updates: Partial<
    Pick<
      PatternCard,
      | 'title'
      | 'unknownsNote'
      | 'reexamineEvidence'
      | 'reexamineProtection'
      | 'reexamineAlternative'
    >
  >
): Promise<void> {
  await db.pattern_cards.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

export async function createExperiment(
  input: Omit<BehavioralExperiment, 'id' | 'createdAt' | 'status'>
): Promise<BehavioralExperiment> {
  const experiment: BehavioralExperiment = {
    ...input,
    id: createId('exp'),
    status: 'planned',
    createdAt: new Date().toISOString(),
  };
  await db.behavioral_experiments.add(experiment);
  return experiment;
}

export async function completeExperiment(
  id: string,
  updates: Required<
    Pick<BehavioralExperiment, 'expectedOutcome' | 'actualOutcome' | 'learningNote' | 'outcomeRating'>
  >
): Promise<void> {
  await db.behavioral_experiments.update(id, {
    ...updates,
    status: 'completed',
    completedAt: new Date().toISOString(),
  });
}

export async function getAllExperiments(): Promise<BehavioralExperiment[]> {
  return db.behavioral_experiments.orderBy('createdAt').reverse().toArray();
}

export async function saveProfileSnapshot(
  dimensions: SelfProfileSnapshot['dimensions']
): Promise<SelfProfileSnapshot> {
  const snapshot: SelfProfileSnapshot = {
    id: createId('profile'),
    createdAt: new Date().toISOString(),
    dimensions,
  };
  await db.self_profile_snapshots.add(snapshot);
  return snapshot;
}

export async function getLatestProfileSnapshot(): Promise<SelfProfileSnapshot | undefined> {
  const list = await db.self_profile_snapshots.orderBy('createdAt').reverse().limit(1).toArray();
  return list[0];
}

export async function saveAudioRecording(
  input: Omit<AudioRecordingLog, 'id' | 'createdAt'>
): Promise<AudioRecordingLog> {
  const record: AudioRecordingLog = {
    ...input,
    id: createId('audio'),
    createdAt: new Date().toISOString(),
  };
  await db.audio_recordings.add(record);
  return record;
}

export async function getAudioRecordings(): Promise<AudioRecordingLog[]> {
  return db.audio_recordings.orderBy('createdAt').reverse().toArray();
}

export async function addDiaryEntry(
  input: Omit<DiaryEntry, 'id' | 'createdAt'>
): Promise<DiaryEntry> {
  const entry: DiaryEntry = {
    ...input,
    id: createId('diary'),
    createdAt: new Date().toISOString(),
  };
  await db.diary_entries.add(entry);
  return entry;
}

export async function updateDiaryEntry(
  id: string,
  updates: Partial<Pick<DiaryEntry, 'followUpQuestion' | 'followUpAnswer' | 'content'>>
): Promise<void> {
  await db.diary_entries.update(id, updates);
}

export async function getDiaryEntries(): Promise<DiaryEntry[]> {
  return db.diary_entries.orderBy('createdAt').reverse().toArray();
}

export async function deleteDiaryEntry(id: string): Promise<void> {
  await db.diary_entries.delete(id);
}

export async function saveCircleCheckin(
  input: Omit<CircleCheckin, 'id' | 'createdAt'>
): Promise<CircleCheckin> {
  const record: CircleCheckin = {
    ...input,
    id: createId('ccheck'),
    createdAt: new Date().toISOString(),
  };
  await db.circle_checkins.add(record);
  return record;
}

export async function getCircleCheckins(): Promise<CircleCheckin[]> {
  return db.circle_checkins.orderBy('createdAt').reverse().toArray();
}

export async function addCircleLog(
  input: Omit<CircleObservationLog, 'id' | 'createdAt'>
): Promise<CircleObservationLog> {
  const record: CircleObservationLog = {
    ...input,
    id: createId('clog'),
    createdAt: new Date().toISOString(),
  };
  await db.circle_logs.add(record);
  return record;
}

export async function getCircleLogs(): Promise<CircleObservationLog[]> {
  return db.circle_logs.orderBy('createdAt').reverse().toArray();
}

export async function exportAllDataAsJson(): Promise<string> {
  const [entries, cards, observations, hypotheses, experiments, profiles, consent, audioLogs, diary] =
    await Promise.all([
      db.reflection_entries.toArray(),
      db.pattern_cards.toArray(),
      db.pattern_observations.toArray(),
      db.pattern_hypotheses.toArray(),
      db.behavioral_experiments.toArray(),
      db.self_profile_snapshots.toArray(),
      db.consent_records.toArray(),
      db.audio_recordings.toArray(),
      db.diary_entries.toArray(),
    ]);

  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Inward',
      schemaVersion: 3,
      consent,
      reflection_entries: entries,
      diary_entries: diary,
      pattern_cards: cards,
      pattern_observations: observations,
      pattern_hypotheses: hypotheses,
      behavioral_experiments: experiments,
      self_profile_snapshots: profiles,
      audio_recordings_metadata: audioLogs.map((a) => ({
        id: a.id,
        createdAt: a.createdAt,
        transcript: a.transcript,
        layer: a.layer,
        detectedEmotions: a.detectedEmotions,
        vocalCues: a.vocalCues,
        audioSizeBytes: a.audioBlob.size,
      })),
    },
    null,
    2
  );
}

export async function exportAllDataAsMarkdown(): Promise<string> {
  const [entries, cards, experiments] = await Promise.all([
    getReflectionEntries(),
    getPatternCardsWithDetails(),
    getAllExperiments(),
  ]);

  const lines: string[] = [
    '# Inward — Personal Reflection Export',
    `_Exported on ${new Date().toLocaleString()}_`,
    '',
    '## Pattern Cards',
    '',
  ];

  if (cards.length === 0) {
    lines.push('_No pattern cards recorded yet._', '');
  } else {
    for (const card of cards) {
      lines.push(`### ${card.title} (${card.contextArea})`);
      lines.push('**Observed:**');
      card.observations.forEach((o) => lines.push(`- ${o.summary}`));
      lines.push('**Hypotheses & Confirmed Beliefs:**');
      card.hypotheses.forEach((h) =>
        lines.push(`- [${h.status}] ${h.userEditedText || h.statement}`)
      );
      if (card.unknownsNote) {
        lines.push(`**Unknown:** ${card.unknownsNote}`);
      }
      lines.push('');
    }
  }

  lines.push('## Behavioral Experiments', '');
  if (experiments.length === 0) {
    lines.push('_No behavioral experiments recorded yet._', '');
  } else {
    for (const exp of experiments) {
      lines.push(`- **Old response:** ${exp.oldResponse}`);
      lines.push(`  - **Experiment:** ${exp.newExperiment}`);
      lines.push(`  - **Status:** ${exp.status}${exp.outcomeRating ? ` (${exp.outcomeRating})` : ''}`);
      if (exp.learningNote) lines.push(`  - **Learning:** ${exp.learningNote}`);
    }
    lines.push('');
  }

  lines.push('## Reflection Entries', '');
  for (const entry of entries) {
    lines.push(`### ${new Date(entry.createdAt).toLocaleString()} · ${entry.contextArea}`);
    lines.push(`- **What happened:** ${entry.presentExperience}`);
    lines.push(`- **Immediate interpretation:** ${entry.immediateInterpretation}`);
    lines.push(`- **Emotions (${entry.intensity}/5):** ${entry.emotions.join(', ')}`);
    lines.push(`- **Protective response:** ${entry.protectiveResponse}`);
    if (entry.possibleOrigins) lines.push(`- **Possible origins:** ${entry.possibleOrigins}`);
    if (entry.shortTermReliefAndCost)
      lines.push(`- **Relief & cost:** ${entry.shortTermReliefAndCost}`);
    lines.push('');
  }

  return lines.join('\n');
}

export async function deleteAllLocalData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.reflection_entries,
      db.pattern_cards,
      db.pattern_observations,
      db.pattern_hypotheses,
      db.behavioral_experiments,
      db.self_profile_snapshots,
      db.consent_records,
      db.audio_recordings,
      db.diary_entries,
      db.circle_checkins,
      db.circle_logs,
    ],
    async () => {
      await Promise.all([
        db.reflection_entries.clear(),
        db.pattern_cards.clear(),
        db.pattern_observations.clear(),
        db.pattern_hypotheses.clear(),
        db.behavioral_experiments.clear(),
        db.self_profile_snapshots.clear(),
        db.consent_records.clear(),
        db.audio_recordings.clear(),
        db.diary_entries.clear(),
        db.circle_checkins.clear(),
        db.circle_logs.clear(),
      ]);
    }
  );
}
