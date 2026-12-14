import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  HelpCircle,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { VocabWord } from '../data/vocabulary';
import { useApp } from '../context/AppContext';
import { speakEnglish } from '../lib/speech';
import { normalizeAnswer } from '../lib/answerCheck';
import {
  buildOfflineClozeForWord,
  ClozeQuestionItem,
  generateClozeDeckForChunk,
  loadClozeHistory,
  recordClozeHistory,
} from '../lib/vocabCloze';

export type ReviewTestFormat = 'multiple_choice' | 'type_word' | 'context_cloze';
type McSubMode = 'en_to_vi' | 'vi_to_en' | 'listen_to_en';

export const REVIEW_CHUNK_SIZE = 50;

interface VocabReviewSessionProps {
  words: VocabWord[];
  allVocabWords: VocabWord[];
  format: ReviewTestFormat;
  useAiCloze: boolean;
  accent: 'en-US' | 'en-GB';
  scopeLabel: string;
  onBackToSetup: () => void;
}

interface ChunkSummary {
  score: number;
  total: number;
  wrongWords: VocabWord[];
}

function shuffleArray<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMaskHint(answer: string): string {
  return answer
    .split(' ')
    .map((part) => {
      if (part.length <= 2) return `${part[0] || ''}_`;
      return `${part[0]}${' _'.repeat(part.length - 2)} ${part[part.length - 1]}`;
    })
    .join('   ');
}

