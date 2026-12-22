import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Mic,
  Volume2,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  BookmarkPlus,
  MessageSquare,
  Headphones,
  Trophy,
  RotateCcw,
  Lightbulb,
  BarChart3,
} from 'lucide-react';
import {
  DailyLesson,
  MonthRoadmapInfo,
  SentenceCheckResult,
  SpeakingAttemptSnapshot,
  SpeakingFeedbackResult,
} from '../types/dailyLS';
import {
  addSRSItem,
  fetchDailyLessonByDay,
  fetchDailyLSRoadmap,
  getMonthForDay,
  loadDailyLSProgress,
  pushDailyLSProgressToFirebase,
  pushDailyLSSRSToFirebase,
  updateDayRecord,
} from '../lib/dailyLSStorage';
import {
  buildOfflineSpeakingFeedback,
  evaluateSentenceSpeakingOffline,
  evaluateSentenceSpeakingWithGemini,
  evaluateSpeakingWithGemini,
} from '../lib/gemini';
import { speakEnglish, stopSpeaking } from '../lib/speech';
import { VoiceRecorder, VoiceRecordingResult } from '../components/VoiceRecorder';
import { SentenceCheckBadge } from '../components/SentenceCheckBadge';
import { AiConversationPartner } from '../components/AiConversationPartner';
import { useApp } from '../context/AppContext';

type SpeakingModeTab = 'daily' | 'conversation';
type SpeakingStep = 1 | 2 | 3 | 4 | 5;

const STEP_LABELS: Array<{ step: SpeakingStep; label: string }> = [
  { step: 1, label: '1. Khởi động' },
  { step: 2, label: '2. Phát âm 5 câu' },
  { step: 3, label: '3. Thử thách nói' },
  { step: 4, label: '4. Phản hồi AI' },
  { step: 5, label: '5. Nói lại & So sánh' },
];

