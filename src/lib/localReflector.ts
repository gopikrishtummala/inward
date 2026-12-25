import type { AIReflectionRequest, AIReflectionResponse } from '@/types/inward';
import { detectCrisisSignals } from './safety';

function truncate(text: string, max = 140): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function buildLocalReflection(req: AIReflectionRequest): AIReflectionResponse {
  const combinedText = [
    req.entry.presentExperience,
    req.entry.immediateInterpretation,
    req.entry.protectiveResponse,
    req.entry.possibleOrigins ?? '',
  ].join(' ');

  if (detectCrisisSignals(combinedText)) {
    return {
      mode: 'reflect',
      provider: 'local',
      observedSummary:
        'It sounds like you are carrying something very heavy right now. Inward is a self-reflection tool and cannot provide crisis support.',
      extractedEmotions: req.entry.emotions,
      extractedTrigger: truncate(req.entry.presentExperience, 80),
      extractedProtectiveResponse: truncate(req.entry.protectiveResponse, 80),
      socraticQuestions: [],
      unknowns: [],
      safetyFlag: {
        triggered: true,
        message:
          'You do not have to navigate severe distress alone. Please consider reaching out to a trusted person or one of the confidential crisis resources below.',
      },
    };
  }

  const emotions = req.entry.emotions.length > 0 ? req.entry.emotions : ['Unsettled'];
  const emotionList = emotions.join(', ').toLowerCase();
  const trigger = truncate(req.entry.presentExperience, 110);
  const response = truncate(req.entry.protectiveResponse, 110);
  const interpretation = truncate(req.entry.immediateInterpretation, 110);

  const observedSummary = `In ${req.entry.contextArea}, when "${trigger}" happened, you noticed feeling ${emotionList} and responded by "${response}".`;

  const similarEntries = (req.recentSummaries ?? []).filter(
    (s) =>
      s.contextArea === req.entry.contextArea ||
      s.emotions.some((e) => emotions.includes(e))
  );

  if (req.mode === 'reflect') {
    return {
      mode: 'reflect',
      provider: 'local',
      observedSummary,
      extractedEmotions: emotions,
      extractedTrigger: trigger,
      extractedProtectiveResponse: response,
      socraticQuestions: [
        'Reading that back plainly, does this capture what actually happened, or is any part missing?',
      ],
      unknowns: [
        'Reflect mode stays strictly with what you described and makes no assumptions about underlying causes.',
      ],
    };
  }

  if (req.mode === 'connect') {
    const count = similarEntries.length + 1;
    return {
      mode: 'connect',
      provider: 'local',
      observedSummary:
        count > 1
          ? `${observedSummary} You have logged ${count} entries involving ${req.entry.contextArea} or similar emotions (${emotionList}).`
          : observedSummary,
      extractedEmotions: emotions,
      extractedTrigger: trigger,
      extractedProtectiveResponse: response,
      possibleInterpretation: {
        statement: interpretation
          ? `One possibility is that moments like this quickly activate the thought "${interpretation}", prompting "${response}" as a way to protect yourself.`
          : `One possibility is that "${response}" serves as a quick protective habit when ${emotionList} arises.`,
        confidenceNote:
          'Hypothesis only — based on your wording here. Edit or reject it if something else feels more accurate.',
      },
      socraticQuestions: [
        'Does this feel like a recurring pattern across situations, or specific to this context and stress level?',
        'What short-term relief did this response give you, and what did it cost?',
      ],
      unknowns: [
        'Whether this reaction reflects an older learned habit, a current environment, or temporary exhaustion is not yet clear.',
      ],
      suggestedPatternTitle: `${emotions[0]} → ${truncate(req.entry.protectiveResponse, 38)}`,
    };
  }

  // Default: 'explore'
  return {
    mode: 'explore',
    provider: 'local',
    observedSummary,
    extractedEmotions: emotions,
    extractedTrigger: trigger,
    extractedProtectiveResponse: response,
    possibleInterpretation: {
      statement: interpretation
        ? `One possibility is that the immediate story "${interpretation}" made the moment feel heavier than the bare facts alone.`
        : `One possibility is that this moment touched a sensitivity around feeling ${emotionList}.`,
      confidenceNote: 'Tentative hypothesis — you remain the authority on what fits.',
    },
    socraticQuestions: [
      'Does that interpretation fit what was happening, or was something else going on?',
      'Have you noticed a similar reaction in other situations, or does it feel specific to this moment?',
    ],
    unknowns: [
      'Why this moment carried this much weight is still open to exploration — it could be current context, fatigue, or an earlier expectation.',
    ],
    suggestedPatternTitle: `${emotions[0]} in ${req.entry.contextArea}`,
  };
}