export const VocabReviewSession: React.FC<VocabReviewSessionProps> = ({
  words,
  allVocabWords,
  format,
  useAiCloze,
  accent,
  scopeLabel,
  onBackToSetup,
}) => {
  const { geminiSettings, activeGeminiModel, isOnline } = useApp();

  // Xáo trộn toàn bộ từ 1 lần cho mỗi phiên rồi chia thành từng phần 50 câu
  const [sessionSeed, setSessionSeed] = useState(0);
  const shuffledSessionWords = useMemo(() => shuffleArray(words), [words, sessionSeed]);

  const chunks = useMemo(() => {
    const result: VocabWord[][] = [];
    for (let i = 0; i < shuffledSessionWords.length; i += REVIEW_CHUNK_SIZE) {
      result.push(shuffledSessionWords.slice(i, i + REVIEW_CHUNK_SIZE));
    }
    return result;
  }, [shuffledSessionWords]);

  const [chunkIdx, setChunkIdx] = useState(0);
  const [chunkSummaries, setChunkSummaries] = useState<Record<number, ChunkSummary>>({});

  // Chế độ dò lại riêng các từ làm sai (null = đang dò phần chính)
  const [retryWrongList, setRetryWrongList] = useState<VocabWord[] | null>(null);

  // Trạng thái trong lượt làm bài hiện tại
  const [mcSubMode, setMcSubMode] = useState<McSubMode>('en_to_vi');
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [chunkFinished, setChunkFinished] = useState(false);

  // Input & feedback cho từng câu
  const [selectedMcId, setSelectedMcId] = useState<string | null>(null);
  const [typedValue, setTypedValue] = useState('');
  const [checkedState, setCheckedState] = useState<{
    checked: boolean;
    isCorrect: boolean;
  }>({ checked: false, isCorrect: false });
  const [showLetterHint, setShowLetterHint] = useState(false);
  const [showMeaningHint, setShowMeaningHint] = useState(false);

  // Trạng thái cho chế độ Nâng cao (điền từ vào câu tiếng Anh)
  const [clozeItems, setClozeItems] = useState<ClozeQuestionItem[]>([]);
  const [clozeLoading, setClozeLoading] = useState(false);
  const [clozeProgress, setClozeProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [clozeNotice, setClozeNotice] = useState<string | null>(null);
  const [clozeRegenSeed, setClozeRegenSeed] = useState(0);
  const clozeRequestIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeWords = useMemo(
    () => (retryWrongList && retryWrongList.length > 0 ? retryWrongList : chunks[chunkIdx] || []),
    [retryWrongList, chunks, chunkIdx]
  );

  // Tạo phương án trắc nghiệm (4 đáp án) ổn định cho từng câu trong phần hiện tại
  const mcOptionsByWordId = useMemo(() => {
    if (format !== 'multiple_choice') return new Map<string, VocabWord[]>();
    const pool = allVocabWords.length >= 4 ? allVocabWords : words;
    const map = new Map<string, VocabWord[]>();
    for (const target of activeWords) {
      const distractors = shuffleArray(pool.filter((w) => w.id !== target.id)).slice(0, 3);
      map.set(target.id, shuffleArray([target, ...distractors]));
    }
    return map;
  }, [format, activeWords, allVocabWords, words, mcSubMode]);

  // Nạp bộ câu điền vào ô trống (không trùng lặp) khi ở chế độ Nâng cao
  useEffect(() => {
    if (format !== 'context_cloze' || activeWords.length === 0) return;

    const reqId = ++clozeRequestIdRef.current;
    let cancelled = false;

    const run = async () => {
      setClozeLoading(true);
      setClozeNotice(null);
      setClozeProgress({ done: 0, total: activeWords.length });

      const { items, aiCount, aiError } = await generateClozeDeckForChunk({
        words: activeWords,
        useAi: useAiCloze,
        apiKey: geminiSettings.apiKey,
        model: activeGeminiModel,
        isOnline,
        onProgress: (done, total) => {
          if (!cancelled && reqId === clozeRequestIdRef.current) {
            setClozeProgress({ done, total });
          }
        },
      });

      if (cancelled || reqId !== clozeRequestIdRef.current) return;

      setClozeItems(items);
      if (aiError) {
        setClozeNotice(`${aiError} (${items.length} câu ngữ cảnh không trùng lặp đã sẵn sàng)`);
      } else if (aiCount > 0) {
        setClozeNotice(`Gemini AI đã tạo mới ${aiCount}/${items.length} câu ngữ cảnh không trùng lặp.`);
      } else if (useAiCloze && !geminiSettings.apiKey.trim()) {
        setClozeNotice(
          'Chưa có Gemini API Key nên đang dùng bộ sinh câu đa mẫu Offline (tự xoay vòng tránh trùng).'
        );
      } else if (useAiCloze && !isOnline) {
        setClozeNotice('Đang ngoại tuyến (Offline) — đang dùng bộ sinh câu đa mẫu không trùng lặp.');
      }
      setClozeLoading(false);
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [
    format,
    activeWords,
    useAiCloze,
    geminiSettings.apiKey,
    activeGeminiModel,
    isOnline,
    clozeRegenSeed,
  ]);

  // Tự focus vào ô nhập khi chuyển câu ở chế độ gõ từ / điền câu
  useEffect(() => {
    if (
      (format === 'type_word' || format === 'context_cloze') &&
      !chunkFinished &&
      !clozeLoading &&
      !checkedState.checked
    ) {
      inputRef.current?.focus();
    }
  }, [format, qIdx, chunkFinished, clozeLoading, checkedState.checked]);

  const resetQuestionInputs = () => {
    setSelectedMcId(null);
    setTypedValue('');
    setCheckedState({ checked: false, isCorrect: false });
    setShowLetterHint(false);
    setShowMeaningHint(false);
  };

  const startChunk = (targetIdx: number, customRetryWords: VocabWord[] | null = null) => {
    setRetryWrongList(customRetryWords);
    if (customRetryWords === null) {
      setChunkIdx(targetIdx);
    }
    setQIdx(0);
    setScore(0);
    setWrongWords([]);
    setChunkFinished(false);
    resetQuestionInputs();
  };

  const handleRestartWholeSession = () => {
    setChunkSummaries({});
    setRetryWrongList(null);
    setChunkIdx(0);
    setQIdx(0);
    setScore(0);
    setWrongWords([]);
    setChunkFinished(false);
    resetQuestionInputs();
    setSessionSeed((s) => s + 1);
  };

  const handleSkipAiToOfflineNow = () => {
    clozeRequestIdRef.current++;
    const history = loadClozeHistory();
    const items = activeWords.map((w) => buildOfflineClozeForWord(w, history));
    recordClozeHistory(items.map((it) => ({ wordId: it.word.id, sentence: it.sentenceWithBlank })));
    setClozeItems(items);
    setClozeNotice('Đã chuyển nhanh sang bộ câu ngữ cảnh Offline (tự tránh trùng lặp).');
    setClozeLoading(false);
  };

  const currentWord = activeWords[qIdx];
  const currentCloze = format === 'context_cloze' ? clozeItems[qIdx] : undefined;

  const finishActiveRound = (finalScore: number, finalWrongs: VocabWord[]) => {
    setChunkFinished(true);
    if (!retryWrongList) {
      setChunkSummaries((prev) => ({
        ...prev,
        [chunkIdx]: {
          score: finalScore,
          total: activeWords.length,
          wrongWords: finalWrongs,
        },
      }));
    }
  };

  const handleSelectMc = (optId: string) => {
    if (selectedMcId || !currentWord) return;
    setSelectedMcId(optId);
    const isCorrect = optId === currentWord.id;
    if (isCorrect) {
      setScore((s) => s + 1);
    } else {
      setWrongWords((prev) =>
        prev.some((w) => w.id === currentWord.id) ? prev : [...prev, currentWord]
      );
    }
  };

  const handleCheckTypedAnswer = (skipAsWrong = false) => {
    if (checkedState.checked || !currentWord) return;
    const normalizedUser = normalizeAnswer(typedValue);
    let isCorrect = false;

    if (!skipAsWrong && normalizedUser) {
      if (format === 'type_word') {
        isCorrect = normalizedUser === normalizeAnswer(currentWord.word);
      } else if (format === 'context_cloze' && currentCloze) {
        isCorrect = currentCloze.acceptableAnswers.some(
          (ans) => normalizeAnswer(ans) === normalizedUser
        );
      }
    }

    setCheckedState({ checked: true, isCorrect });
    if (isCorrect) {
      setScore((s) => s + 1);
    } else {
      setWrongWords((prev) =>
        prev.some((w) => w.id === currentWord.id) ? prev : [...prev, currentWord]
      );
    }
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 >= activeWords.length) {
      finishActiveRound(score, wrongWords);
    } else {
      setQIdx((i) => i + 1);
      resetQuestionInputs();
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (!checkedState.checked) {
      if (typedValue.trim()) {
        handleCheckTypedAnswer(false);
      }
    } else {
      handleNextQuestion();
    }
  };

  // Tổng hợp điểm toàn phiên (khi hoàn tất nhiều phần)
  const completedChunksCount = Object.keys(chunkSummaries).length;
  const allChunksCompleted = chunks.length > 0 && completedChunksCount >= chunks.length;
  const sessionTotals = useMemo(() => {
    let sumScore = 0;
    let sumTotal = 0;
    const allWrongsMap = new Map<string, VocabWord>();
    for (const summary of Object.values(chunkSummaries)) {
      sumScore += summary.score;
      sumTotal += summary.total;
      for (const w of summary.wrongWords) {
        allWrongsMap.set(w.id, w);
      }
    }
    return {
      score: sumScore,
      total: sumTotal,
      wrongWords: Array.from(allWrongsMap.values()),
    };
  }, [chunkSummaries]);

  const formatMeta = {
    multiple_choice: {
      title: 'Dò Trắc Nghiệm',
      badge: '4 phương án',
    },
    type_word: {
      title: 'Dò Điền Từ (Việt → Anh)',
      badge: 'Gõ từ tiếng Anh',
    },
    context_cloze: {
      title: 'Nâng Cao: Điền Từ Vào Câu Tiếng Anh',
      badge: 'Câu mới không trùng lặp',
    },
  }[format];

  const isAnswered =
    format === 'multiple_choice' ? Boolean(selectedMcId) : checkedState.checked;

  return (
    <div className="space-y-4">
      {/* Top Session Header & Chunk Stepper */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToSetup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Đổi hình thức / Chọn lại ngày
          </button>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              {formatMeta.title}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {scopeLabel} • {words.length} từ
            </span>
          </div>
        </div>

        {/* Multi-Chunk Bar (e.g., 200 words -> 4 parts x 50 questions) */}
        {chunks.length > 1 && (
          <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Chia thành <strong>{chunks.length} phần</strong> (tối đa {REVIEW_CHUNK_SIZE} câu/phần) — Đã xong{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {completedChunksCount}/{chunks.length} phần
                </strong>
              </span>
              {sessionTotals.total > 0 && (
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  Tổng điểm đã chấm: {sessionTotals.score}/{sessionTotals.total}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {chunks.map((c, idx) => {
                const summary = chunkSummaries[idx];
                const isCurrent = !retryWrongList && idx === chunkIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => startChunk(idx, null)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      isCurrent
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : summary
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {summary && <CheckCircle2 className="h-3.5 w-3.5" />}
                    <span>
                      Phần {idx + 1}/{chunks.length}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-500 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {summary ? `${summary.score}/${summary.total}` : `${c.length} câu`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {retryWrongList && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            <span>Đang dò lại riêng {retryWrongList.length} từ làm sai</span>
            <button
              type="button"
              onClick={() => startChunk(chunkIdx, null)}
              className="underline hover:opacity-80"
            >
              Quay về Phần {chunkIdx + 1}
            </button>
          </div>
        )}
      </div>

      {/* Loading State for AI Cloze Generation */}
      {format === 'context_cloze' && clozeLoading && (
        <div className="mx-auto max-w-xl rounded-3xl border border-indigo-200 bg-white p-8 text-center shadow-sm dark:border-indigo-900/60 dark:bg-slate-900">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-indigo-600 dark:text-indigo-400" />
          <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
            Đang tạo {activeWords.length} câu tiếng Anh mới không trùng lặp...
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Gemini AI đang đặt câu ngữ cảnh mới hoàn toàn cho Phần {chunkIdx + 1}/{chunks.length} (tiến độ:{' '}
            <strong>
              {clozeProgress.done}/{clozeProgress.total}
            </strong>{' '}
            từ).
          </p>
          <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${Math.max(8, Math.round((clozeProgress.done / Math.max(clozeProgress.total, 1)) * 100))}%`,
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleSkipAiToOfflineNow}
            className="mt-5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Dùng ngay bộ câu đa mẫu Offline (tức thì)
          </button>
        </div>
      )}

      {/* Finished Chunk / Session Summary */}
      {!clozeLoading && chunkFinished && (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
              <Trophy className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              {retryWrongList
                ? 'Hoàn thành lượt dò lại từ sai!'
                : chunks.length > 1
                  ? `Hoàn thành Phần ${chunkIdx + 1}/${chunks.length}!`
                  : 'Hoàn thành bài dò từ vựng!'}
            </h3>
            <div className="mt-2 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {score}/{activeWords.length} ({Math.round((score / Math.max(activeWords.length, 1)) * 100)}%)
            </div>

            {!retryWrongList && chunks.length > 1 && allChunksCompleted && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Tổng kết cả {chunks.length} phần: {sessionTotals.score}/{sessionTotals.total} câu đúng (
                {Math.round((sessionTotals.score / Math.max(sessionTotals.total, 1)) * 100)}%)
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {/* Nút nổi bật chuyển ngay sang Phần 50 câu tiếp theo */}
              {!retryWrongList && chunkIdx + 1 < chunks.length && (
                <button
                  type="button"
                  onClick={() => startChunk(chunkIdx + 1, null)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  Tiếp tục Phần {chunkIdx + 2}/{chunks.length} ({chunks[chunkIdx + 1].length} câu tiếp theo)
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              {wrongWords.length > 0 && (
                <button
                  type="button"
                  onClick={() => startChunk(chunkIdx, wrongWords)}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  Dò lại {wrongWords.length} từ làm sai
                </button>
              )}

              {allChunksCompleted && sessionTotals.wrongWords.length > wrongWords.length && (
                <button
                  type="button"
                  onClick={() => startChunk(0, sessionTotals.wrongWords)}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  Dò lại tất cả {sessionTotals.wrongWords.length} từ sai cả phiên
                </button>
              )}

              <button
                type="button"
                onClick={handleRestartWholeSession}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
              >
                <RefreshCw className="h-4 w-4" />
                {format === 'context_cloze'
                  ? 'Lượt mới (tạo câu khác không trùng)'
                  : 'Xáo trộn làm lượt mới'}
              </button>
            </div>
          </div>

          {wrongWords.length > 0 && (
            <div className="rounded-3xl border border-rose-200 bg-white p-5 shadow-sm dark:border-rose-900/50 dark:bg-slate-900">
              <h4 className="text-sm font-bold text-rose-700 dark:text-rose-400">
                Danh sách {wrongWords.length} từ cần ôn lại:
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {wrongWords.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-rose-50/70 px-3.5 py-2.5 text-xs dark:bg-rose-950/30"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {w.word}
                      </span>{' '}
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">{w.ipa}</span>
                      <div className="mt-0.5 truncate font-medium text-emerald-700 dark:text-emerald-400">
                        {w.meaning}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(w.word, accent)}
                      className="shrink-0 rounded-lg p-2 text-indigo-600 hover:bg-white dark:text-indigo-400 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Question View */}
      {!clozeLoading && !chunkFinished && currentWord && (
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Sub-controls + Progress */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {format === 'multiple_choice' ? (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'en_to_vi', label: 'Anh → Việt' },
                    { id: 'vi_to_en', label: 'Việt → Anh' },
                    { id: 'listen_to_en', label: 'Nghe → Chọn từ' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMcSubMode(m.id);
                      resetQuestionInputs();
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      mcSubMode === m.id
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            ) : format === 'context_cloze' ? (
              <button
                type="button"
                onClick={() => {
                  resetQuestionInputs();
                  setQIdx(0);
                  setScore(0);
                  setWrongWords([]);
                  setClozeRegenSeed((s) => s + 1);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Tạo bộ câu mới khác (tránh trùng)
              </button>
            ) : (
              <span className="text-xs font-semibold text-slate-500">
                Gõ từ tiếng Anh tương ứng (nhấn Enter để chấm nhanh)
              </span>
            )}

            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              {!retryWrongList && chunks.length > 1 ? `Phần ${chunkIdx + 1}/${chunks.length} • ` : ''}
              Câu {qIdx + 1}/{activeWords.length} • Đúng: {score}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{
                width: `${((qIdx + (isAnswered ? 1 : 0)) / Math.max(activeWords.length, 1)) * 100}%`,
              }}
            />
          </div>

          {format === 'context_cloze' && clozeNotice && (
            <div className="flex items-center gap-2 rounded-2xl bg-indigo-50/70 px-3.5 py-2 text-xs text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{clozeNotice}</span>
            </div>
          )}

          {/* Main Question Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {/* ===== FORMAT 1: MULTIPLE CHOICE ===== */}
            {format === 'multiple_choice' && (
              <>
                <div className="text-center">
                  {mcSubMode === 'en_to_vi' && (
                    <>
                      <div className="text-xs font-semibold uppercase text-slate-400">
                        Chọn nghĩa tiếng Việt đúng
                      </div>
                      <div className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                        {currentWord.word}
                      </div>
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400">
                          {currentWord.ipa}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakEnglish(currentWord.word, accent)}
                          className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}

                  {mcSubMode === 'vi_to_en' && (
                    <>
                      <div className="text-xs font-semibold uppercase text-slate-400">
                        Chọn từ tiếng Anh tương ứng
                      </div>
                      <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                        {currentWord.meaning}
                      </div>
                      <span className="mt-1.5 inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800">
                        Từ loại: {currentWord.pos} • {currentWord.level}
                      </span>
                    </>
                  )}

                  {mcSubMode === 'listen_to_en' && (
                    <>
                      <div className="text-xs font-semibold uppercase text-slate-400">
                        Bấm loa nghe phát âm và chọn đúng từ
                      </div>
                      <button
                        type="button"
                        onClick={() => speakEnglish(currentWord.word, accent)}
                        className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700"
                      >
                        <Volume2 className="h-5 w-5" />
                        Nghe phát âm ({accent === 'en-US' ? 'US' : 'UK'})
                      </button>
                    </>
                  )}
                </div>

                <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(mcOptionsByWordId.get(currentWord.id) || []).map((opt) => {
                    const isChosen = selectedMcId === opt.id;
                    const isCorrect = opt.id === currentWord.id;
                    let cls =
                      'border-slate-200 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/50';
                    if (selectedMcId) {
                      if (isCorrect) {
                        cls =
                          'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200';
                      } else if (isChosen) {
                        cls =
                          'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200';
                      }
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={Boolean(selectedMcId)}
                        onClick={() => handleSelectMc(opt.id)}
                        className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${cls}`}
                      >
                        <span>{mcSubMode === 'en_to_vi' ? opt.meaning : opt.word}</span>
                        {selectedMcId && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {selectedMcId && isChosen && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ===== FORMAT 2: TYPE ENGLISH WORD FROM VIETNAMESE ===== */}
            {format === 'type_word' && (
              <div className="space-y-5">
                <div className="text-center">
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Điền từ tiếng Anh tương ứng với nghĩa tiếng Việt
                  </div>
                  <div className="mt-2.5 text-2xl font-extrabold text-slate-900 sm:text-3xl dark:text-white">
                    {currentWord.meaning}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      Loại từ: {currentWord.pos}
                    </span>
                    <span className="rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                      {currentWord.level}
                    </span>
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {currentWord.word.length} ký tự
                    </span>
                  </div>
                </div>

                {/* Hint pills before checking */}
                {!checkedState.checked && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowLetterHint((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showLetterHint ? 'Ẩn gợi ý chữ cái' : 'Gợi ý chữ cái'}
                    </button>
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentWord.word, accent)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
                      Nghe gợi ý phát âm
                    </button>
                  </div>
                )}

                {showLetterHint && !checkedState.checked && (
                  <div className="rounded-xl bg-amber-50/80 px-4 py-2 text-center font-mono text-sm font-bold tracking-wider text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    {buildMaskHint(currentWord.word)}
                  </div>
                )}

                {/* Input & Submit */}
                <div className="space-y-2.5">
                  <input
                    ref={inputRef}
                    type="text"
                    value={typedValue}
                    readOnly={checkedState.checked}
                    onChange={(e) => {
                      if (!checkedState.checked) setTypedValue(e.target.value);
                    }}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Gõ từ tiếng Anh vào đây..."
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className={`w-full rounded-2xl border px-4 py-3.5 text-center text-lg font-bold outline-none transition ${
                      checkedState.checked
                        ? checkedState.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'
                          : 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-slate-300 bg-slate-50/70 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  />

                  {!checkedState.checked && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={!typedValue.trim()}
                        onClick={() => handleCheckTypedAnswer(false)}
                        className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
                      >
                        Kiểm tra (Enter)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCheckTypedAnswer(true)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Không nhớ / Xem đáp án
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== FORMAT 3: ADVANCED CONTEXT CLOZE (FILL IN ENGLISH SENTENCE) ===== */}
            {format === 'context_cloze' && currentCloze && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-700 dark:bg-purple-500/20 dark:text-purple-300">
                    <Sparkles className="h-3 w-3" />
                    {currentCloze.source === 'ai'
                      ? 'Câu mới tạo bởi Gemini AI'
                      : 'Câu ngữ cảnh đa mẫu (không lặp)'}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Từ loại: {currentWord.pos} • {currentWord.level}
                  </span>
                </div>

                {/* English sentence with highlighted blank */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 text-center dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl dark:text-white">
                    {currentCloze.sentenceWithBlank.split('_____').map((part, i, arr) => (
                      <React.Fragment key={i}>
                        {part}
                        {i < arr.length - 1 && (
                          <span className="mx-1 inline-block min-w-[96px] rounded-lg border-b-2 border-indigo-500 bg-indigo-50 px-2.5 py-0.5 font-mono text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            {checkedState.checked ? currentCloze.expectedAnswer : '_____'}
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </p>
                  {currentCloze.vietnameseHint && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      💡 <strong>Ngữ cảnh:</strong> {currentCloze.vietnameseHint}
                    </p>
                  )}
                </div>

                {/* Hints before checking */}
                {!checkedState.checked && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMeaningHint((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showMeaningHint ? 'Ẩn nghĩa từ khóa' : 'Gợi ý nghĩa từ khóa'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLetterHint((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      {showLetterHint ? 'Ẩn chữ cái đầu' : 'Gợi ý chữ cái'}
                    </button>
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentWord.word, accent)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
                      Nghe từ cần điền
                    </button>
                  </div>
                )}

                {(showMeaningHint || showLetterHint) && !checkedState.checked && (
                  <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl bg-amber-50/70 px-4 py-2 text-xs dark:bg-amber-950/30">
                    {showMeaningHint && (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Nghĩa từ gốc: <strong>{currentWord.meaning}</strong>
                      </span>
                    )}
                    {showLetterHint && (
                      <span className="font-mono font-bold tracking-wider text-amber-800 dark:text-amber-300">
                        {buildMaskHint(currentCloze.expectedAnswer)}
                      </span>
                    )}
                  </div>
                )}

                {/* Input & Submit */}
                <div className="space-y-2.5">
                  <input
                    ref={inputRef}
                    type="text"
                    value={typedValue}
                    readOnly={checkedState.checked}
                    onChange={(e) => {
                      if (!checkedState.checked) setTypedValue(e.target.value);
                    }}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Điền từ tiếng Anh đúng vào ô trống..."
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    className={`w-full rounded-2xl border px-4 py-3.5 text-center text-lg font-bold outline-none transition ${
                      checkedState.checked
                        ? checkedState.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'
                          : 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'border-slate-300 bg-slate-50/70 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  />

                  {!checkedState.checked && (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={!typedValue.trim()}
                        onClick={() => handleCheckTypedAnswer(false)}
                        className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
                      >
                        Kiểm tra (Enter)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCheckTypedAnswer(true)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem đáp án
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== UNIFIED POST-ANSWER FEEDBACK & NEXT BUTTON ===== */}
            {isAnswered && (
              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div
                  className={`flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${
                    (format === 'multiple_choice'
                      ? selectedMcId === currentWord.id
                      : checkedState.isCorrect)
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                      : 'bg-rose-50/80 dark:bg-rose-950/30'
                  }`}
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {(format === 'multiple_choice'
                        ? selectedMcId === currentWord.id
                        : checkedState.isCorrect) ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" /> Chính xác!
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700 dark:text-rose-400">
                          <XCircle className="h-4 w-4" /> Chưa đúng — Đáp án:{' '}
                          <strong className="text-sm underline">
                            {format === 'context_cloze' && currentCloze
                              ? currentCloze.expectedAnswer
                              : currentWord.word}
                          </strong>
                        </span>
                      )}
                    </div>

                    <div className="text-slate-700 dark:text-slate-200">
                      <strong className="text-sm">{currentWord.word}</strong>{' '}
                      <span className="font-mono text-indigo-600 dark:text-indigo-400">
                        {currentWord.ipa}
                      </span>{' '}
                      ({currentWord.pos}) —{' '}
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {currentWord.meaning}
                      </span>
                    </div>

                    {format === 'context_cloze' && currentCloze ? (
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                        <span>{currentCloze.fullSentence}</span>
                        <button
                          type="button"
                          onClick={() => speakEnglish(currentCloze.fullSentence, accent)}
                          title="Nghe đọc cả câu"
                          className="shrink-0 rounded-md p-1 text-indigo-600 hover:bg-white dark:text-indigo-400"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      currentWord.exampleEn && (
                        <div className="text-slate-500 dark:text-slate-400">
                          {currentWord.exampleEn}
                          {currentWord.exampleVi ? ` — ${currentWord.exampleVi}` : ''}
                        </div>
                      )
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakEnglish(currentWord.word, accent)}
                      title="Nghe phát âm từ"
                      className="rounded-xl border border-slate-200 bg-white p-2.5 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      {qIdx + 1 >= activeWords.length
                        ? 'Xem kết quả phần này'
                        : 'Câu tiếp theo →'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
