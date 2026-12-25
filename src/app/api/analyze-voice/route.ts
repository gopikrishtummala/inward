import { NextResponse } from 'next/server';

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://127.0.0.1:8000';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const audio = formData.get('audio');
    const transcript = String(formData.get('transcript') || '');

    if (!audio || !(audio instanceof Blob)) {
      return NextResponse.json({ error: 'Missing audio blob.' }, { status: 400 });
    }

    const outbound = new FormData();
    outbound.append('audio', audio, 'utterance.wav');
    outbound.append('transcript', transcript);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${PYTHON_BACKEND_URL}/api/analyze-voice`, {
      method: 'POST',
      body: outbound,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return NextResponse.json(
        { error: 'Python vocal analysis service returned an error.' },
        { status: res.status }
      );
    }

    const cues = await res.json();
    return NextResponse.json(cues);
  } catch {
    return NextResponse.json(
      { error: 'Python vocal analysis backend is not reachable.' },
      { status: 503 }
    );
  }
}
