import { detectCrisisSignals } from './safety';
import type { ContextArea } from '@/types/inward';

export interface ChatTurn {
  role: 'coach' | 'user';
  text: string;
  timestamp: string;
  layer?: OnionLayer;
}

export type OnionLayer =
  | 'moment'
  | 'feeling'
  | 'story'
  | 'protection'
  | 'echoes'
  | 'choice';

export interface ConverseResponse {
  reply: string;
  layer: OnionLayer;
  provider: 'ollama' | 'gemini' | 'local';
  modelName?: string;
  detectedEmotions: string[];
  safetyFlag?: {
    triggered: boolean;
    message?: string;
  };
  distillation?: {
    title: string;
    contextArea: ContextArea;
    presentExperience: string;
    immediateInterpretation: string;
    emotions: string[];
    protectiveResponse: string;
    possibleOrigins?: string;
    possibleHypothesis: string;
    suggestedExperiment?: string;
  };
}

const EMOTION_KEYWORDS: Array<{ emotion: string; regex: RegExp }> = [
  { emotion: 'Anxious', regex: /\b(anxious|anxiety|worried|nervous|panic|uneasy|tense)\b/i },
  { emotion: 'Angry', regex: /\b(angry|anger|mad|furious|pissed|rage)\b/i },
  { emotion: 'Irritated', regex: /\b(irritated|annoyed|frustrated|impatient)\b/i },
  { emotion: 'Defensive', regex: /\b(defensive|attacked|criticized|blamed|judged)\b/i },
  { emotion: 'Dismissed', regex: /\b(dismissed|ignored|overlooked|unheard|invisible)\b/i },
  { emotion: 'Unappreciated', regex: /\b(unappreciated|taken for granted|unvalued)\b/i },
  { emotion: 'Inadequate', regex: /\b(inadequate|not good enough|failing|failure|incompetent|stupid)\b/i },
  { emotion: 'Ashamed', regex: /\b(ashamed|shame|embarrassed|humiliated|terrible person)\b/i },
  { emotion: 'Guilty', regex: /\b(guilty|guilt|regret|my fault|should have)\b/i },
  { emotion: 'Sad', regex: /\b(sad|hurt|heartbroken|heavy|down|cry|crying)\b/i },
  { emotion: 'Lonely', regex: /\b(lonely|alone|isolated|disconnected|unwanted)\b/i },
  { emotion: 'Overwhelmed', regex: /\b(overwhelmed|too much|drowning|exhausted|burned out)\b/i },
  { emotion: 'Restless', regex: /\b(restless|bored|scrolling|distracted|antsy)\b/i },
  { emotion: 'Numb', regex: /\b(numb|shut down|blank|empty|checked out)\b/i },
];

export function extractEmotionsFromText(text: string): string[] {
  const found = EMOTION_KEYWORDS.filter((k) => k.regex.test(text)).map((k) => k.emotion);
  return Array.from(new Set(found));
}

export function inferContextArea(allUserText: string): ContextArea {
  if (/\b(boss|colleague|meeting|work|office|manager|project|team|client|job)\b/i.test(allUserText)) {
    return 'work';
  }
  if (/\b(mom|dad|mother|father|parent|brother|sister|family)\b/i.test(allUserText)) {
    return 'family';
  }
  if (/\b(partner|wife|husband|girlfriend|boyfriend|friend|text|message|reply|love)\b/i.test(allUserText)) {
    return 'relationships';
  }
  if (/\b(scroll|phone|coffee|eat|shop|youtube|netflix|habit|procrastinat)\b/i.test(allUserText)) {
    return 'habits';
  }
  if (/\b(alone|solitude|quiet|silence|by myself)\b/i.test(allUserText)) {
    return 'solitude';
  }
  return 'other';
}

function snippet(text: string, max = 95): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function buildDistillationFromTurns(turns: ChatTurn[]): ConverseResponse['distillation'] {
  const userTurns = turns.filter((t) => t.role === 'user').map((t) => t.text.trim());
  const allText = userTurns.join(' ');
  const emotions = extractEmotionsFromText(allText);
  const contextArea = inferContextArea(allText);

  const presentExperience = userTurns[0] || 'A moment that stood out emotionally.';
  const immediateInterpretation =
    userTurns[2] || userTurns[1] || 'Still clarifying the immediate thought.';
  const protectiveResponse =
    userTurns[3] || userTurns[1] || 'Automatic protective reaction (still observing).';
  const possibleOrigins = userTurns[4] || undefined;
  const suggestedExperiment = userTurns[5] || undefined;

  const primaryEmotion = emotions[0] || 'Tension';
  const title = `${primaryEmotion} in ${contextArea}`;

  const possibleHypothesis =
    userTurns.length >= 3
      ? `One possibility is that when situations like "${snippet(presentExperience, 70)}" arise, the story "${snippet(immediateInterpretation, 70)}" triggers "${snippet(protectiveResponse, 60)}" as a way to protect yourself.`
      : `One possibility is that this moment touched a recurring sensitivity around feeling ${primaryEmotion.toLowerCase()}.`;

  return {
    title,
    contextArea,
    presentExperience,
    immediateInterpretation,
    emotions: emotions.length > 0 ? emotions : ['Unsettled'],
    protectiveResponse,
    possibleOrigins,
    possibleHypothesis,
    suggestedExperiment,
  };
}

