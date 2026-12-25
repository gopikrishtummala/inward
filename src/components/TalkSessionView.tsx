'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Check,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildLocalConverseReply,
  type ChatTurn,
  type ConverseResponse,
  type OnionLayer,
} from '@/lib/localConverse';
import {
  addReflectionEntry,
  createExperiment,
  createPatternCardWithInitialData,
  saveAudioRecording,
} from '@/lib/db';
import { BrowserWavRecorder } from '@/lib/wavRecorder';
import type { VocalCues } from '@/types/inward';
import { CrisisBanner } from './CrisisBanner';

interface TurnWithCues extends ChatTurn {
  vocalCues?: VocalCues;
  audioUrl?: string;
}

interface TalkSessionViewProps {
  aiOptIn: boolean;
  onSaved: () => void;
  onGoToPatterns: () => void;
}

const ONION_LAYERS: Array<{ key: OnionLayer; label: string }> = [
  { key: 'moment', label: '1. Moment' },
  { key: 'feeling', label: '2. Feeling' },
  { key: 'story', label: '3. Story' },
  { key: 'protection', label: '4. Protection' },
  { key: 'echoes', label: '5. Echoes' },
  { key: 'choice', label: '6. Choice' },
];

const INITIAL_TURN: TurnWithCues = {
  role: 'coach',
  text: 'Take a breath and tell me about a recent moment that stayed with you — something where you reacted strongly, felt stuck, or did something on autopilot. Just speak or type freely.',
  timestamp: new Date().toISOString(),
  layer: 'moment',
};

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex?: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function TalkSessionView({
  aiOptIn,
  onSaved,
  onGoToPatterns,
}: TalkSessionViewProps) {
  const [turns, setTurns] = useState<TurnWithCues[]>([INITIAL_TURN]);
  const [currentLayer, setCurrentLayer] = useState<OnionLayer>('moment');
  const [input, setInput] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [voiceOutEnabled, setVoiceOutEnabled] = useState(true);
  const [sending, setSending] = useState(false);

  const [engineInfo, setEngineInfo] = useState<{
    pythonBackendAvailable?: boolean;
    ollamaAvailable: boolean;
    ollamaModel: string | null;
    geminiConfigured: boolean;
  } | null>(null);
  const [lastProvider, setLastProvider] = useState<'ollama' | 'gemini' | 'local'>('local');
  const [lastModel, setLastModel] = useState<string | undefined>(undefined);
  const [latestDistillation, setLatestDistillation] =
    useState<ConverseResponse['distillation']>(undefined);
  const [safetyAlert, setSafetyAlert] = useState<string | null>(null);
  const [distillSaved, setDistillSaved] = useState(false);
  const [pendingAudioBlob, setPendingAudioBlob] = useState<Blob | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const wavRecorderRef = useRef<BrowserWavRecorder | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const manualStopRef = useRef(false);
  const committedTranscriptRef = useRef('');
  const latestInterimRef = useRef('');

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));

    fetch('/api/converse')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setEngineInfo(data);
      })
      .catch(() => {
        // Stay gracefully in local mode
      });
  }, []);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns, interimTranscript]);

  const speakText = useCallback(
    (text: string) => {
      if (!voiceOutEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.94;
        utterance.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /samantha|karen|daniel|serena|moira/i.test(v.name)) ||
          voices.find((v) => v.lang.startsWith('en'));
        if (preferred) utterance.voice = preferred;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS errors in restricted browsers
      }
    },
    [voiceOutEnabled]
  );

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const stopListeningSession = useCallback((): { transcript: string; wavBlob: Blob | null } => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore already-stopped recognition
    }
    recognitionRef.current = null;
    const wavBlob = wavRecorderRef.current?.stop() || null;
    wavRecorderRef.current = null;
    setListening(false);

    const combined = `${committedTranscriptRef.current} ${latestInterimRef.current}`
      .replace(/\s+/g, ' ')
      .trim();
    committedTranscriptRef.current = '';
    latestInterimRef.current = '';
    setInterimTranscript('');

    if (wavBlob) setPendingAudioBlob(wavBlob);
    if (combined) {
      setInput((prev) => (prev ? `${prev} ${combined}`.trim() : combined));
    }
    return { transcript: combined, wavBlob };
  }, []);

  const handleSend = useCallback(
    async (rawText?: string) => {
      let capturedText = rawText ?? input;
      let audioToAnalyze = pendingAudioBlob;

      // If user hits Send while mic is still live, stop cleanly and include spoken words + WAV
      if (listening) {
        const { transcript, wavBlob } = stopListeningSession();
        capturedText = `${capturedText} ${transcript}`.replace(/\s+/g, ' ').trim();
        if (wavBlob) audioToAnalyze = wavBlob;
      }

      const text = capturedText.trim();
      if (!text || sending) return;

      stopSpeaking();
      setPendingAudioBlob(null);
      setInput('');
      setInterimTranscript('');
      setSending(true);
      setDistillSaved(false);

      // 1. If we captured a real WAV audio clip, analyze vocal prosody cues on the Python backend
      let vocalCues: VocalCues | undefined;
      if (audioToAnalyze) {
        try {
          const fd = new FormData();
          fd.append('audio', audioToAnalyze, 'utterance.wav');
          fd.append('transcript', text);
          const cueRes = await fetch('/api/analyze-voice', { method: 'POST', body: fd });
          if (cueRes.ok) {
            vocalCues = (await cueRes.json()) as VocalCues;
          }
        } catch {
          // Graceful fallback if Python backend is offline
        }
      }

      const audioUrl = audioToAnalyze ? URL.createObjectURL(audioToAnalyze) : undefined;

      const userTurn: TurnWithCues = {
        role: 'user',
        text,
        timestamp: new Date().toISOString(),
        vocalCues,
        audioUrl,
      };
      const nextTurns = [...turns, userTurn];
      setTurns(nextTurns);

      try {
        let data: ConverseResponse;
        try {
          const res = await fetch('/api/converse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              turns: nextTurns.map(({ role, text: t, timestamp, layer }) => ({
                role,
                text: t,
                timestamp,
                layer,
              })),
              preferEngine: 'auto',
              allowCloudAi: aiOptIn,
              vocalCues,
            }),
          });
          data = res.ok ? await res.json() : buildLocalConverseReply(nextTurns);
        } catch {
          data = buildLocalConverseReply(nextTurns);
        }

        // Persist raw audio + vocal emotional cues locally in IndexedDB
        if (audioToAnalyze) {
          await saveAudioRecording({
            transcript: text,
            layer: currentLayer,
            audioBlob: audioToAnalyze,
            vocalCues,
            detectedEmotions: data.detectedEmotions || [],
          });
          onSaved();
        }

        setLastProvider(data.provider);
        setLastModel(data.modelName);
        setCurrentLayer(data.layer);
        if (data.distillation) setLatestDistillation(data.distillation);

        if (data.safetyFlag?.triggered) {
          setSafetyAlert(data.safetyFlag.message || 'Crisis support resources');
        } else {
          setSafetyAlert(null);
        }

        const coachTurn: TurnWithCues = {
          role: 'coach',
          text: data.reply,
          timestamp: new Date().toISOString(),
          layer: data.layer,
        };
        setTurns((prev) => [...prev, coachTurn]);
        speakText(data.reply);
      } finally {
        setSending(false);
      }
    },
    [aiOptIn, currentLayer, input, listening, onSaved, pendingAudioBlob, sending, speakText, stopListeningSession, turns]
  );

  const toggleListening = async () => {
    if (listening) {
      stopListeningSession();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    stopSpeaking();
    setPendingAudioBlob(null);
    manualStopRef.current = false;
    committedTranscriptRef.current = '';
    latestInterimRef.current = '';

    // Start parallel local WAV capture for Python vocal prosody analysis
    try {
      const recorder = new BrowserWavRecorder();
      await recorder.start();
      wavRecorderRef.current = recorder;
    } catch {
      wavRecorderRef.current = null;
    }

    const startRecognitionInstance = () => {
      const recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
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
          committedTranscriptRef.current = `${committedTranscriptRef.current} ${sessionFinal}`
            .replace(/\s+/g, ' ')
            .trim();
        }
        latestInterimRef.current = sessionInterim.trim();
        const preview = `${committedTranscriptRef.current} ${latestInterimRef.current}`
          .replace(/\s+/g, ' ')
          .trim();
        setInterimTranscript(preview);
      };

      recognition.onerror = (event) => {
        // Ignore benign "no-speech" timeouts so pauses don't kill the mic
        if (event.error === 'no-speech' && !manualStopRef.current) {
          return;
        }
        if (event.error === 'not-allowed' || event.error === 'audio-capture') {
          stopListeningSession();
        }
      };

      recognition.onend = () => {
        // Auto-restart after browser silence timeout unless user explicitly stopped
        if (!manualStopRef.current) {
          try {
            startRecognitionInstance();
          } catch {
            stopListeningSession();
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    };

    setInterimTranscript('');
    setListening(true);
    startRecognitionInstance();
  };

  const handleDistillAndSave = async () => {
    if (!latestDistillation) return;

    const entry = await addReflectionEntry({
      contextArea: latestDistillation.contextArea,
      presentExperience: latestDistillation.presentExperience,
      immediateInterpretation: latestDistillation.immediateInterpretation,
      emotions: latestDistillation.emotions,
      intensity: 3,
      protectiveResponse: latestDistillation.protectiveResponse,
      possibleOrigins: latestDistillation.possibleOrigins,
      aiProcessingAllowed: aiOptIn,
    });

    const card = await createPatternCardWithInitialData({
      title: latestDistillation.title,
      contextArea: latestDistillation.contextArea,
      observationSummary: `From 1:1 session: "${latestDistillation.presentExperience}" → felt ${latestDistillation.emotions.join(', ').toLowerCase()} → "${latestDistillation.protectiveResponse}".`,
      sourceEntryIds: [entry.id],
      hypothesisStatement: latestDistillation.possibleHypothesis,
      hypothesisSource: 'ai',
      hypothesisStatus: 'proposed',
      confidenceNote:
        'Distilled from your conversation — confirm, edit, or reject on the Patterns tab.',
    });

    if (latestDistillation.suggestedExperiment) {
      await createExperiment({
        patternCardId: card.id,
        patternTitle: card.title,
        oldResponse: latestDistillation.protectiveResponse,
        newExperiment: latestDistillation.suggestedExperiment,
      });
    }

    setDistillSaved(true);
    onSaved();
  };

  const handleResetSession = () => {
    stopSpeaking();
    setTurns([{ ...INITIAL_TURN, timestamp: new Date().toISOString() }]);
    setCurrentLayer('moment');
    setLatestDistillation(undefined);
    setDistillSaved(false);
    setSafetyAlert(null);
    setPendingAudioBlob(null);
    setInput('');
    setInterimTranscript('');
  };

  const engineBadge = engineInfo?.ollamaAvailable
    ? `100% Local · Ollama (${engineInfo.ollamaModel})`
    : lastProvider === 'gemini'
    ? `Gemini (${lastModel || 'cloud opt-in'})`
    : '100% Local · Built-in Socratic Coach';

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif-editorial text-3xl">1:1 Reflection</h2>
            <span className="rounded-full bg-[var(--accent-sage-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-sage)]">
              {engineBadge}
            </span>
            {engineInfo?.pythonBackendAvailable && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] text-[var(--ink-secondary)]">
                <Activity className="h-3 w-3 text-[var(--accent-sage)]" />
                Python vocal cues active
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--ink-secondary)]">
            Speak or type naturally. Inward asks one gentle question at a time — and when you speak,
            surfaces observable vocal cues (pace, pauses, energy, pitch).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (voiceOutEnabled) stopSpeaking();
              setVoiceOutEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
              voiceOutEnabled
                ? 'border-[var(--accent-sage)] bg-[var(--accent-sage-soft)] text-[var(--accent-sage)]'
                : 'border-[var(--border-soft)] text-[var(--ink-muted)]'
            }`}
            title="Toggle spoken coach voice"
          >
            {voiceOutEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {voiceOutEnabled ? 'Voice on' : 'Voice muted'}
          </button>

          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] px-3 py-1.5 text-xs text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New session
          </button>
        </div>
      </div>

      {/* Subtle Onion-Layer Strip */}
      <div className="flex flex-wrap items-center gap-1.5">
        {ONION_LAYERS.map((l) => {
          const isCurrent = l.key === currentLayer;
          return (
            <span
              key={l.key}
              className={`rounded-full px-2.5 py-0.5 text-[11px] transition ${
                isCurrent
                  ? 'bg-[var(--ink-primary)] font-medium text-[var(--bg-canvas)]'
                  : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
              }`}
            >
              {l.label}
            </span>
          );
        })}
      </div>

      {safetyAlert && <CrisisBanner message={safetyAlert} />}

      {/* Conversation Transcript */}
      <div className="surface-card rounded-2xl p-5 space-y-4 min-h-[340px] max-h-[500px] overflow-y-auto">
        {turns.map((turn, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-[var(--ink-primary)] text-[var(--bg-canvas)]'
                    : 'surface-subtle text-[var(--ink-primary)]'
                }`}
              >
                <p>{turn.text}</p>
              </div>
            </div>

            {(turn.vocalCues || turn.audioUrl) && (
              <div className="flex justify-end">
                <div className="max-w-[85%] rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-3.5 py-2.5 space-y-2">
                  {turn.vocalCues && (
                    <>
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-sage)]">
                        <Activity className="h-3 w-3" />
                        Observable vocal cues ({turn.vocalCues.duration_seconds}s) · Saved locally
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {turn.vocalCues.summary_chips.map((chip, cIdx) => (
                          <span
                            key={cIdx}
                            className="rounded-full bg-[var(--bg-surface)] border border-[var(--border-soft)] px-2.5 py-0.5 text-[11px] text-[var(--ink-primary)]"
                          >
                            {chip}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] leading-snug text-[var(--ink-secondary)]">
                        {turn.vocalCues.gentle_observation}
                      </p>
                    </>
                  )}
                  {turn.audioUrl && (
                    <audio controls src={turn.audioUrl} className="h-8 w-full max-w-xs" />
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {interimTranscript && (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl border border-dashed border-[var(--accent-sage)] px-4 py-2.5 text-sm italic text-[var(--ink-secondary)]">
              {interimTranscript}…
            </div>
          </div>
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="surface-subtle rounded-2xl px-4 py-2.5 text-xs text-[var(--ink-muted)]">
              Listening &amp; reflecting…
            </div>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Voice + Text Input Bar */}
      <div className="surface-card rounded-2xl p-4 space-y-3">
        <div className="flex items-end gap-3">
          {speechSupported && (
            <button
              type="button"
              onClick={toggleListening}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition ${
                listening
                  ? 'bg-[var(--accent-terracotta)] text-white animate-pulse'
                  : 'bg-[var(--accent-sage)] text-white hover:opacity-90'
              }`}
              title={listening ? 'Stop listening' : 'Speak your response'}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          )}

          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={
              listening
                ? 'Listening & capturing vocal cues… speak freely, then tap Send'
                : speechSupported
                ? 'Tap the microphone to speak (captures vocal cues locally), or type here…'
                : 'Type your response here… (Enter to send)'
            }
            className="flex-1 resize-none rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-sage)]"
          />

          <button
            type="button"
            disabled={(!input.trim() && !interimTranscript.trim()) || sending}
            onClick={() => handleSend()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--ink-primary)] text-[var(--bg-canvas)] transition hover:opacity-90 disabled:opacity-40"
            title="Send"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
          <span>
            {pendingAudioBlob
              ? 'Audio clip ready — vocal cues will be analyzed locally when you send.'
              : engineInfo?.pythonBackendAvailable
              ? 'Voice & vocal prosody cues stay 100% local on your machine.'
              : 'Voice runs locally in your browser. Start backend/ for acoustic vocal cue analysis.'}
          </span>

          {latestDistillation && !safetyAlert && (
            <div className="flex items-center gap-2">
              {distillSaved ? (
                <button
                  type="button"
                  onClick={onGoToPatterns}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-sage)]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Saved — View Pattern Card
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDistillAndSave}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-sage)] px-3.5 py-1.5 text-xs font-medium text-white hover:opacity-90"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Distill &amp; save to Pattern Cards
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
