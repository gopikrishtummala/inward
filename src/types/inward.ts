export type ContextArea =
  | 'relationships'
  | 'work'
  | 'family'
  | 'habits'
  | 'solitude'
  | 'other';

export type AIMode = 'reflect' | 'explore' | 'connect';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type ExperimentOutcomeRating =
  | 'helpful'
  | 'not_helpful'
  | 'mixed'
  | 'too_difficult';

export type SelfDimensionKey =
  | 'self_awareness'
  | 'self_acceptance'
  | 'emotional_autonomy'
  | 'inner_coherence'
  | 'historical_integration'
  | 'self_directed_growth';

// 1. Original user reflection (immutable by AI)
export interface ReflectionEntry {
  id: string;
  createdAt: string;
  contextArea: ContextArea;
  presentExperience: string;
  immediateInterpretation: string;
  emotions: string[];
  intensity: 1 | 2 | 3 | 4 | 5;
  bodyNote?: string;
  protectiveResponse: string;
  preferredResponse?: string;
  possibleOrigins?: string;
  shortTermReliefAndCost?: string;
  aiProcessingAllowed: boolean;
  isOnboarding?: boolean;
}

// 2. Pattern Card container
export interface PatternCard {
  id: string;
  title: string;
  contextArea: ContextArea;
  createdAt: string;
  updatedAt: string;
  unknownsNote?: string;
  reexamineEvidence?: string;
  reexamineProtection?: string;
  reexamineAlternative?: string;
}

// 3. Grounded observations linked to entries
export interface PatternObservation {
  id: string;
  patternCardId: string;
  summary: string;
  sourceEntryIds: string[];
  createdAt: string;
}

// 4. Hypotheses & user-confirmed beliefs (never stored as objective truth)
export interface PatternHypothesis {
  id: string;
  patternCardId: string;
  statement: string;
  source: 'ai' | 'user';
  status: 'proposed' | 'confirmed' | 'edited' | 'rejected';
  userEditedText?: string;
  confidenceNote?: string;
  updatedAt: string;
}

// 5. Behavioral experiments
export interface BehavioralExperiment {
  id: string;
  patternCardId?: string;
  patternTitle?: string;
  oldResponse: string;
  newExperiment: string;
  expectedOutcome?: string;
  actualOutcome?: string;
  learningNote?: string;
  outcomeRating?: ExperimentOutcomeRating;
  status: 'planned' | 'completed';
  createdAt: string;
  completedAt?: string;
}

// 6. Self-Relationship Profile (6 independent dimensions, NO aggregate score)
export interface DimensionReflection {
  rating: 1 | 2 | 3 | 4 | 5;
  confidence: ConfidenceLevel;
  exampleEntryId?: string;
  note?: string;
}

export interface SelfProfileSnapshot {
  id: string;
  createdAt: string;
  dimensions: Record<SelfDimensionKey, DimensionReflection>;
}

// 7. Explicit consent log
export interface ConsentRecord {
  id: string;
  aiReflectionOptIn: boolean;
  consentTimestamp: string;
  policyVersion: string;
  onboardingCompleted?: boolean;
  curiosityReason?: string;
  primaryArea?: ContextArea;
}

// 8. Local raw audio + vocal emotional cue log
export interface VocalCues {
  duration_seconds: number;
  active_speech_ratio: number;
  words_per_minute?: number | null;
  pace_label: string;
  long_pause_count: number;
  longest_pause_seconds: number;
  energy_level: string;
  energy_variability: string;
  pitch_hz_median?: number | null;
  pitch_variability: string;
  linguistic_cues: string[];
  summary_chips: string[];
  gentle_observation: string;
  disclaimer: string;
}

export interface AudioRecordingLog {
  id: string;
  createdAt: string;
  transcript: string;
  layer?: string;
  audioBlob: Blob;
  vocalCues?: VocalCues;
  detectedEmotions: string[];
}

export type DiaryPromptTheme =
  | 'feelings'
  | 'triggers'
  | 'conditioning'
  | 'guilt_shame'
  | 'solitude'
  | 'values';

export interface DiaryEntry {
  id: string;
  createdAt: string;
  entryDate?: string;
  whatIDid?: string;
  whatILearned?: string;
  howIFeltNote?: string;
  feelings: string[];
  intensity: 1 | 2 | 3 | 4 | 5;
  bodyCue?: string;
  // Optional legacy / deeper reflection fields
  promptTheme?: DiaryPromptTheme;
  promptText?: string;
  content?: string;
  followUpQuestion?: string;
  followUpAnswer?: string;
}

export interface CircleCheckin {
  id: string;
  createdAt: string;
  circleKey: 'work' | 'partner_kids' | 'parents_siblings' | 'food_weight' | 'solitude';
  answers: Record<string, number>;
  dominantTheme: string;
  reflection: string;
}