export function buildLocalConverseReply(turns: ChatTurn[]): ConverseResponse {
  const userTurns = turns.filter((t) => t.role === 'user');
  const latest = userTurns[userTurns.length - 1]?.text || '';
  const allUserText = userTurns.map((t) => t.text).join(' ');

  if (detectCrisisSignals(latest)) {
    return {
      reply:
        'It sounds like you are carrying something very heavy right now. Inward is a self-reflection tool and cannot provide crisis care — please consider reaching out to someone who can support you directly.',
      layer: 'moment',
      provider: 'local',
      detectedEmotions: extractEmotionsFromText(allUserText),
      safetyFlag: {
        triggered: true,
        message:
          'You do not have to navigate severe distress alone. Please reach out to a trusted person or one of the confidential crisis resources below.',
      },
    };
  }

  const emotions = extractEmotionsFromText(allUserText);
  const latestEmotions = extractEmotionsFromText(latest);
  const turnIndex = userTurns.length;
  const hasGuiltOrShame = /\b(guilt|guilty|shame|ashamed|terrible|my fault|hate myself|stupid|wrong with me)\b/i.test(
    latest
  );
  const hasAbsolute = /\b(always|never|everyone|nobody|every time)\b/i.test(latest);

  const distillation = turnIndex >= 2 ? buildDistillationFromTurns(turns) : undefined;

  if (turnIndex === 1) {
    const emotionAck =
      latestEmotions.length > 0
        ? `It sounds like some ${latestEmotions.join(' and ').toLowerCase()} showed up right away.`
        : 'Thank you for putting that into words.';
    return {
      reply: `${emotionAck} Before we jump to any conclusions, stay with that moment for a second: what did you actually feel emotionally, and did you notice anything in your body (like tightness, heaviness, or restlessness)?`,
      layer: 'feeling',
      provider: 'local',
      detectedEmotions: emotions,
    };
  }

  if (turnIndex === 2) {
    const cue = hasGuiltOrShame
      ? 'Notice whether that sounds more like "I did something wrong" (guilt) or "something is wrong with me" (shame).'
      : 'Let’s look at the thought right underneath that feeling.';
    return {
      reply: `${cue} In that exact moment, what was the immediate story or sentence your mind told you about yourself or the other person?`,
      layer: 'story',
      provider: 'local',
      detectedEmotions: emotions,
      distillation,
    };
  }

  if (turnIndex === 3) {
    const absoluteNote = hasAbsolute
      ? 'Notice the absolute language there — when our mind says "always" or "never", it usually feels very urgent. '
      : '';
    return {
      reply: `${absoluteNote}And right after that thought hit, what did you actually do — or feel pulled to do (pull back, defend yourself, stay quiet, scroll, over-explain)? If that reaction had a job, what was it trying to protect you from?`,
      layer: 'protection',
      provider: 'local',
      detectedEmotions: emotions,
      distillation,
    };
  }

  if (turnIndex === 4) {
    return {
      reply:
        'That makes sense as a protective move. Looking at how strongly this hit: does it feel specific to this exact situation and your current energy, or does it feel like a familiar echo of an older rule or earlier experience?',
      layer: 'echoes',
      provider: 'local',
      detectedEmotions: emotions,
      distillation,
    };
  }

  if (turnIndex === 5) {
    return {
      reply:
        'You have a much clearer view of the loop now — the trigger, the feeling, the instant story, and the protective habit. If a similar moment shows up this week, what is one tiny, realistic experiment you would be curious to try instead of running the old autopilot?',
      layer: 'choice',
      provider: 'local',
      detectedEmotions: emotions,
      distillation,
    };
  }

  // Turn 6+ — keep gently peeling or invite distillation
  return {
    reply:
      'Stay curious about that without turning it into a rule you have to get perfect. Would you like to explore another layer of this moment, or distill what we uncovered into a Pattern Card and small experiment?',
    layer: 'choice',
    provider: 'local',
    detectedEmotions: emotions,
    distillation,
  };
}
