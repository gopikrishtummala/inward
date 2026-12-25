import { NextResponse } from 'next/server';
import type { AIReflectionRequest, AIReflectionResponse } from '@/types/inward';
import { buildLocalReflection } from '@/lib/localReflector';
import { detectCrisisSignals } from '@/lib/safety';
import { loadInwardCoachSkill } from '@/lib/skillLoader';

const SKILL_CONTEXT = loadInwardCoachSkill();

const OUTPUT_CONTRACT = `
JSON OUTPUT CONTRACT (strict — return valid JSON with no markdown fences):
{
  "observedSummary": "string (purely what the user described; cite counts/facts in connect mode)",
  "extractedEmotions": ["string"],
  "extractedTrigger": "string",
  "extractedProtectiveResponse": "string",
  "possibleInterpretation": { "statement": "string (framed tentatively: 'One possibility is...')", "confidenceNote": "string" } | null,
  "socraticQuestions": ["string (1 to 2 grounded questions using the most fitting inquiry lens)"],
  "unknowns": ["string (explicitly what cannot be concluded)"],
  "suggestedPatternTitle": "string",
  "safetyFlag": { "triggered": boolean, "message": "string" }
}
In "reflect" mode, set "possibleInterpretation" to null.`;

const SYSTEM_PROMPT = SKILL_CONTEXT
  ? `${SKILL_CONTEXT}\n\n---\n${OUTPUT_CONTRACT}`
  : `You are the Socratic reflection mirror inside Inward.\n${OUTPUT_CONTRACT}`;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AIReflectionRequest;

    if (!body?.entry?.presentExperience?.trim()) {
      return NextResponse.json(
        { error: 'Missing reflection entry content.' },
        { status: 400 }
      );
    }

    const combinedText = [
      body.entry.presentExperience,
      body.entry.immediateInterpretation,
      body.entry.protectiveResponse,
      body.entry.possibleOrigins ?? '',
    ].join(' ');

    if (detectCrisisSignals(combinedText)) {
      return NextResponse.json(buildLocalReflection(body));
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(buildLocalReflection(body));
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const userPayload = {
      mode: body.mode,
      entry: body.entry,
      recentSummaries: (body.recentSummaries ?? []).slice(0, 6),
    };

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [
            {
              role: 'user',
              parts: [{ text: JSON.stringify(userPayload) }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json(buildLocalReflection(body));
    }

    const data = await geminiRes.json();
    const rawText: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      return NextResponse.json(buildLocalReflection(body));
    }

    const parsed = JSON.parse(rawText);
    const response: AIReflectionResponse = {
      mode: body.mode,
      provider: 'gemini',
      observedSummary: parsed.observedSummary || buildLocalReflection(body).observedSummary,
      extractedEmotions: Array.isArray(parsed.extractedEmotions)
        ? parsed.extractedEmotions
        : body.entry.emotions,
      extractedTrigger: parsed.extractedTrigger || body.entry.presentExperience.slice(0, 100),
      extractedProtectiveResponse:
        parsed.extractedProtectiveResponse || body.entry.protectiveResponse.slice(0, 100),
      possibleInterpretation:
        body.mode === 'reflect' ? undefined : parsed.possibleInterpretation || undefined,
      socraticQuestions: Array.isArray(parsed.socraticQuestions)
        ? parsed.socraticQuestions.slice(0, 2)
        : [],
      unknowns: Array.isArray(parsed.unknowns) ? parsed.unknowns : [],
      suggestedPatternTitle: parsed.suggestedPatternTitle || undefined,
      safetyFlag: parsed.safetyFlag?.triggered ? parsed.safetyFlag : undefined,
    };

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: 'Unable to process reflection request.' },
      { status: 500 }
    );
  }
}
