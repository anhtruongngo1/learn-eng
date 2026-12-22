import React from 'react';
import { CheckCircle2, XCircle, Loader2, Sparkles, Headphones } from 'lucide-react';
import { SentenceCheckResult } from '../types/dailyLS';

interface SentenceCheckBadgeProps {
  loading?: boolean;
  result?: SentenceCheckResult | null;
  error?: string;
}

export const SentenceCheckBadge: React.FC<SentenceCheckBadgeProps> = ({
  loading,
  result,
  error,
}) => {
  if (loading) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300">
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        <span>AI đang nghe bản ghi âm của bạn để chấm Đạt / Chưa đạt...</span>
      </div>
    );
  }

  if (!result && !error) return null;

  return (
    <div className="mt-3 space-y-2">
      {error && (
        <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {error}
        </div>
      )}

      {result && (
        <div
          className={`rounded-2xl border p-3.5 text-xs ${
            result.passed
              ? 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-800/70 dark:bg-emerald-950/25'
              : 'border-rose-300 bg-rose-50/80 dark:border-rose-800/70 dark:bg-rose-950/25'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {result.passed ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  ĐẠT ({result.score}/100)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-sm">
                  <XCircle className="h-3.5 w-3.5" />
                  CHƯA ĐẠT ({result.score}/100)
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                {result.source === 'gemini_audio' ? (
                  <>
                    <Sparkles className="h-3 w-3 text-indigo-500" />
                    AI đã nghe trực tiếp giọng nói
                  </>
                ) : (
                  <>
                    <Headphones className="h-3 w-3 text-slate-500" />
                    Chấm nhanh Offline (STT)
                  </>
                )}
              </span>
            </div>
          </div>

          <p className="mt-2 font-bold text-slate-900 dark:text-white">{result.verdictVi}</p>

          {result.heardText && (
            <div className="mt-1.5 text-slate-600 dark:text-slate-300">
              <span className="font-semibold">AI nghe được:</span> “{result.heardText}”
            </div>
          )}

          {result.missingOrWrongWords.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                Từ cần đọc rõ hơn:
              </span>
              {result.missingOrWrongWords.map((w, i) => (
                <span
                  key={i}
                  className="rounded-md bg-rose-100 px-2 py-0.5 font-bold text-rose-800 dark:bg-rose-500/25 dark:text-rose-200"
                >
                  {w}
                </span>
              ))}
            </div>
          )}

          {result.pronunciationTipsVi.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-200">
              {result.pronunciationTipsVi.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          )}

          {!result.passed && (
            <div className="mt-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              💡 Bấm <strong>Làm lại</strong> rồi ghi âm lại câu này để đạt nhé!
            </div>
          )}
        </div>
      )}
    </div>
  );
};
