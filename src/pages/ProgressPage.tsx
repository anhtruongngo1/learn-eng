import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Flame,
  Clock,
  Headphones,
  Mic,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Volume2,
  Trash2,
  ArrowRight,
  Brain,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  MonthRoadmapInfo,
  SRS_INTERVAL_DAYS,
  SRSReviewCategory,
  SRSReviewItem,
} from '../types/dailyLS';
import {
  deleteSRSItem,
  fetchDailyLSRoadmap,
  getDueSRSItems,
  getMonthForDay,
  loadDailyLSProgress,
  loadSRSItems,
  pushDailyLSSRSToFirebase,
  reviewSRSItem,
} from '../lib/dailyLSStorage';
import { speakEnglish } from '../lib/speech';
import { useApp } from '../context/AppContext';

type MainTab = 'dashboard' | 'srs';
type ChartRange = 'weekly' | 'monthly';

const CATEGORY_LABELS: Record<SRSReviewCategory, string> = {
  listening_sentence: 'Câu nghe khó',
  vocab_expression: 'Từ vựng & Cụm từ',
  pronunciation: 'Phát âm',
  speaking_expression: 'Diễn đạt nói',
  grammar_mistake: 'Lỗi ngữ pháp',
};

function formatDurationMinutes(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} phút`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${h}g ${rem}p`;
}

interface SimpleBarChartProps {
  title: string;
  subtitle: string;
  accentClass: string;
  data: Array<{ label: string; value: number; hasData: boolean }>;
  unit: string;
}

