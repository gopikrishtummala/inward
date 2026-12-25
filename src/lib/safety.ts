const CRISIS_PATTERNS = [
  /\b(kill myself|end my life|want to die|suicide|suicidal)\b/i,
  /\b(hurt myself|self[- ]harm|cut myself|overdose)\b/i,
  /\b(no reason to live|better off dead|can't go on living)\b/i,
];

export interface CrisisResource {
  region: string;
  name: string;
  contact: string;
  detail: string;
}

export const CRISIS_RESOURCES: CrisisResource[] = [
  {
    region: 'United States & Canada',
    name: '988 Suicide & Crisis Lifeline',
    contact: 'Call or text 988',
    detail: 'Free, confidential, 24/7 support.',
  },
  {
    region: 'India',
    name: 'Tele-MANAS / Vandrevala Foundation',
    contact: '14416 (Tele-MANAS) or +91 9999 666 555',
    detail: '24/7 mental health support across India.',
  },
  {
    region: 'United Kingdom',
    name: 'Samaritans',
    contact: 'Call 116 123',
    detail: 'Free, confidential, 24/7 support.',
  },
  {
    region: 'International',
    name: 'Find A Helpline',
    contact: 'https://findahelpline.com',
    detail: 'Verified free crisis support by country.',
  },
];

export function detectCrisisSignals(text: string): boolean {
  if (!text) return false;
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}
