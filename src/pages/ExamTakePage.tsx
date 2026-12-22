import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Pause,
  Play,
  Flag,
  CheckCircle2,
  XCircle,
  Send,
  RotateCcw,
  Sparkles,
  Loader2,
  Trophy,
  Headphones,
  BookOpen,
  PenTool,
  Volume2,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  BookMarked,
  Type,
  Eye,
  Lightbulb,
} from 'lucide-react';
import { ExamPaper, ExamQuestion, ExamSection } from '../types/exam';
import { fetchExamPaperById, saveExamAttempt } from '../lib/examStorage';
import {
  formatExamScoreBadge,
  formatTimer,
  gradeExamPaper,
  isExamAnswerCorrect,
} from '../lib/examScoring';
import { ExamAudioPlayer } from '../components/ExamAudioPlayer';
import { speakEnglish, stopSpeaking } from '../lib/speech';
import { evaluateIeltsWritingWithGemini, explainAnswerWithGemini } from '../lib/gemini';
import { useApp } from '../context/AppContext';

export const ExamTakePage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'practice' ? 'practice' : 'exam';

  const { recordAttempt, geminiSettings, activeGeminiModel, isOnline } = useApp();

  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [mode, setMode] = useState<'exam' | 'practice'>(initialMode);
  const [activeTabId, setActiveTabId] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [checkedPractice, setCheckedPractice] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  // Timer state
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerPaused, setTimerPaused] = useState(false);

  // Passage font size
  const [fontScale, setFontScale] = useState<'sm' | 'base' | 'lg'>('base');

  // AI per-question explanation state
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});
  const [aiErrors, setAiErrors] = useState<Record<string, string>>({});

  // IELTS Writing state
  const [writingText, setWritingText] = useState('');
  const [showWritingModel, setShowWritingModel] = useState(false);
  const [writingFeedback, setWritingFeedback] = useState('');
  const [writingLoading, setWritingLoading] = useState(false);
  const [writingError, setWritingError] = useState('');

  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    setSubmitted(false);
    setAnswers({});
    setFlagged({});
    setCheckedPractice({});
    setAiExplanations({});
    setAiErrors({});
    setWritingText('');
    setWritingFeedback('');
    setWritingError('');
    setShowWritingModel(false);
    hasAutoSubmittedRef.current = false;

    if (!examId) {
      setLoadError('Đường dẫn đề thi không hợp lệ.');
      setLoading(false);
      return;
    }

    fetchExamPaperById(examId)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setLoadError('Không tìm thấy đề thi này trong hệ thống.');
        } else {
          setPaper(found);
          setActiveTabId(found.sections[0]?.id || '');
          setSecondsLeft(found.durationMinutes * 60);
          setElapsedSeconds(0);
          setTimerPaused(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu đề thi.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [examId]);

  const allQuestions = useMemo(() => {
    if (!paper) return [];
    const list: Array<{ question: ExamQuestion; sectionId: string }> = [];
    for (const sec of paper.sections) {
      for (const q of sec.questions) {
        list.push({ question: q, sectionId: sec.id });
      }
    }
    return list;
  }, [paper]);

  const answeredCount = useMemo(
    () => allQuestions.filter(({ question }) => (answers[question.id] || '').trim().length > 0).length,
    [allQuestions, answers]
  );

  const gradeResult = useMemo(() => {
    if (!paper) return null;
    return gradeExamPaper(paper, answers);
  }, [paper, answers]);

  const handleSubmit = useCallback(async () => {
    if (!paper || submitted) return;
    stopSpeaking();
    setSubmitted(true);

    const graded = gradeExamPaper(paper, answers);
    const completedAt = new Date().toISOString();
    const attemptId = crypto.randomUUID ? crypto.randomUUID() : `exam-att-${Date.now()}`;

    saveExamAttempt({
      id: attemptId,
      examId: paper.id,
      examType: paper.examType,
      year: paper.year,
      examTitle: paper.title,
      mode,
      score: graded.score,
      total: graded.total,
      listeningCorrect: graded.listeningCorrect,
      listeningTotal: graded.listeningTotal,
      readingCorrect: graded.readingCorrect,
      readingTotal: graded.readingTotal,
      estimatedScore: graded.estimatedScore,
      estimatedListening: graded.estimatedListening,
      estimatedReading: graded.estimatedReading,
      durationSeconds: elapsedSeconds,
      answers,
      writingResponse: writingText.trim() || undefined,
      completedAt,
    });

    // Also record in AppContext attempts so Dashboard & Cloud sync reflect exam history
    await recordAttempt({
      id: attemptId,
      exerciseSetId: paper.id,
      exerciseSetTitle: `[${paper.examType.toUpperCase()} ${paper.year}] ${paper.title} (${formatExamScoreBadge(paper.examType, graded.estimatedScore)})`,
      score: graded.score,
      total: graded.total,
      answers,
      completedAt,
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [paper, submitted, answers, mode, elapsedSeconds, writingText, recordAttempt]);

  // Countdown / Elapsed timer
  useEffect(() => {
    if (!paper || submitted || timerPaused) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (mode === 'exam') {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            if (!hasAutoSubmittedRef.current) {
              hasAutoSubmittedRef.current = true;
              window.setTimeout(() => handleSubmit(), 50);
            }
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [paper, submitted, timerPaused, mode, handleSubmit]);

  const handleRetry = () => {
    if (!paper) return;
    stopSpeaking();
    setAnswers({});
    setFlagged({});
    setCheckedPractice({});
    setSubmitted(false);
    setAiExplanations({});
    setAiErrors({});
    setSecondsLeft(paper.durationMinutes * 60);
    setElapsedSeconds(0);
    setTimerPaused(false);
    hasAutoSubmittedRef.current = false;
    setActiveTabId(paper.sections[0]?.id || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchMode = (nextMode: 'exam' | 'practice') => {
    if (submitted) return;
    setMode(nextMode);
    setSearchParams({ mode: nextMode }, { replace: true });
  };

  const handleSelectAnswer = (questionId: string, val: string) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  };

  const handleToggleFlag = (questionId: string) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleJumpToQuestion = (sectionId: string, questionId: string) => {
    setActiveTabId(sectionId);
    window.setTimeout(() => {
      const el = document.getElementById(`exam-q-${questionId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleAskAiExplain = async (q: ExamQuestion) => {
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
        [q.id]: 'Chưa nhập Gemini API Key. Hãy vào mục Cài đặt để thêm key.',
      }));
      return;
    }

    const userAnswer = answers[q.id] || '';
    const correct = isExamAnswerCorrect(q, userAnswer);
    setAiLoading((prev) => ({ ...prev, [q.id]: true }));
    setAiErrors((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const explanation = await explainAnswerWithGemini({
        apiKey: geminiSettings.apiKey,
        model: activeGeminiModel,
        question: {
          id: q.id,
          type: q.type === 'fill_blank' ? 'fill_blank' : 'multiple_choice',
          prompt: q.prompt,
          options: q.options,
          correctAnswer: q.correctAnswer,
          acceptableAnswers: q.acceptableAnswers,
          explanation: q.explanation,
        },
        userAnswer,
        isCorrect: correct,
      });
      setAiExplanations((prev) => ({ ...prev, [q.id]: explanation }));
    } catch (err) {
      setAiErrors((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Không thể kết nối Gemini AI.',
      }));
    } finally {
      setAiLoading((prev) => ({ ...prev, [q.id]: false }));
    }
  };

  const handleEvaluateWriting = async () => {
    if (!paper?.writingTask) return;
    if (!writingText.trim() || writingText.trim().split(/\s+/).length < 30) {
      setWritingError('Hãy viết ít nhất 30 từ trước khi nhờ Gemini AI chấm bài.');
      return;
    }
    if (!isOnline) {
      setWritingError('Bạn đang ngoại tuyến. Cần kết nối Internet để chấm bài Writing.');
      return;
    }
    if (!geminiSettings.apiKey.trim()) {
      setWritingError('Chưa nhập Gemini API Key trong mục Cài đặt.');
      return;
    }

    setWritingLoading(true);
    setWritingError('');
    try {
      const fb = await evaluateIeltsWritingWithGemini({
        apiKey: geminiSettings.apiKey,
        model: activeGeminiModel,
        taskType: paper.writingTask.taskType,
        prompt: paper.writingTask.prompt,
        essay: writingText,
      });
      setWritingFeedback(fb);
    } catch (err) {
      setWritingError(err instanceof Error ? err.message : 'Không thể chấm bài bằng Gemini.');
    } finally {
      setWritingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-20 text-sm font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        Đang mở đề thi...
      </div>
    );
  }

  if (loadError || !paper) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
          {loadError || 'Không tìm thấy đề thi'}
        </h2>
        <Link
          to="/exams"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại kho đề thi
        </Link>
      </div>
    );
  }

  const tabs: Array<{ id: string; label: string; kind: 'listening' | 'reading' | 'writing'; countLabel?: string }> =
    paper.sections.map((sec) => {
      const secAnswered = sec.questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
      return {
        id: sec.id,
        label: sec.partLabel.split(':')[0],
        kind: sec.skill,
        countLabel: `${secAnswered}/${sec.questions.length}`,
      };
    });

  if (paper.writingTask) {
    tabs.push({
      id: '__writing__',
      label: `Writing ${paper.writingTask.taskType}`,
      kind: 'writing',
    });
  }

  const activeSection: ExamSection | undefined = paper.sections.find((s) => s.id === activeTabId);
  const currentTabIndex = tabs.findIndex((t) => t.id === activeTabId);
  const isToeic = paper.examType === 'toeic';
  const lowTime = mode === 'exam' && secondsLeft <= 180 && !submitted;
  const wordCount = writingText.trim() ? writingText.trim().split(/\s+/).length : 0;

  const fontSizeClass =
    fontScale === 'sm' ? 'text-xs leading-6' : fontScale === 'lg' ? 'text-base leading-8' : 'text-sm leading-7';

  const renderPassageText = (passage: string) => {
    return passage.split('\n\n').map((para, pIdx) => {
      const matchLabel = para.match(/^\[([A-Z])\]\s*/);
      const label = matchLabel ? matchLabel[1] : null;
      const body = label ? para.replace(/^\[([A-Z])\]\s*/, '') : para;

      // Highlight inline blanks like [14], [15], [16]
      const parts = body.split(/(\[\d+\])/g);

      return (
        <p key={pIdx} className={`mb-3.5 last:mb-0 text-slate-700 dark:text-slate-200 ${fontSizeClass}`}>
          {label && (
            <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-100 text-xs font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              {label}
            </span>
          )}
          {parts.map((part, idx) =>
            /^\[\d+\]$/.test(part) ? (
              <span
                key={idx}
                className="mx-0.5 inline-flex items-center rounded-md bg-indigo-100 px-1.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200"
              >
                {part}
              </span>
            ) : (
              <React.Fragment key={idx}>{part}</React.Fragment>
            )
          )}
        </p>
      );
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Sticky Exam Header */}
      <div className="sticky top-14 z-20 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-sm backdrop-blur md:top-3 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/exams"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Quay lại kho đề thi"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                    isToeic
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  }`}
                >
                  {paper.code}
                </span>
                <span className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                  {paper.title}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>
                  Đã trả lời: <strong>{answeredCount}/{allQuestions.length}</strong>
                </span>
                <span>•</span>
                {!submitted ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('exam')}
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        mode === 'exam'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Phòng thi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchMode('practice')}
                      className={`rounded px-1.5 py-0.5 font-semibold ${
                        mode === 'practice'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      Luyện tập
                    </button>
                  </div>
                ) : (
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Đã nộp bài
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Timer */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold tabular-nums ${
                lowTime
                  ? 'animate-pulse bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{mode === 'exam' ? formatTimer(secondsLeft) : formatTimer(elapsedSeconds)}</span>
              {!submitted && (
                <button
                  type="button"
                  onClick={() => setTimerPaused((p) => !p)}
                  className="ml-1 rounded p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700"
                  title={timerPaused ? 'Tiếp tục đồng hồ' : 'Tạm dừng đồng hồ'}
                >
                  {timerPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                </button>
              )}
            </div>

            {!submitted ? (
              <button
                type="button"
                onClick={handleSubmit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
              >
                <Send className="h-3.5 w-3.5" />
                Nộp bài
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Làm lại
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Submitted Score Dashboard */}
      {submitted && gradeResult && (
        <div
          className={`rounded-3xl p-6 text-white shadow-lg ${
            isToeic
              ? 'bg-gradient-to-br from-indigo-600 via-indigo-700 to-sky-600'
              : 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700'
          }`}
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                <Trophy className="h-8 w-8 text-amber-300" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-white/80">
                  Kết quả quy đổi ước tính • Trình độ CEFR {gradeResult.cefr}
                </div>
                <div className="mt-1 text-3xl font-extrabold">
                  {isToeic
                    ? `${gradeResult.estimatedScore} / 990 TOEIC`
                    : `IELTS Band ${gradeResult.estimatedScore.toFixed(1)} / 9.0`}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-white/90">
                  <span>
                    Tổng câu đúng: <strong>{gradeResult.score}/{gradeResult.total}</strong> (
                    {Math.round((gradeResult.score / Math.max(1, gradeResult.total)) * 100)}%)
                  </span>
                  <span>•</span>
                  <span>
                    Listening:{' '}
                    <strong>
                      {isToeic
                        ? `${gradeResult.estimatedListening}/495`
                        : `Band ${gradeResult.estimatedListening.toFixed(1)}`}
                    </strong>{' '}
                    ({gradeResult.listeningCorrect}/{gradeResult.listeningTotal})
                  </span>
                  <span>•</span>
                  <span>
                    Reading:{' '}
                    <strong>
                      {isToeic
                        ? `${gradeResult.estimatedReading}/495`
                        : `Band ${gradeResult.estimatedReading.toFixed(1)}`}
                    </strong>{' '}
                    ({gradeResult.readingCorrect}/{gradeResult.readingTotal})
                  </span>
                  <span>•</span>
                  <span>Thời gian: {formatTimer(elapsedSeconds)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Thi lại đề này
              </button>
              <Link
                to="/exams"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white backdrop-blur hover:bg-white/25"
              >
                Chọn đề năm khác
              </Link>
            </div>
          </div>

          {/* Section Breakdown */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-white/15 pt-4 sm:grid-cols-2 lg:grid-cols-5">
            {gradeResult.sectionBreakdown.map((sec) => {
              const pct = sec.total > 0 ? Math.round((sec.correct / sec.total) * 100) : 0;
              return (
                <button
                  key={sec.sectionId}
                  type="button"
                  onClick={() => setActiveTabId(sec.sectionId)}
                  className="rounded-xl bg-white/10 p-3 text-left transition hover:bg-white/20"
                >
                  <div className="truncate text-[11px] font-bold text-white/80">
                    {sec.partLabel.split(':')[0]}
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-base font-extrabold">
                      {sec.correct}/{sec.total}
                    </span>
                    <span className="text-[11px] font-semibold text-white/80">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                    <div className="h-full rounded-full bg-amber-300" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Section Tabs + Question Palette */}
      <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setActiveTabId(tab.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? isToeic
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {tab.kind === 'listening' ? (
                  <Headphones className="h-3.5 w-3.5" />
                ) : tab.kind === 'writing' ? (
                  <PenTool className="h-3.5 w-3.5" />
                ) : (
                  <BookOpen className="h-3.5 w-3.5" />
                )}
                <span>{tab.label}</span>
                {tab.countLabel && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-600 dark:bg-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tab.countLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Question Palette */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          <span className="mr-1 text-[11px] font-bold text-slate-400">Bảng câu hỏi:</span>
          {allQuestions.map(({ question: q, sectionId }) => {
            const ans = (answers[q.id] || '').trim();
            const isFlagged = Boolean(flagged[q.id]);
            const isCorrect = submitted ? isExamAnswerCorrect(q, ans) : false;

            let chipClass =
              'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
            if (submitted) {
              chipClass = isCorrect
                ? 'border-emerald-500 bg-emerald-500 text-white'
                : 'border-rose-500 bg-rose-500 text-white';
            } else if (isFlagged) {
              chipClass = 'border-amber-400 bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200';
            } else if (ans) {
              chipClass = 'border-indigo-600 bg-indigo-600 text-white';
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleJumpToQuestion(sectionId, q.id)}
                className={`flex h-7 w-7 items-center justify-center rounded-lg border text-[11px] font-bold transition ${chipClass}`}
                title={`Câu ${q.number}${isFlagged ? ' (Đánh dấu xem lại)' : ''}`}
              >
                {q.number}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Section OR Writing Task */}
      {activeTabId === '__writing__' && paper.writingTask ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Prompt & Band 8 Guide */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  IELTS Writing {paper.writingTask.taskType}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Tối thiểu {paper.writingTask.minWords} từ • Gợi ý {paper.writingTask.suggestedTimeMinutes} phút
                </span>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
                {paper.writingTask.prompt}
              </p>

              <button
                type="button"
                onClick={() => setShowWritingModel((v) => !v)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-700 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {showWritingModel ? 'Ẩn gợi ý Band 8.0' : 'Xem dàn ý & Từ vựng Band 8.0'}
              </button>

              {showWritingModel && (
                <div className="mt-4 space-y-4 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      Dàn ý chuẩn Band 8.0:
                    </div>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                      {paper.writingTask.band8Outline.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      Từ vựng &amp; Collocations ăn điểm:
                    </div>
                    <div className="mt-1.5 space-y-1">
                      {paper.writingTask.keyVocabulary.map((v, i) => (
                        <div
                          key={i}
                          className="rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60"
                        >
                          <span className="font-bold text-emerald-700 dark:text-emerald-300">
                            {v.term}
                          </span>
                          <span className="text-slate-500"> — {v.meaning}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      Đoạn văn mẫu tham khảo:
                    </div>
                    <p className="mt-1.5 rounded-xl bg-emerald-50/70 p-3 leading-relaxed text-slate-700 dark:bg-emerald-950/30 dark:text-slate-200">
                      {paper.writingTask.sampleParagraph}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Essay Editor + Gemini Grader */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bài viết của bạn
                </h3>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    wordCount >= paper.writingTask.minWords
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {wordCount} / {paper.writingTask.minWords} từ
                </span>
              </div>

              <textarea
                rows={12}
                value={writingText}
                onChange={(e) => setWritingText(e.target.value)}
                placeholder="Viết bài luận IELTS của bạn tại đây..."
                className="mt-3 w-full rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-sm leading-relaxed outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-800"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Phần Writing là luyện tập bổ trợ (không ảnh hưởng điểm trắc nghiệm Nghe–Đọc).
                </p>
                <button
                  type="button"
                  disabled={writingLoading}
                  onClick={handleEvaluateWriting}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                >
                  {writingLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Gemini đang chấm Band Writing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Chấm Band Writing bằng Gemini AI
                    </>
                  )}
                </button>
              </div>

              {writingError && (
                <p className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {writingError}
                </p>
              )}

              {writingFeedback && (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs leading-relaxed text-slate-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-slate-200">
                  <div className="mb-2 flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                    <Sparkles className="h-4 w-4" />
                    Nhận xét giám khảo Gemini AI ({activeGeminiModel}):
                  </div>
                  <div className="whitespace-pre-line">{writingFeedback}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : activeSection ? (
        <div className="space-y-5">
          {/* Section Banner */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                    activeSection.skill === 'listening'
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                  }`}
                >
                  {activeSection.skill === 'listening' ? (
                    <Headphones className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  {activeSection.partLabel}
                </span>
                <h2 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                  {activeSection.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {activeSection.instructions}
                </p>
              </div>
            </div>

            {activeSection.audioScript && activeSection.audioScript.length > 0 && (
              <div className="mt-4">
                <ExamAudioPlayer
                  lines={activeSection.audioScript}
                  defaultAccent={activeSection.accent || (isToeic ? 'en-US' : 'en-GB')}
                  title={`${activeSection.partLabel} — ${activeSection.title}`}
                  canViewTranscript={submitted || mode === 'practice'}
                />
              </div>
            )}
          </div>

          {/* Split Layout if section has passage, else centered column */}
          <div
            className={
              activeSection.passage
                ? 'grid grid-cols-1 gap-6 lg:grid-cols-12'
                : 'mx-auto max-w-3xl space-y-4'
            }
          >
            {/* Left Reading Passage Pane */}
            {activeSection.passage && (
              <div className="lg:col-span-6">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-36 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                      {activeSection.passageType && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <BookMarked className="h-3 w-3" />
                          {activeSection.passageType}
                        </span>
                      )}
                      {activeSection.passageTitle && (
                        <h3 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
                          {activeSection.passageTitle}
                        </h3>
                      )}
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                      <Type className="ml-1 h-3.5 w-3.5 text-slate-400" />
                      {(['sm', 'base', 'lg'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setFontScale(sz)}
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                            fontScale === sz
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-500 hover:text-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {sz === 'sm' ? 'A-' : sz === 'lg' ? 'A+' : 'A'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>{renderPassageText(activeSection.passage)}</div>
                </div>
              </div>
            )}

            {/* Questions List */}
            <div className={activeSection.passage ? 'space-y-4 lg:col-span-6' : 'space-y-4'}>
              {activeSection.questions.map((q) => {
                const userAns = answers[q.id] || '';
                const isFlagged = Boolean(flagged[q.id]);
                const revealThis = submitted || (mode === 'practice' && Boolean(checkedPractice[q.id]));
                const correct = revealThis ? isExamAnswerCorrect(q, userAns) : false;

                return (
                  <div
                    key={q.id}
                    id={`exam-q-${q.id}`}
                    className={`rounded-3xl border bg-white p-5 shadow-sm transition dark:bg-slate-900 ${
                      revealThis
                        ? correct
                          ? 'border-emerald-300 dark:border-emerald-800/70'
                          : 'border-rose-300 dark:border-rose-800/70'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          Câu {q.number}
                        </span>
                        <span className="rounded-lg bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                          {q.type === 'true_false_ng'
                            ? 'True / False / Not Given'
                            : q.type === 'fill_blank'
                              ? 'Điền từ (Completion)'
                              : q.type === 'matching'
                                ? 'Nối đoạn văn (Matching)'
                                : 'Trắc nghiệm'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {mode === 'practice' && !submitted && (
                          <button
                            type="button"
                            onClick={() =>
                              setCheckedPractice((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300"
                          >
                            <Eye className="h-3 w-3" />
                            {checkedPractice[q.id] ? 'Ẩn đáp án' : 'Kiểm tra'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleFlag(q.id)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                            isFlagged
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800'
                          }`}
                          title="Đánh dấu xem lại"
                        >
                          <Flag className="h-3 w-3" />
                          {isFlagged ? 'Đã gắn cờ' : 'Gắn cờ'}
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
                      {q.prompt}
                    </p>

                    {q.hint && !revealThis && (
                      <p className="mt-1.5 text-xs text-slate-500">Gợi ý: {q.hint}</p>
                    )}

                    {/* Answer Widgets */}
                    <div className="mt-3.5">
                      {(q.type === 'multiple_choice' || q.type === 'matching') && (
                        <div className="grid grid-cols-1 gap-2">
                          {(q.options || []).map((opt, oIdx) => {
                            const selected = userAns === opt;
                            const isRightOpt =
                              opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                            let cls =
                              'border-slate-200 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/50';
                            if (!revealThis && selected) {
                              cls =
                                'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-500/20 dark:bg-indigo-500/20 dark:text-white';
                            } else if (revealThis && isRightOpt) {
                              cls =
                                'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-200';
                            } else if (revealThis && selected && !isRightOpt) {
                              cls =
                                'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-500/20 dark:text-rose-200';
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={submitted}
                                onClick={() => handleSelectAnswer(q.id, opt)}
                                className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${cls}`}
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-xs font-extrabold text-slate-700 shadow-sm dark:bg-slate-900 dark:text-slate-200">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span className="leading-snug">{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'true_false_ng' && (
                        <div className="grid grid-cols-3 gap-2">
                          {(q.options || ['TRUE', 'FALSE', 'NOT GIVEN']).map((opt) => {
                            const selected = userAns === opt;
                            const isRightOpt =
                              opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                            let cls =
                              'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
                            if (!revealThis && selected) {
                              cls =
                                'border-emerald-600 bg-emerald-600 text-white shadow-sm';
                            } else if (revealThis && isRightOpt) {
                              cls =
                                'border-emerald-500 bg-emerald-100 text-emerald-900 dark:bg-emerald-500/30 dark:text-emerald-200';
                            } else if (revealThis && selected && !isRightOpt) {
                              cls =
                                'border-rose-500 bg-rose-100 text-rose-900 dark:bg-rose-500/30 dark:text-rose-200';
                            }

                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={submitted}
                                onClick={() => handleSelectAnswer(q.id, opt)}
                                className={`rounded-xl border px-2.5 py-2.5 text-center text-xs font-extrabold transition ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.type === 'fill_blank' && (
                        <input
                          type="text"
                          disabled={submitted}
                          value={userAns}
                          onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                          placeholder="Nhập đáp án chính xác (từ hoặc số)..."
                          className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-semibold outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 dark:border-slate-700 dark:bg-slate-800"
                        />
                      )}
                    </div>

                    {/* Revealed Explanation */}
                    {revealThis && (
                      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                        <div className="flex items-start justify-between gap-2 rounded-2xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/60">
                          <div>
                            <div className="flex items-center gap-1.5 font-bold">
                              {correct ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-4 w-4" /> Chính xác!
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                                  <XCircle className="h-4 w-4" /> Đáp án đúng:{' '}
                                  <strong className="text-slate-900 dark:text-white">
                                    {q.correctAnswer}
                                  </strong>
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">
                              {q.explanation}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              speakEnglish(q.correctAnswer, isToeic ? 'en-US' : 'en-GB')
                            }
                            title="Nghe phát âm đáp án"
                            className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Gemini AI Deep Tutor */}
                        {!aiExplanations[q.id] && (
                          <button
                            type="button"
                            disabled={aiLoading[q.id]}
                            onClick={() => handleAskAiExplain(q)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 dark:bg-indigo-500/15 dark:text-indigo-300"
                          >
                            {aiLoading[q.id] ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Gemini đang phân tích...
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-3.5 w-3.5" />
                                Nhờ Gemini AI giải thích sâu hơn
                              </>
                            )}
                          </button>
                        )}
                        {aiErrors[q.id] && (
                          <p className="text-xs text-rose-600 dark:text-rose-400">
                            {aiErrors[q.id]}
                          </p>
                        )}
                        {aiExplanations[q.id] && (
                          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3.5 text-xs leading-relaxed text-slate-800 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-slate-200">
                            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
                              <Sparkles className="h-3.5 w-3.5" />
                              Gia sư Gemini AI giải thích:
                            </div>
                            <div className="whitespace-pre-line">{aiExplanations[q.id]}</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Bottom Section Navigation */}
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          disabled={currentTabIndex <= 0}
          onClick={() => {
            if (currentTabIndex > 0) {
              stopSpeaking();
              setActiveTabId(tabs[currentTabIndex - 1].id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
          Phần trước
        </button>

        {!submitted && currentTabIndex === tabs.length - 1 ? (
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700"
          >
            <Send className="h-4 w-4" />
            Hoàn tất &amp; Nộp bài ({answeredCount}/{allQuestions.length})
          </button>
        ) : (
          <button
            type="button"
            disabled={currentTabIndex >= tabs.length - 1}
            onClick={() => {
              if (currentTabIndex < tabs.length - 1) {
                stopSpeaking();
                setActiveTabId(tabs[currentTabIndex + 1].id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            Phần tiếp theo
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
