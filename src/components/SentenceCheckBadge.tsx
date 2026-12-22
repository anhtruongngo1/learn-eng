import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Sparkles,
  Headphones,
  Volume2,
  Link2,
  VolumeX,
  BookOpen,
  ChevronDown,
  ChevronUp,
  AudioLines,
  ArrowRight,
} from 'lucide-react';
import { SentenceCheckResult } from '../types/dailyLS';
import { speakEnglish } from '../lib/speech';

interface SentenceCheckBadgeProps {
  targetSentence?: string;
  loading?: boolean;
  result?: SentenceCheckResult | null;
  error?: string;
}

export const SentenceCheckBadge: React.FC<SentenceCheckBadgeProps> = ({
  targetSentence,
  loading,
  result,
  error,
}) => {
  const [showGuide, setShowGuide] = useState(true);

  if (loading) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-300">
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        <span>AI đang nghe bản ghi âm, phân tích nối âm, âm câm và chấm Đạt / Chưa đạt...</span>
      </div>
    );
  }

  if (!result && !error) return null;

  const hasDeepCoaching = Boolean(
    result &&
      (result.fullSentenceIpa ||
        result.rhythmAndStressVi ||
        (result.wordGuides && result.wordGuides.length > 0) ||
        (result.linkingSounds && result.linkingSounds.length > 0) ||
        (result.silentOrReducedSounds && result.silentOrReducedSounds.length > 0) ||
        (result.knowledgeNotes && result.knowledgeNotes.length > 0))
  );

  return (
    <div className="mt-3 space-y-2.5">
      {error && (
        <div className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          {error}
        </div>
      )}

      {result && (
        <div
          className={`rounded-2xl border p-4 text-xs ${
            result.passed
              ? 'border-emerald-300 bg-emerald-50/80 dark:border-emerald-800/70 dark:bg-emerald-950/25'
              : 'border-rose-300 bg-rose-50/80 dark:border-rose-800/70 dark:bg-rose-950/25'
          }`}
        >
          {/* Verdict Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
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

            {targetSentence && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakEnglish(targetSentence, 'en-US', 0.72)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300"
                >
                  <Volume2 className="h-3 w-3" /> Nghe chậm
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglish(targetSentence, 'en-US', 0.95)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-sm hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Volume2 className="h-3 w-3" /> Nghe chuẩn
                </button>
              </div>
            )}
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
                <button
                  key={i}
                  type="button"
                  onClick={() => speakEnglish(w, 'en-US', 0.82)}
                  title="Bấm nghe phát âm từ này"
                  className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 font-bold text-rose-800 hover:bg-rose-200 dark:bg-rose-500/25 dark:text-rose-200"
                >
                  <span>{w}</span>
                  <Volume2 className="h-3 w-3 opacity-80" />
                </button>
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

          {/* Deep Pronunciation & Knowledge Breakdown */}
          {hasDeepCoaching && (
            <div className="mt-3.5 rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 dark:border-slate-700/80 dark:bg-slate-900/80">
              <button
                type="button"
                onClick={() => setShowGuide((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                  <BookOpen className="h-4 w-4" />
                  Hướng dẫn đọc chi tiết (IPA, nối âm, âm câm &amp; kiến thức ôn tập)
                </span>
                {showGuide ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showGuide && (
                <div className="mt-3 space-y-3.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {/* Full IPA + Stress & Rhythm */}
                  {(result.fullSentenceIpa || result.rhythmAndStressVi) && (
                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                      {result.fullSentenceIpa && (
                        <div className="flex items-start gap-2">
                          <AudioLines className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              Phiên âm IPA (American English)
                            </div>
                            <div className="mt-0.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                              {result.fullSentenceIpa}
                            </div>
                          </div>
                        </div>
                      )}
                      {result.rhythmAndStressVi && (
                        <div className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                          <strong className="text-slate-900 dark:text-white">
                            Nhịp điệu &amp; Trọng âm:
                          </strong>{' '}
                          {result.rhythmAndStressVi}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Word-by-word Guide */}
                  {result.wordGuides && result.wordGuides.length > 0 && (
                    <div>
                      <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cách đọc từng từ quan trọng (bấm vào từ để nghe giọng Mỹ)
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {result.wordGuides.map((wg, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => speakEnglish(wg.word, 'en-US', 0.82)}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-left transition hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800/50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-baseline gap-1.5">
                                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                  {wg.word}
                                </span>
                                {wg.ipa && (
                                  <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                                    {wg.ipa}
                                  </span>
                                )}
                              </div>
                              <Volume2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                            </div>
                            {wg.easyReadVi && (
                              <div className="mt-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                                Đọc gần âm: {wg.easyReadVi}
                              </div>
                            )}
                            {wg.tipVi && (
                              <div className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                                {wg.tipVi}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linking Sounds */}
                  {result.linkingSounds && result.linkingSounds.length > 0 && (
                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        <Link2 className="h-3.5 w-3.5" />
                        Cách đọc nối âm &amp; biến âm tự nhiên
                      </div>
                      <div className="space-y-2">
                        {result.linkingSounds.map((lk, idx) => (
                          <div
                            key={idx}
                            className="flex items-start justify-between gap-2 rounded-xl border border-violet-200/70 bg-violet-50/60 p-2.5 dark:border-violet-900/50 dark:bg-violet-950/25"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-extrabold text-violet-900 dark:text-violet-200">
                                  “{lk.phrase}”
                                </span>
                                {lk.linkedSound && (
                                  <span className="rounded-md bg-violet-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-violet-800 dark:bg-violet-500/25 dark:text-violet-200">
                                    → {lk.linkedSound}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                                {lk.explanationVi}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakEnglish(lk.phrase, 'en-US', 0.85)}
                              className="shrink-0 rounded-lg p-1.5 text-violet-600 hover:bg-violet-100 dark:text-violet-300 dark:hover:bg-violet-900/50"
                              title="Nghe cụm nối âm này"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Silent or Reduced Sounds */}
                  {result.silentOrReducedSounds && result.silentOrReducedSounds.length > 0 && (
                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <VolumeX className="h-3.5 w-3.5" />
                        Âm câm &amp; Âm đọc lướt / Âm cuối cần lưu ý
                      </div>
                      <div className="space-y-2">
                        {result.silentOrReducedSounds.map((sl, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/25"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-extrabold text-slate-900 dark:text-white">
                                {sl.word}
                              </span>
                              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/25 dark:text-amber-200">
                                {sl.silentPart}
                              </span>
                            </div>
                            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-200">
                              {sl.explanationVi}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Grammar & Usage Knowledge Notes */}
                  {result.knowledgeNotes && result.knowledgeNotes.length > 0 && (
                    <div>
                      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        <BookOpen className="h-3.5 w-3.5" />
                        Kiến thức Ngữ pháp &amp; Mẫu câu ôn tập thêm
                      </div>
                      <div className="space-y-1.5">
                        {result.knowledgeNotes.map((kn, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3 py-2 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                          >
                            <span className="font-extrabold text-emerald-800 dark:text-emerald-300">
                              {kn.item}:{' '}
                            </span>
                            <span className="leading-relaxed text-slate-700 dark:text-slate-200">
                              {kn.explanationVi}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="pt-1">
                    <Link
                      to="/knowledge?tab=pronunciation"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Ôn trọn bộ bảng Trọng âm câu, 4 Quy tắc Nối âm, Âm câm &amp; Nuốt âm
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {!result.passed && (
            <div className="mt-2.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              💡 Bấm <strong>Làm lại</strong>, đọc theo hướng dẫn nối âm/âm câm ở trên rồi ghi âm lại để đạt nhé!
            </div>
          )}
        </div>
      )}
    </div>
  );
};
