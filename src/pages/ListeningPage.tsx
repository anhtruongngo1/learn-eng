import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Headphones,
  CheckCircle2,
  XCircle,
  Volume2,
  BookmarkPlus,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  Sparkles,
  Mic,
  Eye,
  EyeOff,
  Trophy,
  Gauge,
  Calendar,
} from 'lucide-react';
import { DailyLesson, MonthRoadmapInfo, SentenceCheckResult } from '../types/dailyLS';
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
import { normalizeAnswer } from '../lib/answerCheck';
import {
  evaluateSentenceSpeakingOffline,
  evaluateSentenceSpeakingWithGemini,
} from '../lib/gemini';
import { speakEnglish, stopSpeaking } from '../lib/speech';
import { DailyAudioPlayer } from '../components/DailyAudioPlayer';
import { VoiceRecorder, VoiceRecordingResult } from '../components/VoiceRecorder';
import { SentenceCheckBadge } from '../components/SentenceCheckBadge';
import { useApp } from '../context/AppContext';

type ListeningStep = 1 | 2 | 3 | 4 | 5;

const STEP_LABELS: Array<{ step: ListeningStep; label: string }> = [
  { step: 1, label: '1. Nghe không phụ đề' },
  { step: 2, label: '2. Nghe hiểu' },
  { step: 3, label: '3. Phụ đề & Từ vựng' },
  { step: 4, label: '4. Shadowing' },
  { step: 5, label: '5. Tổng kết' },
];

