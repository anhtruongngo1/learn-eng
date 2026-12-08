import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Lightbulb,
  Volume2,
  Loader2,
  Trophy,
  Send,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isAnswerCorrect, QUESTION_TYPE_LABELS } from '../lib/answerCheck';
import { explainAnswerWithGemini } from '../lib/gemini';
import { speakEnglish } from '../lib/speech';
import { Question } from '../types';

export const PracticePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { exerciseSets, recordAttempt, geminiSettings, activeGeminiModel, isOnline } = useApp();

  const exerciseSet = useMemo(() => exerciseSets.find((s) => s.id === id), [exerciseSets, id]);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  // For sentence_reorder: track selected word indices per question
  const [reorderIndices, setReorderIndices] = useState<Record<string, number[]>>({});
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  // Pagination for large sets (> 50 questions)
  const PAGE_SIZE = 25;
  const [currentPage, setCurrentPage] = useState(1);
  const [showAll, setShowAll] = useState(false);

  // AI deep explanation state per question
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});
  const [aiErrors, setAiErrors] = useState<Record<string, string>>({});

  if (!exerciseSet) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold">Không tìm thấy bộ bài tập</h2>
        <p className="mt-1 text-sm text-slate-500">
          Bộ bài tập này có thể đã bị xóa hoặc đường dẫn không hợp lệ.
        </p>
        <Link
          to="/exercises"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại kho bài tập
        </Link>
      </div>
    );
  }

  const totalQuestions = exerciseSet.questions.length;
  const answeredCount = exerciseSet.questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
  const usePagination = totalQuestions > 50 && !showAll;
  const totalPages = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = usePagination ? (safePage - 1) * PAGE_SIZE : 0;
  const endIndex = usePagination ? Math.min(startIndex + PAGE_SIZE, totalQuestions) : totalQuestions;

  const setAnswer = (questionId: string, value: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleToggleWordChip = (q: Question, wordIndex: number) => {
    if (submitted) return;
    const current = reorderIndices[q.id] || [];
    const exists = current.includes(wordIndex);
    const next = exists ? current.filter((i) => i !== wordIndex) : [...current, wordIndex];
    setReorderIndices((prev) => ({ ...prev, [q.id]: next }));
    const assembled = next.map((i) => q.options?.[i] || '').join(' ');
    setAnswers((prev) => ({ ...prev, [q.id]: assembled }));
  };

  const handleResetReorder = (questionId: string) => {
    if (submitted) return;
    setReorderIndices((prev) => ({ ...prev, [questionId]: [] }));
    setAnswers((prev) => ({ ...prev, [questionId]: '' }));
  };

  const results = useMemo(() => {
    return exerciseSet.questions.map((q) => {
      const userAns = answers[q.id] || '';
      const correct = isAnswerCorrect(q, userAns);
      return { question: q, userAns, correct };
    });
  }, [exerciseSet, answers]);

  const score = results.filter((r) => r.correct).length;
  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  const handleSubmit = async () => {
    setSubmitted(true);
    await recordAttempt({
      id: crypto.randomUUID ? crypto.randomUUID() : `att-${Date.now()}`,
      exerciseSetId: exerciseSet.id,
      exerciseSetTitle: exerciseSet.title,
      score,
      total: totalQuestions,
      answers,
      completedAt: new Date().toISOString(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetry = () => {
    setAnswers({});
    setReorderIndices({});
    setShownHints({});
    setSubmitted(false);
    setAiExplanations({});
    setAiErrors({});
    setCurrentPage(1);
  };

  const goToPage = (page: number) => {
    const next = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAiExplain = async (q: Question, userAnswer: string, correct: boolean) => {
    if (!isOnline) {
      setAiErrors((prev) => ({
        ...prev,
        [q.id]: 'Bạn đang ngoại tuyến (Offline). Cần kết nối mạng để hỏi Gemini AI.',
      }));
      return;
    }
    if (!geminiSettings.apiKey.trim()) {
      setAiErrors((prev) => ({
        ...prev,
        [q.id]: 'Bạn chưa nhập Gemini API Key. Hãy vào mục Cài đặt để thêm key.',
      }));
      return;
    }

    setAiLoading((prev) => ({ ...prev, [q.id]: true }));
    setAiErrors((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const text = await explainAnswerWithGemini({
        apiKey: geminiSettings.apiKey,
        model: activeGeminiModel,
        question: q,
        userAnswer,
        isCorrect: correct,
      });
      setAiExplanations((prev) => ({ ...prev, [q.id]: text }));
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Không thể lấy giải thích từ Gemini.',
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/exercises"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Kho bài tập
        </Link>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
            {exerciseSet.topic}
          </span>
          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
            {exerciseSet.level}
          </span>
        </div>
      </div>

      {/* Title & Progress */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{exerciseSet.title}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{exerciseSet.description}</p>

        {!submitted ? (
          <div className="mt-4">
            <div className="flex justify-between text-xs font-semibold text-slate-500">
              <span>
                Đã trả lời: {answeredCount}/{totalQuestions} câu
              </span>
              <span>{Math.round((answeredCount / Math.max(totalQuestions, 1)) * 100)}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${(answeredCount / Math.max(totalQuestions, 1)) * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 p-5 text-white sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                <Trophy className="h-7 w-7 text-amber-300" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
                  Kết quả bài làm
                </div>
                <div className="text-2xl font-extrabold">
                  {score}/{totalQuestions} câu đúng ({percentage}%)
                </div>
                <div className="text-xs text-indigo-100">
                  {percentage >= 80
                    ? 'Xuất sắc! Bạn nắm rất chắc chủ điểm này.'
                    : percentage >= 50
                      ? 'Khá tốt! Xem lại các câu sai và dùng AI giải thích để tiến bộ nhanh.'
                      : 'Cố lên! Ôn lại công thức trong trang Kiến thức và làm lại nhé.'}
                </div>
              </div>
            </div>
            <button
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
            >
              <RotateCcw className="h-4 w-4" />
              Làm lại
            </button>
          </div>
        )}
      </div>

      {/* Pagination Bar for large exercise sets */}
      {totalQuestions > 50 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>
              {showAll
                ? `Đang hiển thị toàn bộ ${totalQuestions} câu`
                : `Đang xem câu ${startIndex + 1}–${endIndex} / ${totalQuestions} (Trang ${safePage}/${totalPages})`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!showAll && (
              <>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => goToPage(safePage - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Trước
                </button>
                <select
                  value={safePage}
                  onChange={(e) => goToPage(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {Array.from({ length: totalPages }, (_, i) => {
                    const p = i + 1;
                    const s = i * PAGE_SIZE + 1;
                    const e = Math.min((i + 1) * PAGE_SIZE, totalQuestions);
                    return (
                      <option key={p} value={p}>
                        Trang {p} (Câu {s}–{e})
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => goToPage(safePage + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Sau
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              {showAll ? 'Chia trang (25 câu)' : 'Xem tất cả'}
            </button>
          </div>
        </div>
      )}

      {/* Question Cards */}
      <div className="space-y-4">
        {results.slice(startIndex, endIndex).map(({ question: q, userAns, correct }, sliceIdx) => {
          const idx = startIndex + sliceIdx;
          const selectedIdx = reorderIndices[q.id] || [];
          return (
            <div
              key={q.id}
              className={`rounded-3xl border bg-white p-5 shadow-sm transition dark:bg-slate-900 ${
                submitted
                  ? correct
                    ? 'border-emerald-300 dark:border-emerald-800/70'
                    : 'border-rose-300 dark:border-rose-800/70'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    Câu {idx + 1}
                  </span>
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {QUESTION_TYPE_LABELS[q.type]}
                  </span>
                </div>

                {!submitted && q.hint && (
                  <button
                    type="button"
                    onClick={() =>
                      setShownHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:underline dark:text-amber-400"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    {shownHints[q.id] ? 'Ẩn gợi ý' : 'Xem gợi ý'}
                  </button>
                )}

                {submitted && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      correct ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {correct ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" /> Chính xác
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" /> Chưa đúng
                      </>
                    )}
                  </span>
                )}
              </div>

              <p className="mt-3 text-base font-semibold leading-relaxed text-slate-900 dark:text-white">
                {q.prompt}
              </p>

              {shownHints[q.id] && q.hint && !submitted && (
                <div className="mt-2.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  💡 <strong>Gợi ý:</strong> {q.hint}
                </div>
              )}

              {/* Answer Input Area */}
              <div className="mt-4">
                {q.type === 'multiple_choice' && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {(q.options || []).map((opt, optIdx) => {
                      const isSelected = userAns === opt;
                      const isCorrectOpt = opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      let style =
                        'border-slate-200 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/50';
                      if (!submitted && isSelected) {
                        style =
                          'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20 dark:bg-indigo-500/20 dark:text-white';
                      } else if (submitted && isCorrectOpt) {
                        style =
                          'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200';
                      } else if (submitted && isSelected && !isCorrectOpt) {
                        style =
                          'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswer(q.id, opt)}
                          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition ${style}`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/80 text-xs font-bold text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(q.type === 'fill_blank' || q.type === 'error_correction') && (
                  <input
                    type="text"
                    disabled={submitted}
                    value={userAns}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder={
                      q.type === 'error_correction'
                        ? 'Viết lại câu đã sửa đúng hoàn chỉnh...'
                        : 'Nhập từ / cụm từ cần điền...'
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm font-medium outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 dark:border-slate-700 dark:bg-slate-800"
                  />
                )}

                {q.type === 'sentence_reorder' && (
                  <div className="space-y-3">
                    {/* Assembled drop zone */}
                    <div className="min-h-[56px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
                      {selectedIdx.length === 0 ? (
                        <span className="text-xs text-slate-400">
                          Bấm vào các thẻ từ bên dưới theo đúng thứ tự để ghép câu...
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {selectedIdx.map((wIdx) => (
                            <button
                              key={wIdx}
                              type="button"
                              disabled={submitted}
                              onClick={() => handleToggleWordChip(q, wIdx)}
                              className="rounded-xl bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-90"
                            >
                              {q.options?.[wIdx]}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Word bank */}
                    {!submitted && (
                      <div className="flex flex-wrap items-center gap-2">
                        {(q.options || []).map((word, wIdx) => {
                          const used = selectedIdx.includes(wIdx);
                          return (
                            <button
                              key={wIdx}
                              type="button"
                              disabled={used}
                              onClick={() => handleToggleWordChip(q, wIdx)}
                              className={`rounded-xl border px-3 py-1.5 text-sm font-medium transition ${
                                used
                                  ? 'border-slate-200 bg-slate-100 text-slate-300 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-600'
                                  : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              }`}
                            >
                              {word}
                            </button>
                          );
                        })}
                        {selectedIdx.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleResetReorder(q.id)}
                            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Xếp lại
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Post-submit review & AI Tutor button */}
              {submitted && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800/60">
                    <div>
                      <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Đáp án chuẩn: <span className="text-sm font-bold">{q.correctAnswer}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {q.explanation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(q.correctAnswer)}
                      title="Nghe phát âm đáp án"
                      className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Ask Gemini deep explanation */}
                  <div>
                    {!aiExplanations[q.id] && (
                      <button
                        type="button"
                        disabled={aiLoading[q.id]}
                        onClick={() => handleAskAiExplain(q, userAns, correct)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25"
                      >
                        {aiLoading[q.id] ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Gemini đang phân tích câu này...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            Nhờ Gemini AI giải thích chi tiết hơn
                          </>
                        )}
                      </button>
                    )}

                    {aiErrors[q.id] && (
                      <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                        {aiErrors[q.id]}
                      </p>
                    )}

                    {aiExplanations[q.id] && (
                      <div className="mt-2 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-xs leading-relaxed text-slate-800 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-slate-200">
                        <div className="mb-2 flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
                          <Sparkles className="h-3.5 w-3.5" />
                          Gia sư Gemini AI ({activeGeminiModel}) giải thích:
                        </div>
                        <div className="whitespace-pre-line">{aiExplanations[q.id]}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Pagination Bar for large sets */}
      {usePagination && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
            Trang trước
          </button>
          <span className="text-xs font-semibold text-slate-500">
            Trang {safePage} / {totalPages} (Câu {startIndex + 1}–{endIndex})
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => goToPage(safePage + 1)}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            Trang sau
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Submit bar */}
      {!submitted && (
        <div className="sticky bottom-20 z-10 flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur md:bottom-4 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Đã hoàn thành <strong>{answeredCount}/{totalQuestions}</strong> câu
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Send className="h-4 w-4" />
            Nộp bài &amp; Chấm điểm
          </button>
        </div>
      )}
    </div>
  );
};
