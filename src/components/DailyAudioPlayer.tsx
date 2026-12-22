import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  Volume2,
  Gauge,
  Lock,
  Sparkles,
} from 'lucide-react';
import { DailyDialogueLine } from '../types/dailyLS';
import { speakDialogue, stopSpeaking } from '../lib/speech';

interface DailyAudioPlayerProps {
  lines: DailyDialogueLine[];
  title: string;
  durationLabel: string;
  recommendedSpeed: number;
  hideTranscriptNotice?: boolean;
  onFinishedOnce?: () => void;
}

const SPEED_PRESETS = [0.7, 0.82, 0.9, 1.0, 1.1];

export const DailyAudioPlayer: React.FC<DailyAudioPlayerProps> = ({
  lines,
  title,
  durationLabel,
  recommendedSpeed,
  hideTranscriptNotice = false,
  onFinishedOnce,
}) => {
  const clampedInitial = Math.max(0.7, Math.min(1.15, Number(recommendedSpeed.toFixed(2))));
  const [rate, setRate] = useState<number>(clampedInitial);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeLineIdx, setActiveLineIdx] = useState(-1);
  const [playCount, setPlayCount] = useState(0);
  const cancelRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setRate(Math.max(0.7, Math.min(1.15, Number(recommendedSpeed.toFixed(2)))));
    setPlayCount(0);
    setActiveLineIdx(-1);
    setIsPlaying(false);
    cancelRef.current?.();
    return () => {
      cancelRef.current?.();
      stopSpeaking();
    };
  }, [lines, recommendedSpeed]);

  const handleToggle = () => {
    if (isPlaying) {
      cancelRef.current?.();
      cancelRef.current = null;
      setIsPlaying(false);
      setActiveLineIdx(-1);
      return;
    }

    setIsPlaying(true);
    cancelRef.current = speakDialogue(
      lines.map((l) => ({ speaker: l.speaker, gender: l.gender, text: l.text })),
      'en-US',
      rate,
      {
        onLineChange: (idx) => setActiveLineIdx(idx),
        onEnd: () => {
          setIsPlaying(false);
          setActiveLineIdx(-1);
          setPlayCount((c) => c + 1);
          cancelRef.current = null;
          onFinishedOnce?.();
        },
        onError: () => {
          setIsPlaying(false);
          setActiveLineIdx(-1);
          cancelRef.current = null;
        },
      }
    );
  };

  const progressPct =
    isPlaying && activeLineIdx >= 0 && lines.length > 0
      ? Math.round(((activeLineIdx + 1) / lines.length) * 100)
      : playCount > 0
        ? 100
        : 0;

  return (
    <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-5 shadow-sm dark:border-indigo-900/60 dark:from-indigo-950/40 dark:via-slate-900 dark:to-sky-950/30">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={handleToggle}
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-md transition ${
              isPlaying
                ? 'bg-rose-600 shadow-rose-500/25 hover:bg-rose-700'
                : 'bg-indigo-600 shadow-indigo-500/25 hover:bg-indigo-700'
            }`}
            title={isPlaying ? 'Dừng phát' : 'Phát hội thoại tiếng Anh Mỹ'}
          >
            {isPlaying ? (
              <Square className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-6 w-6 fill-current pl-0.5" />
            )}
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Volume2 className="h-3 w-3" />
                American English (en-US)
              </span>
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {durationLabel}
              </span>
              {playCount > 0 && (
                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Đã nghe {playCount} lần
                </span>
              )}
            </div>
            <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">{title}</h3>
          </div>
        </div>

        {/* Speed Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
            <Gauge className="h-3.5 w-3.5 text-indigo-500" />
            <span className="text-slate-400">Tốc độ:</span>
            <select
              value={rate}
              disabled={isPlaying}
              onChange={(e) => setRate(Number(e.target.value))}
              className="bg-transparent font-bold text-slate-800 outline-none disabled:opacity-50 dark:text-slate-100"
            >
              {!SPEED_PRESETS.includes(rate) && (
                <option value={rate}>{rate}x (Gợi ý)</option>
              )}
              {SPEED_PRESETS.map((s) => (
                <option key={s} value={s}>
                  {s}x
                </option>
              ))}
            </select>
          </div>

          {playCount > 0 && !isPlaying && (
            <button
              type="button"
              onClick={handleToggle}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-800 dark:text-indigo-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nghe lại
            </button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span>
            {isPlaying
              ? `Đang phát lượt thoại ${activeLineIdx + 1}/${lines.length}...`
              : playCount > 0
                ? 'Đã hoàn thành lượt nghe! Bạn có thể nghe lại hoặc chuyển bước tiếp theo.'
                : 'Bấm Play để bắt đầu nghe không phụ đề.'}
          </span>
          <span>{progressPct}%</span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {hideTranscriptNotice && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50/90 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            <strong>Nguyên tắc phản xạ nghe:</strong> Transcript được ẩn ở Bước 1 để não làm quen trực tiếp với âm thanh tiếng Anh Mỹ (sẽ mở ở Bước 3).
          </span>
        </div>
      )}

      {!hideTranscriptNotice && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Sparkles className="h-3 w-3 text-indigo-500" />
          <span>Tốc độ khuyến nghị tự động theo trình độ hiện tại: {clampedInitial}x</span>
        </div>
      )}
    </div>
  );
};