export const ListeningPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isOnline, geminiSettings, activeGeminiModel } = useApp();

  const [progress, setProgress] = useState(loadDailyLSProgress);
  const initialDay = Number(searchParams.get('day')) || progress.currentDay || 1;
  const [selectedDay, setSelectedDay] = useState<number>(Math.max(1, Math.min(210, initialDay)));

  const [roadmap, setRoadmap] = useState<MonthRoadmapInfo[]>([]);
  const [lesson, setLesson] = useState<DailyLesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 5-Step flow state
  const [step, setStep] = useState<ListeningStep>(1);
  const [listenedOnce, setListenedOnce] = useState(false);
  const [mainIdeaPick, setMainIdeaPick] = useState('');
  const [mainIdeaChecked, setMainIdeaChecked] = useState(false);

  // Step 2: Comprehension
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [compSubmitted, setCompSubmitted] = useState(false);

  // Step 3: Subtitles & Vocab
  const [showViSub, setShowViSub] = useState(true);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [savedCountThisSession, setSavedCountThisSession] = useState(0);

  // Step 4: Shadowing
  const [shadowIndex, setShadowIndex] = useState(0);
  const [shadowSpeed, setShadowSpeed] = useState(0.88);
  const [shadowResults, setShadowResults] = useState<Record<number, SentenceCheckResult>>({});
  const [shadowLoading, setShadowLoading] = useState<Record<number, boolean>>({});
  const [shadowErrors, setShadowErrors] = useState<Record<number, string>>({});

  // Step 5: Completion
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
    setListenedOnce(false);
    setMainIdeaPick('');
    setMainIdeaChecked(false);
    setAnswers({});
    setCompSubmitted(false);
    setShadowIndex(0);
    setShadowResults({});
    setShadowLoading({});
    setShadowErrors({});
    setSessionSaved(false);
    setSavedKeys({});
    setSavedCountThisSession(0);
    sessionStartRef.current = Date.now();
    stopSpeaking();

    fetchDailyLessonByDay(selectedDay)
      .then((data) => {
        if (cancelled) return;
        if (!data) setError(`Không tìm thấy bài học Ngày ${selectedDay}.`);
        else {
          setLesson(data);
          const adaptiveSpd = Math.max(
            0.7,
            Math.min(1.15, Number((data.recommendedSpeed + progress.adaptation.speedDelta).toFixed(2)))
          );
          setShadowSpeed(adaptiveSpd);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Lỗi tải bài nghe.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [selectedDay, progress.adaptation.speedDelta]);

  const changeDay = (nextDay: number) => {
    const safe = Math.max(1, Math.min(210, nextDay));
    setSelectedDay(safe);
    setSearchParams({ day: String(safe) }, { replace: true });
  };

  const currentMonth = getMonthForDay(selectedDay);
  const monthInfo = roadmap.find((m) => m.month === currentMonth);

  const effectiveSpeed = useMemo(() => {
    if (!lesson) return 0.9;
    return Math.max(
      0.7,
      Math.min(1.15, Number((lesson.recommendedSpeed + progress.adaptation.speedDelta).toFixed(2)))
    );
  }, [lesson, progress.adaptation.speedDelta]);

  const comprehensionResults = useMemo(() => {
    if (!lesson) return [];
    return lesson.listening.questions.map((q) => {
      const userAns = (answers[q.id] || '').trim();
      const normUser = normalizeAnswer(userAns);
      const candidates = [q.correctAnswer, ...(q.acceptableAnswers || [])];
      const correct = Boolean(normUser) && candidates.some((c) => normalizeAnswer(c) === normUser);
      return { question: q, userAns, correct };
    });
  }, [lesson, answers]);

  const compScore = comprehensionResults.filter((r) => r.correct).length;
  const compTotal = comprehensionResults.length;
  const compAccuracy = compTotal > 0 ? Math.round((compScore / compTotal) * 100) : 0;

  const handleSaveToSRS = (
    key: string,
    category: 'listening_sentence' | 'vocab_expression',
    en: string,
    vi: string,
    note?: string
  ) => {
    const nextItems = addSRSItem({
      day: selectedDay,
      category,
      en,
      vi,
      note,
    });
    setSavedKeys((prev) => ({ ...prev, [key]: true }));
    setSavedCountThisSession((c) => c + 1);
    if (user && isOnline) {
      pushDailyLSSRSToFirebase(user.id, nextItems).catch(() => {});
    }
  };

  const handleCheckShadowing = async (
    idx: number,
    targetSentence: string,
    res: VoiceRecordingResult
  ) => {
    setShadowLoading((prev) => ({ ...prev, [idx]: true }));
    setShadowErrors((prev) => ({ ...prev, [idx]: '' }));
    try {
      if (isOnline && geminiSettings.apiKey.trim() && (res.audioBlob || res.transcript.trim())) {
        const result = await evaluateSentenceSpeakingWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          targetSentence,
          audioBlob: res.audioBlob,
          audioMimeType: res.audioMimeType,
          transcript: res.transcript,
        });
        setShadowResults((prev) => ({ ...prev, [idx]: result }));
      } else {
        const offline = evaluateSentenceSpeakingOffline({
          targetSentence,
          transcript: res.transcript,
        });
        setShadowResults((prev) => ({ ...prev, [idx]: offline }));
      }
    } catch (err) {
      const offline = evaluateSentenceSpeakingOffline({
        targetSentence,
        transcript: res.transcript,
      });
      setShadowResults((prev) => ({ ...prev, [idx]: offline }));
      setShadowErrors((prev) => ({
        ...prev,
        [idx]: `AI tạm thời chưa phản hồi (${err instanceof Error ? err.message : 'Lỗi mạng'}). Đã chuyển sang chấm nhanh Offline.`,
      }));
    } finally {
      setShadowLoading((prev) => ({ ...prev, [idx]: false }));
    }
  };

  const handleFinishListening = () => {
    if (!lesson || sessionSaved) {
      setStep(5);
      return;
    }
    const elapsedSec = Math.max(30, Math.round((Date.now() - sessionStartRef.current) / 1000));
    const nextProgress = updateDayRecord(
      progress,
      lesson.day,
      lesson.month,
      {
        listeningScore: compScore,
        listeningTotal: compTotal,
        listeningAccuracy: compAccuracy,
        listeningCompletedAt: new Date().toISOString(),
      },
      elapsedSec,
      compAccuracy
    );
    setProgress(nextProgress);
    setSessionSaved(true);
    setStep(5);

    if (user && isOnline) {
      pushDailyLSProgressToFirebase(user.id, nextProgress).catch(() => {});
    }
  };

  const canEnterStep = (target: ListeningStep): boolean => {
    if (target === 1) return true;
    // Never show transcript (Step 3+) before Step 1 listening attempt is done
    if (target === 2) return listenedOnce || mainIdeaChecked;
    if (target >= 3) return compSubmitted;
    return false;
  };

  const dayRecord = progress.records[selectedDay];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-600 p-6 text-white shadow-lg shadow-indigo-500/15">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                <Headphones className="h-3.5 w-3.5 text-amber-300" />
                Daily Listening • 15 phút/ngày
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                Ngày {selectedDay}/210 • Tháng {currentMonth}/7 ({lesson?.level || monthInfo?.level || 'Beginner'})
              </span>
              {dayRecord?.listeningCompletedAt && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-1 text-xs font-bold text-emerald-100">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đã hoàn thành ({dayRecord.listeningAccuracy}%)
                </span>
              )}
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight">
              {lesson ? lesson.title : `Ngày ${selectedDay} — Luyện nghe tiếng Anh Mỹ`}
            </h1>
            {lesson && (
              <p className="mt-1 text-sm text-indigo-100">
                <strong>Mục tiêu hôm nay:</strong> {lesson.objectiveVi}
              </p>
            )}
          </div>

          {/* Day & Month Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-2xl bg-white/15 p-1 backdrop-blur">
              <button
                type="button"
                disabled={selectedDay <= 1}
                onClick={() => changeDay(selectedDay - 1)}
                className="rounded-xl p-2 hover:bg-white/15 disabled:opacity-40"
                title="Ngày trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <select
                value={currentMonth}
                onChange={(e) => changeDay((Number(e.target.value) - 1) * 30 + 1)}
                className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white outline-none [&>option]:text-slate-900"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((m) => (
                  <option key={m} value={m}>
                    Tháng {m} (N{(m - 1) * 30 + 1}–{m * 30})
                  </option>
                ))}
              </select>
              <select
                value={selectedDay}
                onChange={(e) => changeDay(Number(e.target.value))}
                className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold text-white outline-none [&>option]:text-slate-900"
              >
                {Array.from({ length: 30 }, (_, i) => {
                  const d = (currentMonth - 1) * 30 + i + 1;
                  const done = Boolean(progress.records[d]?.listeningCompletedAt);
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
                title="Ngày sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <Link
              to={`/speaking?day=${selectedDay}`}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2.5 text-xs font-extrabold text-indigo-700 shadow-sm hover:bg-indigo-50"
            >
              <Mic className="h-3.5 w-3.5" />
              Daily Speaking
            </Link>
          </div>
        </div>
      </div>

      {/* Adaptive Difficulty Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-xs dark:border-indigo-900/50 dark:bg-indigo-950/30">
        <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200">
          <Sparkles className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>
            <strong>Điều chỉnh độ khó tự động ({progress.adaptation.mode === 'easier' ? 'Nhẹ nhàng hơn' : progress.adaptation.mode === 'challenging' ? 'Nâng phản xạ' : 'Chuẩn lộ trình'}):</strong>{' '}
            {progress.adaptation.reasonVi}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-bold text-indigo-700 dark:bg-slate-900 dark:text-indigo-300">
          <Gauge className="h-3.5 w-3.5" /> Tốc độ gợi ý: {effectiveSpeed}x
        </span>
      </div>

      {/* 5-Step Progress Bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STEP_LABELS.map((item) => {
          const active = step === item.step;
          const unlocked = canEnterStep(item.step);
          const done =
            (item.step === 1 && (listenedOnce || mainIdeaChecked)) ||
            (item.step === 2 && compSubmitted) ||
            (item.step === 3 && step > 3) ||
            (item.step === 4 && step > 4) ||
            (item.step === 5 && sessionSaved);
          return (
            <button
              key={item.step}
              type="button"
              disabled={!unlocked}
              onClick={() => {
                if (unlocked) {
                  stopSpeaking();
                  setStep(item.step);
                }
              }}
              className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : unlocked
                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100/70 text-slate-400 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-600'
              }`}
            >
              {done && !active && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content States */}
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Đang tải bài nghe Ngày {selectedDay}...
        </div>
      ) : error || !lesson ? (
        <div className="flex items-center gap-3 rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error || 'Không có dữ liệu bài học.'}</span>
        </div>
      ) : (
        <>
          {/* STEP 1: LISTEN WITHOUT SUBTITLES */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4">
                  <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    Bước 1 / 5 — Nghe không phụ đề (Listen without subtitles)
                  </span>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    <strong>Bối cảnh:</strong> {lesson.listening.contextVi}
                  </p>
                </div>

                <DailyAudioPlayer
                  lines={lesson.listening.dialogue}
                  title={lesson.listening.title}
                  durationLabel={lesson.listening.durationLabel}
                  recommendedSpeed={effectiveSpeed}
                  hideTranscriptNotice
                  onFinishedOnce={() => setListenedOnce(true)}
                />

                {/* Main Idea Quick Check */}
                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Câu hỏi ý chính: Sau khi nghe không phụ đề, đoạn hội thoại chủ yếu nói về điều gì?
                  </div>
                  <div className="mt-3 space-y-2">
                    {lesson.listening.mainIdeaOptions.map((opt, idx) => {
                      const selected = mainIdeaPick === opt;
                      const isRight = opt === lesson.listening.mainIdeaAnswer;
                      let cls =
                        'border-slate-200 bg-white hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900';
                      if (!mainIdeaChecked && selected) {
                        cls = 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20 dark:bg-indigo-500/20';
                      } else if (mainIdeaChecked && isRight) {
                        cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200';
                      } else if (mainIdeaChecked && selected && !isRight) {
                        cls = 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setMainIdeaPick(opt);
                            setMainIdeaChecked(true);
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${cls}`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold dark:bg-slate-800">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {listenedOnce
                        ? 'Tuyệt vời! Bạn đã nghe xong lượt đầu tiên.'
                        : 'Hãy bấm Play để nghe trọn vẹn hội thoại trước khi chuyển bước.'}
                    </span>
                    <button
                      type="button"
                      disabled={!listenedOnce && !mainIdeaChecked}
                      onClick={() => {
                        stopSpeaking();
                        setStep(2);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-40"
                    >
                      Sang Bước 2: Trả lời câu hỏi nghe hiểu
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: LISTENING COMPREHENSION */}
          {step === 2 && (
            <div className="space-y-5">
              <DailyAudioPlayer
                lines={lesson.listening.dialogue}
                title={lesson.listening.title}
                durationLabel={lesson.listening.durationLabel}
                recommendedSpeed={effectiveSpeed}
                hideTranscriptNotice={!compSubmitted}
              />

              <div className="space-y-4">
                {comprehensionResults.map(({ question: q, userAns, correct }, idx) => (
                  <div
                    key={q.id}
                    className={`rounded-3xl border bg-white p-5 shadow-sm dark:bg-slate-900 ${
                      compSubmitted
                        ? correct
                          ? 'border-emerald-300 dark:border-emerald-800'
                          : 'border-rose-300 dark:border-rose-800'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        Câu {idx + 1} • {q.type === 'multiple_choice' ? 'Trắc nghiệm' : 'Trả lời ngắn'}
                      </span>
                      {compSubmitted && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            correct ? 'text-emerald-600' : 'text-rose-600'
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

                    <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                      {q.prompt}
                    </p>

                    <div className="mt-3">
                      {q.type === 'multiple_choice' ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {(q.options || []).map((opt, oIdx) => {
                            const selected = userAns === opt;
                            const isRight =
                              normalizeAnswer(opt) === normalizeAnswer(q.correctAnswer);
                            let cls =
                              'border-slate-200 bg-slate-50/70 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800/50';
                            if (!compSubmitted && selected) {
                              cls = 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20 dark:bg-indigo-500/20';
                            } else if (compSubmitted && isRight) {
                              cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/20';
                            } else if (compSubmitted && selected && !isRight) {
                              cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/20';
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                disabled={compSubmitted}
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${cls}`}
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white text-xs font-bold shadow-sm dark:bg-slate-900">
                                  {String.fromCharCode(65 + oIdx)}
                                </span>
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <input
                          type="text"
                          disabled={compSubmitted}
                          value={userAns}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder="Gõ từ khóa hoặc thông tin ngắn bạn nghe được..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                        />
                      )}
                    </div>

                    {compSubmitted && (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">
                          Đáp án đúng: {q.correctAnswer}
                        </div>
                        <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                          {q.explanationVi}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                {!compSubmitted ? (
                  <>
                    <span className="text-xs text-slate-500">
                      Trả lời xong các câu hỏi để mở khóa Transcript ở Bước 3.
                    </span>
                    <button
                      type="button"
                      onClick={() => setCompSubmitted(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      Chấm điểm nghe hiểu
                    </button>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                      Kết quả: <span className="text-indigo-600">{compScore}/{compTotal} ({compAccuracy}%)</span>
                      {compAccuracy < 60 && (
                        <span className="ml-2 text-xs font-semibold text-amber-600">
                          (Gợi ý: nghe kỹ lại phụ đề ở Bước 3 nhé!)
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
                    >
                      Sang Bước 3: Xem phụ đề &amp; Từ vựng
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: LISTEN WITH SUBTITLES & KEY EXPRESSIONS */}
          {step === 3 && (
            <div className="space-y-5">
              <DailyAudioPlayer
                lines={lesson.listening.dialogue}
                title={lesson.listening.title}
                durationLabel={lesson.listening.durationLabel}
                recommendedSpeed={effectiveSpeed}
              />

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Interactive Transcript */}
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Phụ đề hội thoại (Bấm từng câu để nghe lại)
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowViSub((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      {showViSub ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showViSub ? 'Ẩn dịch Việt' : 'Hiện dịch Việt'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {lesson.listening.dialogue.map((line, idx) => {
                      const key = `line-${idx}`;
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 transition hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-800/40"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                                {line.speaker}:
                              </span>
                              <p className="mt-0.5 text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
                                {line.text}
                              </p>
                              {showViSub && (
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  {line.vi}
                                </p>
                              )}
                              {line.highlights && line.highlights.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {line.highlights.map((hl, hIdx) => (
                                    <span
                                      key={hIdx}
                                      className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                                    >
                                      ★ {hl}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => speakEnglish(line.text, 'en-US', effectiveSpeed)}
                                className="rounded-xl border border-slate-200 bg-white p-2 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
                                title="Nghe lại câu này"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                disabled={savedKeys[key]}
                                onClick={() =>
                                  handleSaveToSRS(
                                    key,
                                    'listening_sentence',
                                    line.text,
                                    line.vi,
                                    `Câu nghe khó - Ngày ${selectedDay}`
                                  )
                                }
                                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:text-indigo-600 disabled:text-emerald-600 dark:border-slate-700 dark:bg-slate-900"
                                title="Lưu câu khó vào ôn tập ngắt quãng (SRS)"
                              >
                                {savedKeys[key] ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  <BookmarkPlus className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Key Vocabulary & Expressions */}
                <div className="space-y-4 lg:col-span-5">
                  <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Cụm từ &amp; Cách diễn đạt quan trọng
                    </h3>
                    <div className="mt-3 space-y-2.5">
                      {lesson.listening.keyExpressions.map((exp, idx) => {
                        const key = `exp-${idx}`;
                        return (
                          <div
                            key={idx}
                            className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                                  {exp.term}{' '}
                                  <span className="text-xs font-normal text-slate-400">
                                    {exp.ipa}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                  {exp.meaning}
                                </div>
                                <div className="mt-1 text-xs italic text-slate-500">
                                  “{exp.example}”
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => speakEnglish(exp.term, 'en-US', 0.9)}
                                  className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800"
                                  title="Nghe phát âm"
                                >
                                  <Volume2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={savedKeys[key]}
                                  onClick={() =>
                                    handleSaveToSRS(
                                      key,
                                      'vocab_expression',
                                      exp.term,
                                      exp.meaning,
                                      exp.example
                                    )
                                  }
                                  className="rounded-lg p-1.5 text-slate-500 hover:text-indigo-600 disabled:text-emerald-600"
                                  title="Lưu ôn tập SRS"
                                >
                                  {savedKeys[key] ? (
                                    <CheckCircle2 className="h-4 w-4" />
                                  ) : (
                                    <BookmarkPlus className="h-4 w-4" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-indigo-700"
                    >
                      Sang Bước 4: Luyện Shadowing từng câu
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: SHADOWING */}
          {step === 4 && (
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-extrabold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                      Bước 4 / 5 — Shadowing (Nghe &amp; nhại lại từng câu)
                    </span>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Nghe giọng Mỹ bản xứ từng câu, nhại lại theo đúng ngữ điệu và nối âm. Bạn có thể ghi âm để tự kiểm tra.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                    <Gauge className="h-3.5 w-3.5 text-violet-500" />
                    <select
                      value={shadowSpeed}
                      onChange={(e) => setShadowSpeed(Number(e.target.value))}
                      className="bg-transparent font-bold outline-none"
                    >
                      {[0.7, 0.8, 0.9, 1.0, 1.1].map((s) => (
                        <option key={s} value={s}>
                          {s}x
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Current Shadowing Sentence Card */}
                {lesson.listening.dialogue[shadowIndex] && (
                  <div className="mt-5 space-y-4">
                    <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-5 dark:border-violet-900/50 dark:bg-violet-950/20">
                      <div className="flex items-center justify-between text-xs font-bold text-violet-700 dark:text-violet-300">
                        <span>
                          Câu {shadowIndex + 1} / {lesson.listening.dialogue.length} •{' '}
                          {lesson.listening.dialogue[shadowIndex].speaker}
                        </span>
                        {shadowResults[shadowIndex] && (
                          <span
                            className={`inline-flex items-center gap-1 ${
                              shadowResults[shadowIndex].passed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {shadowResults[shadowIndex].passed ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Đạt ({shadowResults[shadowIndex].score}/100)
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" /> Chưa đạt ({shadowResults[shadowIndex].score}/100)
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 text-lg font-extrabold leading-relaxed text-slate-900 dark:text-white">
                        “{lesson.listening.dialogue[shadowIndex].text}”
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {lesson.listening.dialogue[shadowIndex].vi}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            speakEnglish(
                              lesson.listening.dialogue[shadowIndex].text,
                              'en-US',
                              shadowSpeed
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700"
                        >
                          <Volume2 className="h-4 w-4" />
                          Nghe mẫu ({shadowSpeed}x)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            speakEnglish(lesson.listening.dialogue[shadowIndex].text, 'en-US', 0.72)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-xs font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:bg-slate-900 dark:text-violet-300"
                        >
                          Nghe chậm (0.72x)
                        </button>
                      </div>
                    </div>

                    <VoiceRecorder
                      key={`shadow-${selectedDay}-${shadowIndex}`}
                      compact
                      expectedSentence={lesson.listening.dialogue[shadowIndex].text}
                      allowManualInput={false}
                      buttonLabel="Nói nhại lại để AI chấm Đạt / Chưa đạt"
                      onComplete={(res) =>
                        handleCheckShadowing(
                          shadowIndex,
                          lesson.listening.dialogue[shadowIndex].text,
                          res
                        )
                      }
                    />
                    <SentenceCheckBadge
                      targetSentence={lesson.listening.dialogue[shadowIndex].text}
                      loading={shadowLoading[shadowIndex]}
                      result={shadowResults[shadowIndex]}
                      error={shadowErrors[shadowIndex]}
                    />

                    {/* Sentence navigator */}
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        disabled={shadowIndex <= 0}
                        onClick={() => setShadowIndex((i) => Math.max(0, i - 1))}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
                      >
                        <ChevronLeft className="h-4 w-4" /> Câu trước
                      </button>

                      <div className="flex gap-1.5">
                        {lesson.listening.dialogue.map((_, idx) => {
                          const r = shadowResults[idx];
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setShadowIndex(idx)}
                              className={`h-2.5 w-2.5 rounded-full transition ${
                                idx === shadowIndex
                                  ? 'bg-violet-600 scale-125'
                                  : r?.passed
                                    ? 'bg-emerald-500'
                                    : r && !r.passed
                                      ? 'bg-rose-500'
                                      : 'bg-slate-300 dark:bg-slate-700'
                              }`}
                            />
                          );
                        })}
                      </div>

                      {shadowIndex < lesson.listening.dialogue.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => setShadowIndex((i) => i + 1)}
                          className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-700"
                        >
                          Câu tiếp <ChevronRight className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleFinishListening}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                        >
                          Hoàn tất &amp; Lưu điểm Nghe
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 5: LISTENING REVIEW & SUMMARY */}
          {step === 5 && (
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-600 p-6 text-white shadow-lg">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
                    <Trophy className="h-8 w-8 text-amber-300" />
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                      Hoàn thành Daily Listening — Ngày {selectedDay}/210
                    </div>
                    <div className="mt-1 text-2xl font-extrabold">
                      Điểm nghe hiểu: {compScore}/{compTotal} ({compAccuracy}%)
                    </div>
                    <div className="mt-1 text-xs text-emerald-100">
                      Chuỗi học hiện tại: <strong>{progress.streakDays} ngày</strong> • Đã lưu{' '}
                      <strong>{savedCountThisSession}</strong> mục ôn tập ngắt quãng (SRS)
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to={`/speaking?day=${selectedDay}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-extrabold text-emerald-700 shadow-sm hover:bg-emerald-50"
                  >
                    <Mic className="h-4 w-4" />
                    Tiếp tục Daily Speaking — Ngày {selectedDay} (15 phút)
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/progress"
                    className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold text-white backdrop-blur hover:bg-white/25"
                  >
                    <Calendar className="h-4 w-4" />
                    Xem biểu đồ tiến độ
                  </Link>
                </div>
              </div>

              {/* Recap Answers */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Tổng hợp đáp án bài nghe hôm nay
                </h3>
                <div className="mt-4 space-y-3">
                  {comprehensionResults.map(({ question: q, userAns, correct }, idx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-900 dark:text-white">
                          Câu {idx + 1}: {q.prompt}
                        </span>
                        <span className={correct ? 'text-emerald-600' : 'text-rose-600'}>
                          {correct ? 'Đúng ✓' : 'Sai ✗'}
                        </span>
                      </div>
                      <div className="mt-1 text-slate-600 dark:text-slate-300">
                        Bạn chọn: <strong>{userAns || '(Bỏ trống)'}</strong> • Đáp án đúng:{' '}
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {q.correctAnswer}
                        </strong>
                      </div>
                      <p className="mt-1 text-slate-500">{q.explanationVi}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
