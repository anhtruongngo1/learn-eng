import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Square,
  Volume2,
  FileText,
  Lock,
  Eye,
  EyeOff,
  Gauge,
  Globe,
} from 'lucide-react';
import { ExamDialogueLine } from '../types/exam';
import { speakDialogue, speakEnglish, stopSpeaking } from '../lib/speech';

interface ExamAudioPlayerProps {
  lines: ExamDialogueLine[];
  defaultAccent?: 'en-US' | 'en-GB' | 'en-AU';
  title: string;
  canViewTranscript: boolean;
  lockedReason?: string;
}

const ACCENT_OPTIONS: Array<{ value: 'en-US' | 'en-GB' | 'en-AU'; label: string }> = [
  { value: 'en-US', label: 'Mỹ (US)' },
  { value: 'en-GB', label: 'Anh (UK)' },
  { value: 'en-AU', label: 'Úc (AU)' },
];

const SPEED_OPTIONS = [0.8, 0.95, 1.05, 1.15];

export const ExamAudioPlayer: React.FC<ExamAudioPlayerProps> = ({
  lines,
  defaultAccent = 'en-US',
  title,
  canViewTranscript,
  lockedReason = 'Transcript sẽ mở khóa sau khi bạn nộp bài (hoặc bật Chế độ luyện tập).',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const [accent, setAccent] = useState<'en-US' | 'en-GB' | 'en-AU'>(defaultAccent);
  const [rate, setRate] = useState<number>(0.95);
  const [showTranscript, setShowTranscript] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setAccent(defaultAccent);
  }, [defaultAccent]);

  useEffect(() => {
    return () => {
      cancelRef.current?.();
      stopSpeaking();
    };
  }, [lines]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      cancelRef.current?.();
      cancelRef.current = null;
      setIsPlaying(false);
      setActiveLineIdx(-1);
      return;
    }

    setIsPlaying(true);
    cancelRef.current = speakDialogue(lines, accent, rate, {
      onLineChange: (idx) => setActiveLineIdx(idx),
      onEnd: () => {
        setIsPlaying(false);
        setActiveLineIdx(-1);
        cancelRef.current = null;
      },
      onError: () => {
        setIsPlaying(false);
        setActiveLineIdx(-1);
        cancelRef.current = null;
      },
    });
  };

  const progressPct =
    activeLineIdx >= 0 && lines.length > 0
      ? Math.round(((activeLineIdx + 1) / lines.length) * 100)
      : 0;

  return (
    <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-sky-50/70 p-4 shadow-sm dark:border-indigo-900/60 dark:from-indigo-950/40 dark:via-slate-900 dark:to-sky-950/30">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-md transition ${
              isPlaying
                ? 'bg-rose-600 shadow-rose-500/25 hover:bg-rose-700'
                : 'bg-indigo-600 shadow-indigo-500/25 hover:bg-indigo-700'
            }`}
            title={isPlaying ? 'Dừng phát âm thanh' : 'Phát bài nghe'}
          >
            {isPlaying ? <Square className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current pl-0.5" />}
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Volume2 className="h-3 w-3" />
                Audio Listening
              </span>
              {isPlaying && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  ● Đang phát ({activeLineIdx + 1}/{lines.length})
                </span>
              )}
            </div>
            <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">{title}</div>
          </div>
        </div>

        {/* Controls: Accent & Speed */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
            <Globe className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={accent}
              disabled={isPlaying}
              onChange={(e) => setAccent(e.target.value as 'en-US' | 'en-GB' | 'en-AU')}
              className="bg-transparent font-semibold text-slate-700 outline-none disabled:opacity-50 dark:text-slate-200"
              aria-label="Chọn giọng đọc"
            >
              {ACCENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={rate}
              disabled={isPlaying}
              onChange={(e) => setRate(Number(e.target.value))}
              className="bg-transparent font-semibold text-slate-700 outline-none disabled:opacity-50 dark:text-slate-200"
              aria-label="Tốc độ đọc"
            >
              {SPEED_OPTIONS.map((spd) => (
                <option key={spd} value={spd}>
                  {spd}x
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={!canViewTranscript}
            onClick={() => setShowTranscript((prev) => !prev)}
            title={canViewTranscript ? 'Xem hoặc ẩn lời thoại' : lockedReason}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              canViewTranscript
                ? 'border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-800 dark:text-indigo-300'
                : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-500'
            }`}
          >
            {!canViewTranscript ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                Script khóa
              </>
            ) : showTranscript ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Ẩn Script
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Xem Script
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-3">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${isPlaying ? progressPct : 0}%` }}
          />
        </div>
        {!canViewTranscript && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            🎧 Bấm nút Play để nghe bài thoại bằng giọng đọc AI tích hợp. {lockedReason}
          </p>
        )}
      </div>

      {/* Transcript panel */}
      {canViewTranscript && showTranscript && (
        <div className="mt-3 max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-slate-950/70">
          <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
            <FileText className="h-3.5 w-3.5 text-indigo-500" />
            Audio Transcript (bấm vào từng câu để nghe lại)
          </div>
          {lines.map((line, idx) => {
            const isCurrent = isPlaying && activeLineIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    cancelRef.current?.();
                    setIsPlaying(false);
                    setActiveLineIdx(-1);
                  }
                  speakEnglish(line.text, accent, rate);
                }}
                className={`block w-full rounded-lg px-2.5 py-2 text-left transition ${
                  isCurrent
                    ? 'bg-indigo-100 text-indigo-950 ring-1 ring-indigo-400 dark:bg-indigo-500/25 dark:text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {line.speaker}:{' '}
                </span>
                <span className="leading-relaxed text-slate-700 dark:text-slate-200">
                  {line.text}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
