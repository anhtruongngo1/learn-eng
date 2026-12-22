import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Volume2,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { SpeechDeliveryMetrics } from '../types/dailyLS';

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence?: number };
  }>;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export interface VoiceRecordingResult {
  transcript: string;
  audioUrl: string | null;
  audioBlob: Blob | null;
  audioMimeType: string | null;
  metrics: SpeechDeliveryMetrics;
}

interface VoiceRecorderProps {
  expectedSentence?: string;
  compact?: boolean;
  allowManualInput?: boolean;
  buttonLabel?: string;
  placeholder?: string;
  submitLabel?: string;
  onComplete: (result: VoiceRecordingResult) => void;
}

function computeWordMatchRatio(expected: string, spoken: string): number {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const expWords = clean(expected);
  if (expWords.length === 0) return 0;
  const spokenSet = new Set(clean(spoken));
  let matched = 0;
  for (const w of expWords) {
    if (spokenSet.has(w)) matched += 1;
  }
  return Math.round((matched / expWords.length) * 100) / 100;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  expectedSentence,
  compact = false,
  allowManualInput = true,
  buttonLabel = 'Bắt đầu ghi âm (en-US)',
  placeholder = 'Bấm nút micro để nói tiếng Anh Mỹ, hoặc chỉnh sửa/gõ nội dung bạn vừa nói tại đây...',
  submitLabel,
  onComplete,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioMimeType, setAudioMimeType] = useState<string | null>(null);
  const [micError, setMicError] = useState('');
  const [bars, setBars] = useState<number[]>([18, 28, 22, 34, 24, 30, 20, 26, 18, 24, 20, 16]);
  const [lastMetrics, setLastMetrics] = useState<SpeechDeliveryMetrics | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const finalTranscriptRef = useRef<string>('');
  const confidencesRef = useRef<number[]>([]);

  const cleanupStreams = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupStreams();
    };
  }, []);

  const buildMetrics = (text: string, durationSeconds: number): SpeechDeliveryMetrics => {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const safeSec = Math.max(1, durationSeconds);
    const wpm = Math.round((words.length / safeSec) * 60);
    const avgConfidence =
      confidencesRef.current.length > 0
        ? confidencesRef.current.reduce((s, v) => s + v, 0) / confidencesRef.current.length
        : null;
    return {
      durationSeconds: safeSec,
      wordCount: words.length,
      wordsPerMinute: wpm,
      avgConfidence,
      expectedMatchRatio: expectedSentence ? computeWordMatchRatio(expectedSentence, text) : undefined,
    };
  };

  const handleStart = async () => {
    setMicError('');
    setInterimText('');
    finalTranscriptRef.current = '';
    confidencesRef.current = [];
    audioChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        'Trình duyệt hiện tại chưa hỗ trợ ghi âm micro. Bạn vẫn có thể gõ câu trả lời tiếng Anh vào ô bên dưới để AI nhận xét.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup live waveform via Web Audio API AnalyserNode
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.frequencyBinCount);

        const updateBars = () => {
          analyser.getByteFrequencyData(dataArray);
          const nextBars: number[] = [];
          for (let i = 0; i < 12; i++) {
            const val = dataArray[i] || 0;
            nextBars.push(Math.max(14, Math.min(100, Math.round((val / 255) * 100))));
          }
          setBars(nextBars);
          animFrameRef.current = requestAnimationFrame(updateBars);
        };
        updateBars();
      }

      // Setup MediaRecorder for real voice playback & AI audio evaluation
      if (typeof MediaRecorder !== 'undefined') {
        const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
        const chosenType = preferredTypes.find(
          (t) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(t)
        );
        const recorder = chosenType
          ? new MediaRecorder(stream, { mimeType: chosenType })
          : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
        };
        recorder.onstop = () => {
          const mime = (recorder.mimeType || chosenType || 'audio/webm').split(';')[0];
          const blob = new Blob(audioChunksRef.current, { type: mime });
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob);
            setAudioUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return url;
            });
            setAudioBlob(blob);
            setAudioMimeType(mime);
            const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
            const spokenText = (finalTranscriptRef.current || '').trim();
            const metrics = buildMetrics(spokenText, dur);
            setLastMetrics(metrics);
            if (!submitLabel) {
              onComplete({
                transcript: spokenText,
                audioUrl: url,
                audioBlob: blob,
                audioMimeType: mime,
                metrics,
              });
            }
          }
        };
        recorder.start();
      }

      // Setup Web Speech API (American English en-US)
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        const rec = new SpeechRec();
        rec.lang = 'en-US';
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const piece = res[0]?.transcript || '';
            if (res.isFinal) {
              finalTranscriptRef.current = `${finalTranscriptRef.current} ${piece}`.trim();
              if (typeof res[0]?.confidence === 'number' && res[0].confidence > 0) {
                confidencesRef.current.push(res[0].confidence);
              }
            } else {
              interim += piece;
            }
          }
          setTranscript(finalTranscriptRef.current);
          setInterimText(interim.trim());
        };
        rec.onerror = (ev) => {
          if (ev.error === 'not-allowed') {
            setMicError('Bạn đã từ chối quyền Micro. Hãy cấp quyền Micro trong thanh địa chỉ trình duyệt.');
          } else if (ev.error === 'no-speech') {
            setMicError('Chưa nghe thấy giọng nói. Hãy nói rõ hơn gần micro rồi thử lại.');
          }
        };
        rec.start();
        recognitionRef.current = rec;
      }

      startTimeRef.current = Date.now();
      setElapsedSec(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.round((Date.now() - startTimeRef.current) / 1000));
      }, 250);
    } catch (err) {
      cleanupStreams();
      const name = (err as { name?: string })?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicError(
          'Quyền truy cập Micro bị chặn. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cho phép Micro.'
        );
      } else if (name === 'NotFoundError') {
        setMicError(
          'Không tìm thấy thiết bị Micro. Hãy cắm tai nghe/micro hoặc gõ câu trả lời vào ô văn bản bên dưới.'
        );
      } else {
        setMicError('Không thể khởi động Micro. Bạn có thể thử lại hoặc nhập câu trả lời bằng bàn phím.');
      }
    }
  };

  const handleStop = () => {
    setIsRecording(false);
    const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
    const combined = `${finalTranscriptRef.current} ${interimText}`.trim();
    if (combined) {
      finalTranscriptRef.current = combined;
      setTranscript(combined);
    }
    setInterimText('');

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      const metrics = buildMetrics(combined, dur);
      setLastMetrics(metrics);
      if (!submitLabel) {
        onComplete({
          transcript: combined,
          audioUrl,
          audioBlob,
          audioMimeType,
          metrics,
        });
      }
    }
    cleanupStreams();
  };

  const handleReset = () => {
    if (isRecording) handleStop();
    setTranscript('');
    setInterimText('');
    setLastMetrics(null);
    setElapsedSec(0);
    setMicError('');
    setAudioBlob(null);
    setAudioMimeType(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
  };

  const handleManualSubmit = () => {
    const clean = transcript.trim();
    if (!clean && !audioBlob) return;
    const wordLen = clean ? clean.split(/\s+/).length : 0;
    const dur = Math.max(elapsedSec || 1, wordLen > 0 ? Math.round((wordLen / 110) * 60) : 1);
    const metrics =
      lastMetrics && lastMetrics.wordCount > 0
        ? { ...lastMetrics, wordCount: wordLen }
        : buildMetrics(clean, dur);
    setLastMetrics(metrics);
    onComplete({ transcript: clean, audioUrl, audioBlob, audioMimeType, metrics });
  };

  const displayTranscript = interimText ? `${transcript} ${interimText}`.trim() : transcript;

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/40 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {!isRecording ? (
            <button
              type="button"
              onClick={handleStart}
              className={`inline-flex items-center gap-2 rounded-xl bg-rose-600 font-bold text-white shadow-sm shadow-rose-500/20 transition hover:bg-rose-700 ${
                compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
              }`}
            >
              <Mic className="h-4 w-4" />
              {buttonLabel}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className={`inline-flex items-center gap-2 rounded-xl bg-slate-900 font-bold text-white shadow-sm transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 ${
                compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
              }`}
            >
              <Square className="h-3.5 w-3.5 fill-current text-rose-500" />
              Dừng ghi âm ({elapsedSec}s)
            </button>
          )}

          {/* Waveform Indicator */}
          {isRecording && (
            <div className="flex h-8 items-center gap-1 rounded-xl bg-rose-50 px-3 dark:bg-rose-950/40">
              <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-rose-500" />
              {bars.map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-rose-500 transition-all duration-75"
                  style={{ height: `${Math.max(4, Math.round((h / 100) * 22))}px` }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {audioUrl && !isRecording && (
            <audio controls src={audioUrl} className="h-8 max-w-[200px]" />
          )}
          {(transcript || audioUrl) && !isRecording && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
              title="Ghi âm lại"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Làm lại
            </button>
          )}
        </div>
      </div>

      {micError && (
        <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{micError}</span>
        </div>
      )}

      {/* Transcript area */}
      {(allowManualInput || displayTranscript) && (
        <div className="mt-3">
          {allowManualInput ? (
            <textarea
              rows={compact ? 2 : 3}
              value={displayTranscript}
              onChange={(e) => {
                setTranscript(e.target.value);
                finalTranscriptRef.current = e.target.value;
              }}
              placeholder={placeholder}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
              {displayTranscript}
            </div>
          )}
        </div>
      )}

      {/* Delivery Metrics + Optional Submit */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500">
          {lastMetrics && lastMetrics.wordCount > 0 && (
            <>
              <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Volume2 className="h-3 w-3 text-indigo-500" />
                {lastMetrics.wordCount} từ • ~{lastMetrics.wordsPerMinute} từ/phút
              </span>
              {typeof lastMetrics.expectedMatchRatio === 'number' && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold ${
                    lastMetrics.expectedMatchRatio >= 0.8
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : lastMetrics.expectedMatchRatio >= 0.55
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Độ khớp từ (STT): {Math.round(lastMetrics.expectedMatchRatio * 100)}%
                </span>
              )}
            </>
          )}
        </div>

        {submitLabel && (
          <button
            type="button"
            disabled={(!transcript.trim() && !audioBlob) || isRecording}
            onClick={handleManualSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
            {submitLabel}
          </button>
        )}
      </div>
    </div>
  );
};
