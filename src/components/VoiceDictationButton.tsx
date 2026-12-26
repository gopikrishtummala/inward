'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult:
    | ((event: {
        resultIndex?: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceDictationButtonProps {
  onTranscript: (spokenText: string) => void;
  label?: string;
}

export function VoiceDictationButton({
  onTranscript,
  label = 'Speak',
}: VoiceDictationButtonProps) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [livePreview, setLivePreview] = useState('');

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const manualStopRef = useRef(false);
  const committedRef = useRef('');
  const interimRef = useRef('');

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    setSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));

    return () => {
      manualStopRef.current = true;
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore teardown errors
      }
    };
  }, []);

  if (!supported) return null;

  const stop = () => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already stopped
    }
    recognitionRef.current = null;
    setListening(false);

    const combined = `${committedRef.current} ${interimRef.current}`.replace(/\s+/g, ' ').trim();
    committedRef.current = '';
    interimRef.current = '';
    setLivePreview('');
    if (combined) onTranscript(combined);
  };

  const toggle = () => {
    if (listening) {
      stop();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    manualStopRef.current = false;
    committedRef.current = '';
    interimRef.current = '';
    setLivePreview('');
    setListening(true);

    const startInstance = () => {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let sessionFinal = '';
        let sessionInterim = '';
        const startIdx = event.resultIndex ?? 0;
        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            sessionFinal += res[0].transcript + ' ';
          } else {
            sessionInterim += res[0].transcript;
          }
        }
        if (sessionFinal.trim()) {
          committedRef.current = `${committedRef.current} ${sessionFinal}`
            .replace(/\s+/g, ' ')
            .trim();
        }
        interimRef.current = sessionInterim.trim();
        setLivePreview(
          `${committedRef.current} ${interimRef.current}`.replace(/\s+/g, ' ').trim()
        );
      };

      rec.onerror = (event) => {
        if (event.error === 'no-speech' && !manualStopRef.current) return;
        if (event.error === 'not-allowed' || event.error === 'audio-capture') {
          stop();
        }
      };

      rec.onend = () => {
        if (!manualStopRef.current) {
          try {
            startInstance();
          } catch {
            stop();
          }
        }
      };

      recognitionRef.current = rec;
      rec.start();
    };

    startInstance();
  };

  return (
    <div className="inline-flex items-center gap-2">
      {listening && livePreview && (
        <span className="max-w-[220px] truncate text-[11px] italic text-[var(--accent-sage)]">
          “{livePreview}”
        </span>
      )}
      <button
        type="button"
        onClick={toggle}
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
          listening
            ? 'border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-white animate-pulse'
            : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--accent-sage)] hover:text-[var(--accent-sage)]'
        }`}
        title={listening ? 'Stop dictating' : 'Voice type into this field'}
      >
        {listening ? <MicOff className="h-3 w-3" /> : <Mic className="h-3 w-3" />}
        {listening ? 'Stop' : label}
      </button>
    </div>
  );
}