export interface CircleObservationLog {
  id: string;
  createdAt: string;
  circleKey: 'work' | 'partner_kids' | 'parents_siblings' | 'food_weight' | 'solitude';
  trigger: string;
  thought: string;
  emotion: string;
  reaction: string;
  outcomeType: 'solved' | 'temporary_relief' | 'mixed';
  outcomeNote?: string;
}

export const DIARY_PROMPT_THEMES: Array<{
  key: DiaryPromptTheme;
  label: string;
  subtitle: string;
  prompts: string[];
}> = [
  {
    key: 'feelings',
    label: 'Feelings & Body',
    subtitle: 'Notice what is actually arising before rushing to fix or label it.',
    prompts: [
      'What emotion has been sitting quietly in the background today that I have been trying not to look at?',
      'If I stop calling it "stress" or "bad," what are the 2–3 more exact feelings underneath right now?',
      'Where in my body am I holding tension today, and what happens when I stay with that sensation for 30 seconds without escaping it?',
      'What feeling showed up today that I immediately tried to numb, distract from, or explain away?',
    ],
  },
  {
    key: 'triggers',
    label: 'Triggers & Protection',
    subtitle: 'Meet defensive, avoidant, or people-pleasing reactions with curiosity.',
    prompts: [
      'What small moment today triggered a bigger reaction than the facts alone seemed to warrant?',
      'When I pulled back, defended myself, or stayed quiet recently — what was that habit trying to protect me from?',
      'What did I avoid saying or doing today out of fear of disapproval, conflict, or looking incompetent?',
      'What story did my mind invent today that I treated as an absolute fact rather than just a thought?',
    ],
  },
  {
    key: 'conditioning',
    label: 'Possible Origins',
    subtitle: 'Explore learned rules and echoes gently, without forcing blame.',
    prompts: [
      'What unwritten rule about love, respect, or success am I still living by that I never consciously chose?',
      'When I feel unappreciated or overlooked, does it feel purely about today — or does it echo an older expectation?',
      'How were mistakes, disagreement, or sadness handled in the environments I grew up in, and do I see any trace of that in how I treat myself now?',
      'Finish this sentence honestly without overthinking: "To feel safe and accepted, I feel like I must always..."',
    ],
  },
  {
    key: 'guilt_shame',
    label: 'Guilt vs. Shame',
    subtitle: 'Separate "I did something wrong" from "Something is wrong with me."',
    prompts: [
      'Am I carrying something right now as shame ("I am flawed") that would be healthier as constructive guilt ("I made a mistake I can repair")?',
      'What mistake am I still punishing myself for — and has the self-punishment actually repaired anything?',
      'If a close friend made the exact mistake I am judging myself for, what would I honestly say to them?',
      'What is one concrete, grounded repair or boundary adjustment I can make instead of replaying regret?',
    ],
  },
  {
    key: 'solitude',
    label: 'Solitude & Autonomy',
    subtitle: 'Notice your relationship with stillness, boredom, and external validation.',
    prompts: [
      'If I removed my job title, achievements, phone, and constant stimulation for a full day, what would feel uncomfortable about sitting with myself?',
      'What pleasure or habit (scrolling, coffee, shopping, checking messages) did I reach for today — was it conscious enjoyment or an escape from discomfort?',
      'Where did I look for external validation today, and what was I hoping that approval would quiet inside me?',
      'When boredom or uncertainty appeared today, how long could I sit with it before reaching for relief?',
    ],
  },
  {
    key: 'values',
    label: 'Values & Coherence',
    subtitle: 'Check alignment between what you believe and how you actually act.',
    prompts: [
      'Where did my actions and my genuine values drift apart this week, and what pressure pulled them apart?',
      'What is one honest boundary I need to set — not out of anger, just out of clarity?',
      'Looking at a pattern I keep repeating: what would it feel like to observe it as "a habit arising" rather than "who I am"?',
      'What is one small, low-stakes experiment I could try tomorrow to give myself a little more choice in a familiar trigger?',
    ],
  },
];

export interface AIReflectionRequest {
  mode: AIMode;
  entry: {
    contextArea: ContextArea;
    presentExperience: string;
    immediateInterpretation: string;
    emotions: string[];
    protectiveResponse: string;
    preferredResponse?: string;
    possibleOrigins?: string;
  };
  recentSummaries?: Array<{
    id: string;
    contextArea: ContextArea;
    emotions: string[];
    protectiveResponse: string;
    presentExperience: string;
  }>;
}

export interface AIReflectionResponse {
  mode: AIMode;
  provider: 'gemini' | 'local';
  observedSummary: string;
  extractedEmotions: string[];
  extractedTrigger: string;
  extractedProtectiveResponse: string;
  possibleInterpretation?: {
    statement: string;
    confidenceNote: string;
  };
  socraticQuestions: string[];
  unknowns: string[];
  suggestedPatternTitle?: string;
  safetyFlag?: {
    triggered: boolean;
    message?: string;
  };
}

