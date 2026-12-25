import { NextResponse } from 'next/server';
import { loadInwardCoachSkill } from '@/lib/skillLoader';
import {
  buildDistillationFromTurns,
  buildLocalConverseReply,
  extractEmotionsFromText,
  type ChatTurn,
  type ConverseResponse,
  type OnionLayer,
} from '@/lib/localConverse';
import { detectCrisisSignals } from '@/lib/safety';

const OLLAMA_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000';

const CONVERSE_CONTRACT = `
CONVERSATIONAL 1:1 MODE ("Peeling the Onion"):
You are speaking 1-on-1 with a person (they may be speaking aloud and listening to your reply).
- Keep every reply brief, warm, grounded, and natural to hear aloud: **2 to 3 short sentences max**.
- First briefly mirror one concrete thing they just said (without diagnosing or preaching).
- Then ask **exactly ONE** gentle, deep Socratic question that peels the onion one layer deeper:
  1. "moment" -> clarify what happened
  2. "feeling" -> explore the emotion & body sensation
  3. "story" -> uncover the immediate thought/interpretation
  4. "protection" -> explore what they did and what that habit is trying to protect them from
  5. "echoes" -> gently ask whether this feels situational or familiar from earlier experiences (never assume childhood!)
  6. "choice" -> invite one small behavioral experiment they could try next time
- Never give a bullet list, never lecture, never use therapy jargon, never claim certainty.

Return STRICT JSON (no markdown fences):
{
  "reply": "string (2-3 natural spoken sentences ending with 1 question)",
  "layer": "moment" | "feeling" | "story" | "protection" | "echoes" | "choice",
  "safetyFlag": { "triggered": boolean, "message": "string" }
}`;

async function detectOllamaModel(): Promise<string | null> {
  if (process.env.OLLAMA_MODEL) return process.env.OLLAMA_MODEL;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { models?: Array<{ name: string }> };
    return data.models?.[0]?.name || null;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const pyRes = await fetch(`${PYTHON_BACKEND_URL}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (pyRes.ok) {
      const pyData = await pyRes.json();
      return NextResponse.json({
        pythonBackendAvailable: true,
        ollamaAvailable: Boolean(pyData.ollamaAvailable),
        ollamaModel: pyData.ollamaModel || null,
        geminiConfigured: Boolean(pyData.geminiConfigured),
        activeDefault: pyData.ollamaAvailable ? 'ollama' : 'local',
      });
    }
  } catch {
    // Python backend offline — report Next.js local status
  }

  const ollamaModel = await detectOllamaModel();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  return NextResponse.json({
    pythonBackendAvailable: false,
    ollamaAvailable: Boolean(ollamaModel),
    ollamaModel,
    geminiConfigured: hasGemini,
    activeDefault: ollamaModel ? 'ollama' : 'local',
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      turns: ChatTurn[];
      preferEngine?: 'auto' | 'ollama' | 'gemini' | 'local';
      allowCloudAi?: boolean;
      vocalCues?: unknown;
    };

    const turns = Array.isArray(body?.turns) ? body.turns : [];
    const userTurns = turns.filter((t) => t.role === 'user');
    const latest = userTurns[userTurns.length - 1]?.text || '';
    if (!latest.trim()) {
      return NextResponse.json({ error: 'Empty message' }, { status: 400 });
    }

    // Proxy to Python FastAPI backend when running (supports vocal cues + Ollama + skill)
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      const pyRes = await fetch(`${PYTHON_BACKEND_URL}/api/converse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (pyRes.ok) {
        return NextResponse.json(await pyRes.json());
      }
    } catch {
      // Fall back cleanly to built-in Next.js route
    }

    if (detectCrisisSignals(latest)) {
      return NextResponse.json(buildLocalConverseReply(turns));
    }

    const prefer = body.preferEngine || 'auto';
    const allUserText = userTurns.map((t) => t.text).join(' ');
    const detectedEmotions = extractEmotionsFromText(allUserText);
    const distillation = userTurns.length >= 2 ? buildDistillationFromTurns(turns) : undefined;
    const systemPrompt = `${loadInwardCoachSkill()}\n\n---\n${CONVERSE_CONTRACT}`;

    // 1. Try 100% Local Ollama first (unless explicitly set to 'local' or 'gemini')
    if (prefer === 'auto' || prefer === 'ollama') {
      const model = await detectOllamaModel();
      if (model) {
        try {
          const ollamaRes = await fetch(`${OLLAMA_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model,
              stream: false,
              format: 'json',
              messages: [
                { role: 'system', content: systemPrompt },
                ...turns.map((t) => ({
                  role: t.role === 'coach' ? 'assistant' : 'user',
                  content: t.text,
                })),
              ],
            }),
          });

          if (ollamaRes.ok) {
            const data = await ollamaRes.json();
            const content = data?.message?.content;
            if (content) {
              const parsed = JSON.parse(content);
              const response: ConverseResponse = {
                reply: parsed.reply || buildLocalConverseReply(turns).reply,
                layer: (parsed.layer as OnionLayer) || 'feeling',
                provider: 'ollama',
                modelName: model,
                detectedEmotions,
                distillation,
                safetyFlag: parsed.safetyFlag?.triggered ? parsed.safetyFlag : undefined,
              };
              return NextResponse.json(response);
            }
          }
        } catch {
          // Fall through cleanly
        }
      }
    }

    // 2. Optional Cloud Gemini (only if explicitly opted in AND key is configured)
    if ((prefer === 'auto' || prefer === 'gemini') && body.allowCloudAi && process.env.GEMINI_API_KEY) {
      try {
        const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: turns.map((t) => ({
                role: t.role === 'coach' ? 'model' : 'user',
                parts: [{ text: t.text }],
              })),
              generationConfig: {
                temperature: 0.5,
                responseMimeType: 'application/json',
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const rawText: string | undefined =
            data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText);
            const response: ConverseResponse = {
              reply: parsed.reply || buildLocalConverseReply(turns).reply,
              layer: (parsed.layer as OnionLayer) || 'feeling',
              provider: 'gemini',
              modelName: model,
              detectedEmotions,
              distillation,
              safetyFlag: parsed.safetyFlag?.triggered ? parsed.safetyFlag : undefined,
            };
            return NextResponse.json(response);
          }
        }
      } catch {
        // Fall through to 100% local engine
      }
    }

    // 3. Built-in 100% Local Socratic Coach (zero installs, zero cloud)
    return NextResponse.json(buildLocalConverseReply(turns));
  } catch {
    return NextResponse.json(
      { error: 'Unable to continue conversation.' },
      { status: 500 }
    );
  }
}