export const SpeakingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { geminiSettings, activeGeminiModel, isOnline, user } = useApp();

  const [progress, setProgress] = useState(loadDailyLSProgress);
  const initialDay = Number(searchParams.get('day')) || progress.currentDay || 1;
  const initialTab: SpeakingModeTab =
    searchParams.get('tab') === 'conversation' ? 'conversation' : 'daily';

  const [modeTab, setModeTab] = useState<SpeakingModeTab>(initialTab);
  const [selectedDay, setSelectedDay] = useState<number>(Math.max(1, Math.min(210, initialDay)));

  const [roadmap, setRoadmap] = useState<MonthRoadmapInfo[]>([]);
  const [lesson, setLesson] = useState<DailyLesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 5-Step Speaking flow
  const [step, setStep] = useState<SpeakingStep>(1);
  const [warmUpDone, setWarmUpDone] = useState<Record<number, boolean>>({});
  const [pronResults, setPronResults] = useState<Record<number, SentenceCheckResult>>({});
  const [pronLoading, setPronLoading] = useState<Record<number, boolean>>({});
  const [pronErrors, setPronErrors] = useState<Record<number, string>>({});

  // Attempt 1 & Attempt 2 snapshots + audio URLs
  const [attempt1, setAttempt1] = useState<SpeakingAttemptSnapshot | null>(null);
  const [attempt1Audio, setAttempt1Audio] = useState<string | null>(null);
  const [attempt2, setAttempt2] = useState<SpeakingAttemptSnapshot | null>(null);
  const [attempt2Audio, setAttempt2Audio] = useState<string | null>(null);

  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [showGuidedStarters, setShowGuidedStarters] = useState(
    progress.adaptation.guidedSpeakingEnabled
  );
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [sessionSaved, setSessionSaved] = useState(false);

  const sessionStartRef = useRef<number>(Date.now());

  useEffect(() => {
    fetchDailyLSRoadmap().then(setRoadmap).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setStep(1);
    setWarmUpDone({});
    setPronResults({});
    setPronLoading({});
    setPronErrors({});
    setAttempt1(null);
    setAttempt1Audio(null);
    setAttempt2(null);
    setAttempt2Audio(null);
    setEvalError('');
    setSavedKeys({});
    setSessionSaved(false);
    setShowGuidedStarters(progress.adaptation.guidedSpeakingEnabled);
    sessionStartRef.current = Date.now();
    stopSpeaking();

    fetchDailyLessonByDay(selectedDay)
      .then((data) => {
        if (cancelled) return;
        if (!data) setError(`Không tìm thấy bài học Ngày ${selectedDay}.`);
        else setLesson(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Lỗi tải bài luyện nói.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [selectedDay, progress.adaptation.guidedSpeakingEnabled]);

  const changeDay = (nextDay: number) => {
    const safe = Math.max(1, Math.min(210, nextDay));
    setSelectedDay(safe);
    setSearchParams(
      modeTab === 'conversation' ? { day: String(safe), tab: 'conversation' } : { day: String(safe) },
      { replace: true }
    );
  };

  const currentMonth = getMonthForDay(selectedDay);
  const monthInfo = roadmap.find((m) => m.month === currentMonth);

  const effectiveSpeed = useMemo(() => {
    if (!lesson) return 0.92;
    return Math.max(
      0.75,
      Math.min(1.12, Number((lesson.recommendedSpeed + progress.adaptation.speedDelta).toFixed(2)))
    );
  }, [lesson, progress.adaptation.speedDelta]);

  const runEvaluation = async (
    result: VoiceRecordingResult,
    isSecondAttempt: boolean
  ) => {
    if (!lesson) return;
    if (!result.transcript.trim()) {
      setEvalError('Vui lòng ghi âm hoặc nhập câu trả lời tiếng Anh trước khi chấm điểm.');
      return;
    }

    setEvaluating(true);
    setEvalError('');
    try {
      let feedback: SpeakingFeedbackResult;
      if (isOnline && geminiSettings.apiKey.trim()) {
        feedback = await evaluateSpeakingWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          level: lesson.level,
          topic: lesson.speaking.challengeTopic,
          questions: lesson.speaking.challengeQuestions.map((q) => q.en),
          transcript: result.transcript,
          metrics: result.metrics,
        });
      } else {
        feedback = buildOfflineSpeakingFeedback({
          transcript: result.transcript,
          metrics: result.metrics,
          modelAnswer: lesson.speaking.modelNaturalResponse,
        });
      }

      const snapshot: SpeakingAttemptSnapshot = {
        transcript: result.transcript,
        metrics: result.metrics,
        feedback,
        recordedAt: new Date().toISOString(),
      };

      if (!isSecondAttempt) {
        setAttempt1(snapshot);
        setAttempt1Audio(result.audioUrl);
        setStep(4);
      } else {
        setAttempt2(snapshot);
        setAttempt2Audio(result.audioUrl);
        // Auto save progress on Attempt 2 completion
        persistSpeakingProgress(snapshot, attempt1 || snapshot);
      }
    } catch (err) {
      // Fallback to offline heuristic if API fails so user is never stuck
      const fallback = buildOfflineSpeakingFeedback({
        transcript: result.transcript,
        metrics: result.metrics,
        modelAnswer: lesson.speaking.modelNaturalResponse,
      });
      setEvalError(
        `Gemini AI tạm thời gặp lỗi (${err instanceof Error ? err.message : 'Network'}). Đã hiển thị đánh giá nhanh ngoại tuyến.`
      );
      const snapshot: SpeakingAttemptSnapshot = {
        transcript: result.transcript,
        metrics: result.metrics,
        feedback: fallback,
        recordedAt: new Date().toISOString(),
      };
      if (!isSecondAttempt) {
        setAttempt1(snapshot);
        setAttempt1Audio(result.audioUrl);
        setStep(4);
      } else {
        setAttempt2(snapshot);
        setAttempt2Audio(result.audioUrl);
        persistSpeakingProgress(snapshot, attempt1 || snapshot);
      }
    } finally {
      setEvaluating(false);
    }
  };

  const persistSpeakingProgress = (
    latest: SpeakingAttemptSnapshot,
    first: SpeakingAttemptSnapshot
  ) => {
    if (!lesson) return;
    const elapsedSec = Math.max(45, Math.round((Date.now() - sessionStartRef.current) / 1000));
    const bestScore = Math.max(
      first.feedback?.overallScore || 0,
      latest.feedback?.overallScore || 0
    );
    const bestFluency = Math.max(
      first.feedback?.scores.fluency || 0,
      latest.feedback?.scores.fluency || 0
    );

    const nextProgress = updateDayRecord(
      progress,
      lesson.day,
      lesson.month,
      {
        speakingScore: bestScore,
        speakingCompletedAt: new Date().toISOString(),
        speakingAttempt1: first,
        speakingAttempt2: latest !== first ? latest : undefined,
      },
      elapsedSec,
      undefined,
      bestFluency
    );
    setProgress(nextProgress);
    setSessionSaved(true);

    if (user && isOnline) {
      pushDailyLSProgressToFirebase(user.id, nextProgress).catch(() => {});
    }
  };

  const handleSaveToSRS = (
    key: string,
    category: 'pronunciation' | 'speaking_expression' | 'grammar_mistake',
    en: string,
    vi: string,
    correctForm?: string
  ) => {
    const next = addSRSItem({
      day: selectedDay,
      category,
      en,
      vi,
      correctForm,
      note: `Daily Speaking — Ngày ${selectedDay}`,
    });
    setSavedKeys((prev) => ({ ...prev, [key]: true }));
    if (user && isOnline) {
      pushDailyLSSRSToFirebase(user.id, next).catch(() => {});
    }
  };

  const handleCheckPronunciationSentence = async (
    idx: number,
    targetSentence: string,
    focusTip: string,
    res: VoiceRecordingResult
  ) => {
    setPronLoading((prev) => ({ ...prev, [idx]: true }));
    setPronErrors((prev) => ({ ...prev, [idx]: '' }));

    try {
      if (isOnline && geminiSettings.apiKey.trim() && (res.audioBlob || res.transcript.trim())) {
        const result = await evaluateSentenceSpeakingWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          targetSentence,
          focusTip,
          audioBlob: res.audioBlob,
          audioMimeType: res.audioMimeType,
          transcript: res.transcript,
        });
        setPronResults((prev) => ({ ...prev, [idx]: result }));
      } else {
        const offline = evaluateSentenceSpeakingOffline({
          targetSentence,
          transcript: res.transcript,
        });
        setPronResults((prev) => ({ ...prev, [idx]: offline }));
      }
    } catch (err) {
      const offline = evaluateSentenceSpeakingOffline({
        targetSentence,
        transcript: res.transcript,
      });
      setPronResults((prev) => ({ ...prev, [idx]: offline }));
      setPronErrors((prev) => ({
        ...prev,
        [idx]: `AI tạm thời chưa phản hồi (${err instanceof Error ? err.message : 'Lỗi mạng'}). Đã chuyển sang chấm nhanh Offline.`,
      }));
    } finally {
      setPronLoading((prev) => ({ ...prev, [idx]: false }));
    }
  };

  const dayRecord = progress.records[selectedDay];

  const renderFeedbackCard = (feedback: SpeakingFeedbackResult, titleLabel: string) => {
    const scoreItems = [
      { label: 'Phát âm (Ước lượng STT)', value: feedback.scores.pronunciationEstimate },
      { label: 'Độ trôi chảy (Fluency)', value: feedback.scores.fluency },
      { label: 'Ngữ pháp (Grammar)', value: feedback.scores.grammar },
      { label: 'Từ vựng (Vocabulary)', value: feedback.scores.vocabulary },
      { label: 'Cấu trúc câu', value: feedback.scores.sentenceStructure },
      { label: 'Đúng trọng tâm', value: feedback.scores.relevance },
    ];

    return (
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {titleLabel} ({feedback.source === 'gemini' ? `Gemini AI • ${activeGeminiModel}` : 'Đánh giá nhanh Offline'})
            </span>
            <p className="mt-1.5 text-xs text-slate-500">{feedback.deliveryClarityNote}</p>
          </div>
          <div className="rounded-2xl bg-indigo-600 px-4 py-2 text-center text-white">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200">
              Điểm tổng
            </div>
            <div className="text-2xl font-extrabold">{feedback.overallScore}/100</div>
          </div>
        </div>

        {/* 6 Skill Bars */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {scoreItems.map((sc) => (
            <div
              key={sc.label}
              className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate text-slate-600 dark:text-slate-300">{sc.label}</span>
                <span className="text-indigo-600 dark:text-indigo-400">{sc.value}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className={`h-full rounded-full ${
                    sc.value >= 80
                      ? 'bg-emerald-500'
                      : sc.value >= 65
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(5, sc.value))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Strengths & Improvements */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50/70 p-4 dark:bg-emerald-950/25">
            <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
              Điểm bạn làm tốt
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
              {feedback.strengthsVi.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-amber-50/70 p-4 dark:bg-amber-950/25">
            <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
              Điểm cần cải thiện
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700 dark:text-slate-200">
              {feedback.improvementsVi.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Grammar Mistakes */}
        {feedback.grammarMistakes.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Lỗi ngữ pháp &amp; Cách sửa
            </div>
            {feedback.grammarMistakes.map((m, idx) => {
              const key = `gm-${titleLabel}-${idx}`;
              return (
                <div
                  key={idx}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-xs sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <div>
                    <div className="text-rose-600 line-through dark:text-rose-400">{m.original}</div>
                    <div className="font-bold text-emerald-700 dark:text-emerald-400">
                      → {m.corrected}
                    </div>
                    <div className="mt-0.5 text-slate-600 dark:text-slate-300">{m.explanationVi}</div>
                  </div>
                  <button
                    type="button"
                    disabled={savedKeys[key]}
                    onClick={() =>
                      handleSaveToSRS(key, 'grammar_mistake', m.original, m.explanationVi, m.corrected)
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 font-bold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                  >
                    {savedKeys[key] ? <CheckCircle2 className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                    {savedKeys[key] ? 'Đã lưu' : 'Lưu SRS'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Natural Expressions */}
        {feedback.naturalExpressions.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Cách diễn đạt tự nhiên hơn (American English)
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {feedback.naturalExpressions.map((exp, idx) => {
                const key = `ne-${titleLabel}-${idx}`;
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-800/50"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{exp.expression}</div>
                      <div className="text-slate-500">{exp.meaningVi}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakEnglish(exp.expression, 'en-US', 0.92)}
                        className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savedKeys[key]}
                        onClick={() =>
                          handleSaveToSRS(key, 'speaking_expression', exp.expression, exp.meaningVi)
                        }
                        className="rounded-lg p-1.5 text-slate-500 hover:text-indigo-600 disabled:text-emerald-600"
                      >
                        {savedKeys[key] ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <BookmarkPlus className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Suggested Answer */}
        {feedback.suggestedAnswer && (
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/30">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                Câu trả lời tự nhiên gợi ý (Nói lại theo ý của bạn, đừng học vẹt)
              </span>
              <button
                type="button"
                onClick={() => speakEnglish(feedback.suggestedAnswer, 'en-US', effectiveSpeed)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300"
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe mẫu
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {feedback.suggestedAnswer}
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-rose-600 via-pink-600 to-indigo-600 p-6 text-white shadow-lg shadow-rose-500/15">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                <Mic className="h-3.5 w-3.5 text-amber-300" />
                Daily Speaking • 15 phút/ngày
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                Ngày {selectedDay}/210 • Tháng {currentMonth}/7 ({lesson?.level || monthInfo?.level || 'Beginner'})
              </span>
              {dayRecord?.speakingCompletedAt && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-1 text-xs font-bold text-emerald-100">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đã hoàn thành ({dayRecord.speakingScore}/100)
                </span>
              )}
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight">
              {modeTab === 'conversation'
                ? 'Hội Thoại Trực Tiếp Với AI Partner (American English)'
                : lesson
                  ? lesson.speaking.challengeTopic
                  : `Ngày ${selectedDay} — Luyện nói tiếng Anh Mỹ`}
            </h1>
            {lesson && modeTab === 'daily' && (
              <p className="mt-1 text-sm text-rose-100">
                <strong>Mục tiêu nói:</strong> {lesson.speakingTargetLabel} • {lesson.objectiveVi}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-2xl bg-white/15 p-1 backdrop-blur">
              <button
                type="button"
                disabled={selectedDay <= 1}
                onClick={() => changeDay(selectedDay - 1)}
                className="rounded-xl p-2 hover:bg-white/15 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <select
                value={selectedDay}
                onChange={(e) => changeDay(Number(e.target.value))}
                className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white outline-none [&>option]:text-slate-900"
              >
                {Array.from({ length: 30 }, (_, i) => {
                  const d = (currentMonth - 1) * 30 + i + 1;
                  const done = Boolean(progress.records[d]?.speakingCompletedAt);
                  return (
                    <option key={d} value={d}>
                      Ngày {d} {done ? '✓' : ''}
                    </option>
                  );
                })}
              </select>
              <button
                type="button"
                disabled={selectedDay >= 210}
                onClick={() => changeDay(selectedDay + 1)}
                className="rounded-xl p-2 hover:bg-white/15 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Link
              to={`/listening?day=${selectedDay}`}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2.5 text-xs font-extrabold text-rose-700 shadow-sm hover:bg-rose-50"
            >
              <Headphones className="h-3.5 w-3.5" />
              Daily Listening
            </Link>
          </div>
        </div>
      </div>

      {/* Mode Switcher: Daily Speaking vs Interactive AI Conversation */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setModeTab('daily')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
            modeTab === 'daily'
              ? 'bg-rose-600 text-white shadow-sm shadow-rose-500/20'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <Mic className="h-4 w-4" />
          Luyện Nói Hàng Ngày (Ngày {selectedDay}/210)
        </button>
        <button
          type="button"
          onClick={() => setModeTab('conversation')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
            modeTab === 'conversation'
              ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          Hội Thoại AI Partner (7 tình huống)
        </button>
      </div>

      {modeTab === 'conversation' ? (
        <AiConversationPartner
          currentDay={selectedDay}
          learnerLevel={lesson?.level || 'Beginner'}
          recommendedSpeed={effectiveSpeed}
        />
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-5 w-5 animate-spin text-rose-600" />
          Đang tải bài luyện nói Ngày {selectedDay}...
        </div>
      ) : error || !lesson ? (
        <div className="flex items-center gap-3 rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error || 'Không có dữ liệu bài học.'}</span>
        </div>
      ) : (
        <>
          {/* 5-Step Progress Pills */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {STEP_LABELS.map((item) => {
              const active = step === item.step;
              const unlocked = item.step <= 3 || Boolean(attempt1);
              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => unlocked && setStep(item.step)}
                  className={`rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                    active
                      ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                      : unlocked
                        ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* STEP 1: WARM-UP */}
          {step === 1 && (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div>
                <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                  Bước 1 / 5 — Khởi động phản xạ nói (Warm-up)
                </span>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Nghe từng câu hỏi đơn giản dưới đây và tự trả lời thành tiếng bằng câu hoàn chỉnh (không cần dịch từng chữ).
                </p>
              </div>

              <div className="space-y-3">
                {lesson.speaking.warmUpQuestions.map((wq, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {idx + 1}. {wq.en}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">{wq.vi}</div>
                        <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                          <Lightbulb className="h-3.5 w-3.5" /> Gợi ý mở câu: {wq.starterHint}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => speakEnglish(wq.en, 'en-US', effectiveSpeed)}
                          className="rounded-xl border border-slate-200 bg-white p-2 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900"
                          title="Nghe câu hỏi"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setWarmUpDone((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                            warmUpDone[idx]
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          {warmUpDone[idx] ? 'Đã nói ✓' : 'Đánh dấu đã nói'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-rose-700"
                >
                  Sang Bước 2: Luyện phát âm 5 câu mẫu
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: PRONUNCIATION PRACTICE (5 SENTENCES) */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                  Bước 2 / 5 — Luyện phát âm 5 câu thông dụng (AI nghe &amp; chấm Đạt / Chưa đạt)
                </span>
                <p className="mt-2 text-xs text-slate-500">
                  Nghe giọng Mỹ chuẩn, bấm ghi âm đọc lại từng câu. AI sẽ nghe trực tiếp bản ghi âm của bạn để chấm <strong>Đạt</strong> hay <strong>Chưa đạt</strong> và chỉ rõ từ cần sửa.
                </p>

                <div className="mt-4 space-y-4">
                  {lesson.speaking.pronunciationSentences.map((sent, idx) => {
                    const key = `pron-${idx}`;
                    const checkRes = pronResults[idx];
                    return (
                      <div
                        key={idx}
                        className={`rounded-2xl border p-4 transition ${
                          checkRes?.passed
                            ? 'border-emerald-300 bg-emerald-50/30 dark:border-emerald-800/70 dark:bg-emerald-950/15'
                            : checkRes && !checkRes.passed
                              ? 'border-rose-300 bg-rose-50/20 dark:border-rose-900/60 dark:bg-rose-950/10'
                              : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                                {idx + 1}. {sent.text}
                              </span>
                              {checkRes && (
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                                    checkRes.passed
                                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                      : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                                  }`}
                                >
                                  {checkRes.passed ? '✓ ĐẠT' : '✗ CHƯA ĐẠT'}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">{sent.vi}</div>
                            <div className="mt-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                              🎯 Mẹo phát âm Mỹ: {sent.focusTip}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => speakEnglish(sent.text, 'en-US', effectiveSpeed)}
                              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                            >
                              <Volume2 className="h-3.5 w-3.5" /> Mẫu
                            </button>
                            <button
                              type="button"
                              onClick={() => speakEnglish(sent.text, 'en-US', 0.72)}
                              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            >
                              Chậm
                            </button>
                            <button
                              type="button"
                              disabled={savedKeys[key]}
                              onClick={() =>
                                handleSaveToSRS(key, 'pronunciation', sent.text, sent.vi, sent.focusTip)
                              }
                              className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-indigo-600 disabled:text-emerald-600 dark:border-slate-700 dark:bg-slate-900"
                              title="Lưu câu khó phát âm vào SRS"
                            >
                              {savedKeys[key] ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <BookmarkPlus className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="mt-3">
                          <VoiceRecorder
                            key={`pron-rec-${selectedDay}-${idx}`}
                            compact
                            expectedSentence={sent.text}
                            allowManualInput={false}
                            buttonLabel="Nói câu này để AI chấm"
                            onComplete={(res) =>
                              handleCheckPronunciationSentence(idx, sent.text, sent.focusTip, res)
                            }
                          />
                          <SentenceCheckBadge
                            targetSentence={sent.text}
                            loading={pronLoading[idx]}
                            result={pronResults[idx]}
                            error={pronErrors[idx]}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Đã đạt:{' '}
                    <strong className="text-emerald-600 dark:text-emerald-400">
                      {Object.values(pronResults).filter((r) => r.passed).length}/5 câu
                    </strong>{' '}
                    (đã thử {Object.keys(pronResults).length}/5)
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-rose-700"
                  >
                    Sang Bước 3: Thử thách nói chính
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SPEAKING CHALLENGE (ATTEMPT 1) */}
          {step === 3 && (
            <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                    Bước 3 / 5 — Thử thách nói (Lần 1) • Mục tiêu: {lesson.speakingTargetLabel}
                  </span>
                  <h2 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                    {lesson.speaking.challengeTopic}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {lesson.speaking.challengePromptVi}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuidedStarters((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {showGuidedStarters ? 'Ẩn khung gợi ý' : 'Hiện khung gợi ý câu'}
                </button>
              </div>

              {/* Guiding questions */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {lesson.speaking.challengeQuestions.map((cq, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        Q{idx + 1}: {cq.en}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakEnglish(cq.en, 'en-US', effectiveSpeed)}
                        className="shrink-0 rounded-lg p-1 text-indigo-600 hover:bg-indigo-50"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{cq.vi}</div>
                    {showGuidedStarters && (
                      <div className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:bg-slate-900 dark:text-indigo-300">
                        Khung gợi ý: “{cq.guidedStarter}”
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {evalError && (
                <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  {evalError}
                </div>
              )}

              <VoiceRecorder
                key={`challenge-1-${selectedDay}`}
                buttonLabel="Bắt đầu nói Lần 1 (Micro)"
                submitLabel={evaluating ? 'Đang chấm điểm AI...' : 'Chấm điểm & Nhận phản hồi AI'}
                placeholder="Trả lời tất cả các câu hỏi gợi ý trên bằng câu tiếng Anh hoàn chỉnh (tránh chỉ trả lời 1-2 từ)..."
                onComplete={(res) => runEvaluation(res, false)}
              />

              {evaluating && (
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang phân tích ngữ pháp, từ vựng, độ trôi chảy và gợi ý câu tự nhiên...
                </div>
              )}
            </div>
          )}

          {/* STEP 4: AI SPEAKING FEEDBACK */}
          {step === 4 && attempt1?.feedback && (
            <div className="space-y-5">
              {renderFeedbackCard(attempt1.feedback, 'Phản hồi Lần 1')}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Hãy đọc kỹ phần góp ý ở trên rồi chuyển sang <strong>Bước 5: Nói lại lần 2</strong> để thấy sự tiến bộ rõ rệt!
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      persistSpeakingProgress(attempt1, attempt1);
                      setStep(5);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-rose-700"
                  >
                    Sang Bước 5: Nói lại &amp; So sánh Lần 1 vs Lần 2
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: REPEAT & IMPROVE (ATTEMPT 2 + COMPARISON) */}
          {step === 5 && attempt1 && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  Bước 5 / 5 — Nói lại &amp; So sánh tiến bộ (Repeat &amp; Improve)
                </span>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  Áp dụng các cụm diễn đạt tự nhiên và sửa lỗi từ Bước 4 để ghi âm <strong>Lần 2</strong>. Hệ thống sẽ so sánh trực tiếp Lần 1 và Lần 2.
                </p>

                <div className="mt-4">
                  <VoiceRecorder
                    key={`challenge-2-${selectedDay}`}
                    buttonLabel="Ghi âm Lần 2 (Cải thiện)"
                    submitLabel={evaluating ? 'Đang chấm Lần 2...' : 'Chấm điểm & So sánh Lần 2'}
                    placeholder="Nói lại chủ đề hôm nay trôi chảy và tự nhiên hơn lần đầu..."
                    onComplete={(res) => runEvaluation(res, true)}
                  />
                </div>
              </div>

              {/* Side-by-side Attempt 1 vs Attempt 2 Comparison */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase text-slate-500">
                      Lần 1 (Trước khi sửa)
                    </span>
                    <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-extrabold text-slate-800 dark:bg-slate-800 dark:text-white">
                      {attempt1.feedback?.overallScore || 0}/100
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    “{attempt1.transcript}”
                  </p>
                  <div className="mt-3 text-xs text-slate-500">
                    {attempt1.metrics.wordCount} từ • ~{attempt1.metrics.wordsPerMinute} từ/phút •{' '}
                    {attempt1.metrics.durationSeconds}s
                  </div>
                  {attempt1Audio && <audio controls src={attempt1Audio} className="mt-3 h-8 w-full" />}
                </div>

                <div className="rounded-3xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                      Lần 2 (Sau khi cải thiện)
                    </span>
                    {attempt2?.feedback && (
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-xl bg-emerald-600 px-2.5 py-1 text-xs font-extrabold text-white">
                          {attempt2.feedback.overallScore}/100
                        </span>
                        {attempt1.feedback && (
                          <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                            {attempt2.feedback.overallScore - attempt1.feedback.overallScore >= 0
                              ? `+${attempt2.feedback.overallScore - attempt1.feedback.overallScore}`
                              : attempt2.feedback.overallScore - attempt1.feedback.overallScore}{' '}
                            điểm
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {attempt2 ? (
                    <>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                        “{attempt2.transcript}”
                      </p>
                      <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                        {attempt2.metrics.wordCount} từ • ~{attempt2.metrics.wordsPerMinute} từ/phút •{' '}
                        {attempt2.metrics.durationSeconds}s
                      </div>
                      {attempt2Audio && (
                        <audio controls src={attempt2Audio} className="mt-3 h-8 w-full" />
                      )}
                    </>
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Bấm ghi âm Lần 2 ở khung trên để so sánh trực tiếp độ trôi chảy &amp; điểm số!
                    </div>
                  )}
                </div>
              </div>

              {attempt2?.feedback && renderFeedbackCard(attempt2.feedback, 'Phản hồi Lần 2')}

              {/* Completion Banner */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-indigo-600 to-emerald-600 p-5 text-white shadow-md">
                <div className="flex items-center gap-3">
                  <Trophy className="h-8 w-8 shrink-0 text-amber-300" />
                  <div>
                    <div className="text-sm font-extrabold">
                      {sessionSaved
                        ? `Đã lưu tiến độ Daily Speaking — Ngày ${selectedDay}/210!`
                        : `Hoàn tất luyện nói Ngày ${selectedDay}`}
                    </div>
                    <div className="text-xs text-white/85">
                      Chuỗi ngày học: {progress.streakDays} ngày • Tiếp tục luyện Hội thoại AI hoặc sang Ngày {Math.min(210, selectedDay + 1)}.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setModeTab('conversation')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur hover:bg-white/25"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Luyện Hội thoại AI
                  </button>
                  <Link
                    to="/progress"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-indigo-700 hover:bg-indigo-50"
                  >
                    <BarChart3 className="h-3.5 w-3.5" />
                    Xem Tiến độ 7 tháng
                  </Link>
                  {selectedDay < 210 && (
                    <button
                      type="button"
                      onClick={() => changeDay(selectedDay + 1)}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-300 px-4 py-2 text-xs font-extrabold text-slate-900 hover:bg-amber-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Ngày {selectedDay + 1}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