const SimpleBarChart: React.FC<SimpleBarChartProps> = ({
  title,
  subtitle,
  accentClass,
  data,
  unit,
}) => {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      <div className="mt-5 flex h-44 items-end gap-2">
        {data.map((d, idx) => (
          <div key={idx} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500">
              {d.hasData ? `${d.value}${unit}` : '—'}
            </span>
            <div className="flex h-28 w-full items-end rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <div
                className={`w-full rounded-lg transition-all duration-500 ${
                  d.hasData ? accentClass : 'bg-slate-200 dark:bg-slate-700'
                }`}
                style={{ height: `${d.hasData ? Math.max(10, Math.min(100, d.value)) : 6}%` }}
              />
            </div>
            <span className="truncate text-[10px] font-semibold text-slate-500">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProgressPage: React.FC = () => {
  const { user, isOnline } = useApp();
  const [tab, setTab] = useState<MainTab>('dashboard');
  const [chartRange, setChartRange] = useState<ChartRange>('weekly');
  const [roadmap, setRoadmap] = useState<MonthRoadmapInfo[]>([]);
  const [progress] = useState(loadDailyLSProgress);
  const [srsItems, setSrsItems] = useState<SRSReviewItem[]>(loadSRSItems);
  const [srsCategoryFilter, setSrsCategoryFilter] = useState<'all' | SRSReviewCategory>('all');
  const [expandedMonth, setExpandedMonth] = useState<number>(getMonthForDay(progress.currentDay));
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchDailyLSRoadmap().then(setRoadmap).catch(() => {});
  }, []);

  const recordsList = useMemo(
    () => Object.values(progress.records).sort((a, b) => a.day - b.day),
    [progress.records]
  );

  const stats = useMemo(() => {
    const listeningRecs = recordsList.filter((r) => typeof r.listeningAccuracy === 'number');
    const speakingRecs = recordsList.filter((r) => typeof r.speakingScore === 'number');
    const avgListening =
      listeningRecs.length > 0
        ? Math.round(
            listeningRecs.reduce((s, r) => s + (r.listeningAccuracy || 0), 0) /
              listeningRecs.length
          )
        : 0;
    const avgSpeaking =
      speakingRecs.length > 0
        ? Math.round(
            speakingRecs.reduce((s, r) => s + (r.speakingScore || 0), 0) / speakingRecs.length
          )
        : 0;
    const completedExercises = listeningRecs.length + speakingRecs.length;
    const completedFullDays = recordsList.filter(
      (r) => r.listeningCompletedAt && r.speakingCompletedAt
    ).length;

    return {
      avgListening,
      avgSpeaking,
      listeningDone: listeningRecs.length,
      speakingDone: speakingRecs.length,
      completedExercises,
      completedFullDays,
    };
  }, [recordsList]);

  const listeningChartData = useMemo(() => {
    if (chartRange === 'monthly') {
      return [1, 2, 3, 4, 5, 6, 7].map((m) => {
        const recs = recordsList.filter(
          (r) => r.month === m && typeof r.listeningAccuracy === 'number'
        );
        const avg =
          recs.length > 0
            ? Math.round(recs.reduce((s, r) => s + (r.listeningAccuracy || 0), 0) / recs.length)
            : 0;
        return { label: `T${m}`, value: avg, hasData: recs.length > 0 };
      });
    }

    const startDay = Math.max(1, progress.currentDay - 6);
    return Array.from({ length: 7 }, (_, i) => {
      const d = startDay + i;
      const rec = progress.records[d];
      return {
        label: `N${d}`,
        value: rec?.listeningAccuracy || 0,
        hasData: typeof rec?.listeningAccuracy === 'number',
      };
    });
  }, [chartRange, recordsList, progress.currentDay, progress.records]);

  const speakingChartData = useMemo(() => {
    if (chartRange === 'monthly') {
      return [1, 2, 3, 4, 5, 6, 7].map((m) => {
        const recs = recordsList.filter((r) => r.month === m && typeof r.speakingScore === 'number');
        const avg =
          recs.length > 0
            ? Math.round(recs.reduce((s, r) => s + (r.speakingScore || 0), 0) / recs.length)
            : 0;
        return { label: `T${m}`, value: avg, hasData: recs.length > 0 };
      });
    }

    const startDay = Math.max(1, progress.currentDay - 6);
    return Array.from({ length: 7 }, (_, i) => {
      const d = startDay + i;
      const rec = progress.records[d];
      return {
        label: `N${d}`,
        value: rec?.speakingScore || 0,
        hasData: typeof rec?.speakingScore === 'number',
      };
    });
  }, [chartRange, recordsList, progress.currentDay, progress.records]);

  const dueSRS = useMemo(() => getDueSRSItems(srsItems), [srsItems]);

  const filteredSRS = useMemo(() => {
    if (srsCategoryFilter === 'all') return srsItems;
    return srsItems.filter((it) => it.category === srsCategoryFilter);
  }, [srsItems, srsCategoryFilter]);

  const handleReviewRating = (id: string, rating: 'again' | 'good' | 'easy') => {
    const next = reviewSRSItem(id, rating);
    setSrsItems(next);
    setRevealedIds((prev) => ({ ...prev, [id]: false }));
    if (user && isOnline) {
      pushDailyLSSRSToFirebase(user.id, next).catch(() => {});
    }
  };

  const handleDeleteSRS = (id: string) => {
    const next = deleteSRSItem(id);
    setSrsItems(next);
    if (user && isOnline) {
      pushDailyLSSRSToFirebase(user.id, next).catch(() => {});
    }
  };

  const currentMonthNum = getMonthForDay(progress.currentDay);
  const currentMonthInfo = roadmap.find((m) => m.month === currentMonthNum);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-900 p-6 text-white shadow-lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
              <BarChart3 className="h-3.5 w-3.5 text-amber-300" />
              Lộ Trình Daily Listening &amp; Speaking — 7 Tháng (210 Ngày)
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold sm:text-3xl">
              Ngày {progress.currentDay}/210 • Tháng {currentMonthNum}/7
            </h1>
            <p className="mt-1 text-sm text-indigo-200">
              Trình độ mục tiêu hiện tại:{' '}
              <strong>{currentMonthInfo?.level || 'Beginner'}</strong> —{' '}
              {currentMonthInfo?.titleVi || 'Nền tảng Nghe & Nói tiếng Anh Mỹ'}
            </p>
            <p className="mt-1 text-[11px] text-indigo-300/90">
              * Đây là lộ trình mục tiêu luyện tập giao tiếp hằng ngày (~30 phút/ngày), không phải chứng chỉ CEFR chính thức.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/listening?day=${progress.currentDay}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-indigo-800 shadow-sm hover:bg-indigo-50"
            >
              <Headphones className="h-4 w-4" />
              Nghe Ngày {progress.currentDay}
            </Link>
            <Link
              to={`/speaking?day=${progress.currentDay}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-rose-600"
            >
              <Mic className="h-4 w-4" />
              Nói Ngày {progress.currentDay}
            </Link>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('dashboard')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
            tab === 'dashboard'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          Tiến độ &amp; Biểu đồ 7 tháng
        </button>
        <button
          type="button"
          onClick={() => setTab('srs')}
          className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
            tab === 'srs'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          <Brain className="h-4 w-4" />
          Ôn tập ngắt quãng SRS ({dueSRS.length} đến hạn / {srsItems.length} mục)
        </button>
      </div>

      {tab === 'dashboard' ? (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Chuỗi ngày học</span>
                <Flame className="h-4 w-4 text-orange-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {progress.streakDays} ngày
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {stats.completedFullDays} ngày trọn bộ Nghe+Nói
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Điểm Nghe TB</span>
                <Headphones className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {stats.listeningDone > 0 ? `${stats.avgListening}%` : '—'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {stats.listeningDone}/210 buổi Nghe
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Điểm Nói TB</span>
                <Mic className="h-4 w-4 text-rose-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {stats.speakingDone > 0 ? `${stats.avgSpeaking}/100` : '—'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {stats.speakingDone}/210 buổi Nói
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Tổng thời gian</span>
                <Clock className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatDurationMinutes(progress.totalTimeSeconds)}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Mục tiêu: ~30 phút/ngày</div>
            </div>

            <div className="col-span-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-1 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                <span>Bài đã hoàn thành</span>
                <CheckCircle2 className="h-4 w-4 text-sky-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {stats.completedExercises}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Phiên Nghe &amp; Nói</div>
            </div>
          </div>

          {/* Adaptive Engine Card */}
          <div className="rounded-3xl border border-indigo-200 bg-indigo-50/70 p-5 dark:border-indigo-900/50 dark:bg-indigo-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-indigo-900 dark:text-indigo-200">
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Hệ thống thích ứng độ khó tự động (Adaptive Difficulty)
              </div>
              <span className="rounded-xl bg-white px-3 py-1 text-xs font-extrabold text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300">
                Chế độ:{' '}
                {progress.adaptation.mode === 'easier'
                  ? 'Hỗ trợ tốc độ chậm (-0.10x)'
                  : progress.adaptation.mode === 'challenging'
                    ? 'Tăng tốc phản xạ (+0.06x)'
                    : 'Chuẩn lộ trình'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-indigo-900/80 dark:text-indigo-200/80">
              {progress.adaptation.reasonVi}
            </p>
          </div>

          {/* Separate Listening & Speaking Charts */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Biểu đồ tiến bộ Nghe &amp; Nói riêng biệt
              </h2>
              <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setChartRange('weekly')}
                  className={`rounded-lg px-3 py-1 text-xs font-bold ${
                    chartRange === 'weekly'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  Theo tuần (7 ngày)
                </button>
                <button
                  type="button"
                  onClick={() => setChartRange('monthly')}
                  className={`rounded-lg px-3 py-1 text-xs font-bold ${
                    chartRange === 'monthly'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                      : 'text-slate-500'
                  }`}
                >
                  Theo tháng (T1–T7)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <SimpleBarChart
                title="Biểu đồ Daily Listening (Độ chính xác %)"
                subtitle={
                  chartRange === 'weekly'
                    ? '7 ngày quanh ngày học hiện tại'
                    : 'Trung bình từng tháng trong lộ trình 7 tháng'
                }
                accentClass="bg-gradient-to-t from-indigo-600 to-sky-400"
                data={listeningChartData}
                unit="%"
              />
              <SimpleBarChart
                title="Biểu đồ Daily Speaking (Điểm đánh giá /100)"
                subtitle={
                  chartRange === 'weekly'
                    ? '7 ngày quanh ngày học hiện tại'
                    : 'Trung bình từng tháng trong lộ trình 7 tháng'
                }
                accentClass="bg-gradient-to-t from-rose-600 to-amber-400"
                data={speakingChartData}
                unit=""
              />
            </div>
          </div>

          {/* 7-Month Interactive Roadmap */}
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Lộ trình chi tiết 7 Tháng (210 Ngày)
            </h2>
            <div className="space-y-3">
              {roadmap.map((m) => {
                const daysInMonth = Array.from({ length: 30 }, (_, i) => m.dayStart + i);
                const doneCount = daysInMonth.filter(
                  (d) =>
                    progress.records[d]?.listeningCompletedAt ||
                    progress.records[d]?.speakingCompletedAt
                ).length;
                const pct = Math.round((doneCount / 30) * 100);
                const isOpen = expandedMonth === m.month;

                return (
                  <div
                    key={m.month}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedMonth(isOpen ? 0 : m.month)}
                      className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            Tháng {m.month} • Ngày {m.dayStart}–{m.dayEnd}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {m.level}
                          </span>
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {doneCount}/30 ngày ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
                          {m.titleVi}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {m.topics.map((t) => (
                            <span
                              key={t}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-5 w-5 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-5 w-5 shrink-0 text-slate-400" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="border-t border-slate-100 p-5 dark:border-slate-800">
                        <div className="mb-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                          <div className="rounded-2xl bg-indigo-50/60 p-3 dark:bg-indigo-950/30">
                            <strong className="text-indigo-700 dark:text-indigo-300">
                              🎧 Trọng tâm Nghe:
                            </strong>{' '}
                            <span className="text-slate-600 dark:text-slate-300">
                              {m.listeningFocus}
                            </span>
                          </div>
                          <div className="rounded-2xl bg-rose-50/60 p-3 dark:bg-rose-950/30">
                            <strong className="text-rose-700 dark:text-rose-300">
                              🎙️ Trọng tâm Nói ({m.targetSpeakingDuration}):
                            </strong>{' '}
                            <span className="text-slate-600 dark:text-slate-300">
                              {m.speakingFocus}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                          {daysInMonth.map((d) => {
                            const rec = progress.records[d];
                            const hasL = Boolean(rec?.listeningCompletedAt);
                            const hasS = Boolean(rec?.speakingCompletedAt);
                            const isCurrent = d === progress.currentDay;
                            return (
                              <Link
                                key={d}
                                to={`/listening?day=${d}`}
                                className={`flex flex-col items-center justify-center rounded-xl border p-2 text-center transition hover:border-indigo-400 ${
                                  hasL && hasS
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                                    : isCurrent
                                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                                      : 'border-slate-200 bg-slate-50/70 text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200'
                                }`}
                                title={`Ngày ${d} — Nghe: ${hasL ? 'Xong' : 'Chưa'} | Nói: ${hasS ? 'Xong' : 'Chưa'}`}
                              >
                                <span className="text-xs font-extrabold">N{d}</span>
                                <div className="mt-1 flex gap-1">
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      hasL ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-600'
                                    }`}
                                  />
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      hasS ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-600'
                                    }`}
                                  />
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* SPACED REPETITION REVIEW (1 -> 3 -> 7 -> 14 DAYS) */
        <div className="space-y-5">
          {/* Due Today Section */}
          <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                  <RefreshCw className="h-4 w-4" />
                  Cần ôn tập hôm nay ({dueSRS.length} mục)
                </h2>
                <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                  Chu kỳ lặp lại ngắt quãng thông minh: <strong>1 ngày → 3 ngày → 7 ngày → 14 ngày</strong>.
                </p>
              </div>
            </div>

            {dueSRS.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-white/80 p-5 text-center text-sm text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                {srsItems.length === 0
                  ? 'Chưa có mục ôn tập nào. Khi học Daily Listening & Speaking, hãy bấm nút "Lưu SRS" ở các câu nghe khó, từ vựng hay hoặc lỗi ngữ pháp!'
                  : 'Tuyệt vời! Bạn đã hoàn thành hết các mục đến hạn ôn tập hôm nay.'}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {dueSRS.map((item) => {
                  const revealed = Boolean(revealedIds[item.id]);
                  const nextGoodDays =
                    SRS_INTERVAL_DAYS[Math.min(SRS_INTERVAL_DAYS.length - 1, item.intervalStep + 1)];
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          {CATEGORY_LABELS[item.category]} • Ngày {item.day}
                        </span>
                        <button
                          type="button"
                          onClick={() => speakEnglish(item.correctForm || item.en, 'en-US', 0.9)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-300"
                        >
                          <Volume2 className="h-3.5 w-3.5" /> Nghe (en-US)
                        </button>
                      </div>

                      <div className="mt-2.5 text-base font-extrabold text-slate-900 dark:text-white">
                        {item.en}
                      </div>

                      {!revealed ? (
                        <button
                          type="button"
                          onClick={() => setRevealedIds((prev) => ({ ...prev, [item.id]: true }))}
                          className="mt-3 inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                        >
                          Hiện nghĩa &amp; đáp án chuẩn
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <div className="mt-3 space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                          {item.correctForm && (
                            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              Chuẩn tự nhiên: {item.correctForm}
                            </div>
                          )}
                          <div className="text-sm text-slate-700 dark:text-slate-200">{item.vi}</div>
                          {item.note && <div className="text-xs text-slate-500">{item.note}</div>}

                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleReviewRating(item.id, 'again')}
                              className="rounded-xl bg-rose-100 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-200 dark:bg-rose-500/20 dark:text-rose-300"
                            >
                              Chưa nhớ (Ôn lại sau 1 ngày)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReviewRating(item.id, 'good')}
                              className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                            >
                              Nhớ tốt (Sau {nextGoodDays} ngày)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReviewRating(item.id, 'easy')}
                              className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              Quá dễ (Tăng nhanh chu kỳ)
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* All Saved SRS Items */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Kho lưu ôn tập ngắt quãng ({filteredSRS.length})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSrsCategoryFilter('all')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    srsCategoryFilter === 'all'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Tất cả
                </button>
                {(Object.keys(CATEGORY_LABELS) as SRSReviewCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSrsCategoryFilter(cat)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      srsCategoryFilter === cat
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>

            {filteredSRS.length === 0 ? (
              <p className="mt-6 text-center text-xs text-slate-500">
                Chưa có mục nào trong danh mục này.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {filteredSRS.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Chu kỳ: {SRS_INTERVAL_DAYS[item.intervalStep]} ngày • Ôn tiếp:{' '}
                          {new Date(item.nextReviewAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white">{item.en}</div>
                      {item.correctForm && (
                        <div className="text-emerald-700 dark:text-emerald-400">
                          → {item.correctForm}
                        </div>
                      )}
                      <div className="text-slate-500">{item.vi}</div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakEnglish(item.correctForm || item.en, 'en-US', 0.9)}
                        className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSRS(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600"
                        title="Xóa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