export interface PatternCardWithDetails extends PatternCard {
  observations: PatternObservation[];
  hypotheses: PatternHypothesis[];
  experiments: BehavioralExperiment[];
}

export const CONTEXT_AREAS: Array<{ value: ContextArea; label: string; hint: string }> = [
  { value: 'relationships', label: 'Relationships', hint: 'Partners, friends, closeness, conflict' },
  { value: 'work', label: 'Work', hint: 'Feedback, performance, boundaries, pressure' },
  { value: 'family', label: 'Family', hint: 'Parents, expectations, roles, old dynamics' },
  { value: 'habits', label: 'Habits & Urges', hint: 'Scrolling, avoidance, comfort-seeking' },
  { value: 'solitude', label: 'Solitude', hint: 'Being alone, restlessness, stillness' },
  { value: 'other', label: 'Other', hint: 'Any everyday moment worth examining' },
];

export const EMOTION_OPTIONS: Array<{ group: string; items: string[] }> = [
  { group: 'Tension & Fear', items: ['Anxious', 'Overwhelmed', 'Uncertain', 'Restless', 'Guarded'] },
  { group: 'Friction & Heat', items: ['Defensive', 'Irritated', 'Angry', 'Resentful', 'Dismissed'] },
  { group: 'Weight & Distance', items: ['Sad', 'Lonely', 'Unappreciated', 'Inadequate', 'Ashamed'] },
  { group: 'Depletion & Pull', items: ['Numb', 'Bored', 'Drained', 'Guilty', 'Conflicted'] },
];

export const SELF_DIMENSIONS: Array<{
  key: SelfDimensionKey;
  title: string;
  description: string;
  anchors: Record<1 | 2 | 3 | 4 | 5, string>;
}> = [
  {
    key: 'self_awareness',
    title: 'Self-Awareness',
    description: 'Recognizing your thoughts, emotions, and recurring reactions as they happen.',
    anchors: {
      1: 'Mostly notice reactions long after they pass',
      2: 'Starting to spot a few recurring triggers',
      3: 'Notice patterns regularly, though often after reacting',
      4: 'Frequently recognize emotional triggers in the moment',
      5: 'Consistently observe reactions with clarity and honesty',
    },
  },
  {
    key: 'self_acceptance',
    title: 'Self-Acceptance',
    description: 'Acknowledging flaws, insecurities, and mistakes without turning them into self-punishment.',
    anchors: {
      1: 'Mistakes quickly turn into harsh self-criticism or shame',
      2: 'Often judge myself for having recurring reactions',
      3: 'Can be kind to myself sometimes, harsh under stress',
      4: 'Usually separate mistakes from my overall worth',
      5: 'Meet imperfections with honesty, responsibility, and steadiness',
    },
  },
  {
    key: 'emotional_autonomy',
    title: 'Emotional Autonomy',
    description:
      'Experiencing difficult emotions and uncertainty without being entirely governed by the urge to escape, suppress, or react.',
    anchors: {
      1: 'Discomfort almost always leads to immediate escape or reaction',
      2: 'Can pause occasionally, but strong urges usually take over',
      3: 'Comfortable with some discomfort, struggle with uncertainty',
      4: 'Can sit with difficult feelings and choose how to respond',
      5: 'Experience intense feelings freely without surrendering my choices',
    },
  },
  {
    key: 'inner_coherence',
    title: 'Inner Coherence',
    description: 'Alignment between what you genuinely value and how you actually respond and decide.',
    anchors: {
      1: 'Decisions are mostly driven by external approval or impulse',
      2: 'Often know what matters to me, but act differently under pressure',
      3: 'Values and actions align in calm periods, diverge under stress',
      4: 'Most everyday choices reflect my actual values',
      5: 'Strong day-to-day alignment between values, words, and actions',
    },
  },
  {
    key: 'historical_integration',
    title: 'Historical Integration',
    description: 'Understanding how past experiences and present contexts shape your interpretations without feeling trapped by them.',
    anchors: {
      1: 'Rarely explored where recurring reactions may have developed',
      2: 'Sense some connections to past experiences, still unclear',
      3: 'Recognize several learned interpretations, still working through them',
      4: 'Understand key origins without blaming everything on the past',
      5: 'See past conditioning clearly while staying grounded in the present',
    },
  },
  {
    key: 'self_directed_growth',
    title: 'Self-Directed Growth',
    description: 'Moving from insight to small, deliberate experiments without needing external pressure.',
    anchors: {
      1: 'Recognize few habits I am actively experimenting with',
      2: 'Understand some patterns but rarely try different responses',
      3: 'Experiment occasionally when reminded or frustrated',
      4: 'Regularly test small alternative responses and learn from them',
      5: 'Actively treat recurring patterns as opportunities for conscious practice',
    },
  },
];
