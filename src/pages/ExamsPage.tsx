import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Search,
  Clock,
  Headphones,
  BookOpen,
  PenTool,
  Trophy,
  CheckCircle2,
  Play,
  SlidersHorizontal,
  Calendar,
  History,
  Loader2,
  AlertCircle,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { ExamAttempt, ExamMeta, ExamType, IeltsTrack } from '../types/exam';
import { fetchExamIndex, loadExamAttempts } from '../lib/examStorage';
import { formatExamScoreBadge, formatTimer } from '../lib/examScoring';

type MainTab = 'all' | 'toeic' | 'ielts' | 'history';
type StatusFilter = 'all' | 'unattempted' | 'completed';

export const ExamsPage: React.FC = () => {
  const [exams, setExams] = useState<ExamMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState<ExamAttempt[]>(loadExamAttempts);

  const [mainTab, setMainTab] = useState<MainTab>('all');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [ieltsTrack, setIeltsTrack] = useState<'all' | IeltsTrack>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchExamIndex()
      .then((list) => {
        if (!cancelled) {
          setExams(list);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách đề thi.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    setAttempts(loadExamAttempts());
    return () => {
      cancelled = true;
    };
  }, []);

  const bestAttemptByExam = useMemo(() => {
    const map = new Map<string, ExamAttempt>();
    for (const att of attempts) {
      const prev = map.get(att.examId);
      if (!prev || att.estimatedScore > prev.estimatedScore) {
        map.set(att.examId, att);
      }
    }
    return map;
  }, [attempts]);

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const e of exams) set.add(e.year);
    return Array.from(set).sort((a, b) => b - a);
  }, [exams]);

  const counts = useMemo(() => {
    const toeic = exams.filter((e) => e.examType === 'toeic').length;
    const ielts = exams.filter((e) => e.examType === 'ielts').length;
    const completedIds = new Set(attempts.map((a) => a.examId));
    const bestToeic = attempts
      .filter((a) => a.examType === 'toeic')
      .reduce((max, a) => Math.max(max, a.estimatedScore), 0);
    const bestIelts = attempts
      .filter((a) => a.examType === 'ielts')
      .reduce((max, a) => Math.max(max, a.estimatedScore), 0);
    return {
      total: exams.length,
      toeic,
      ielts,
      completedCount: completedIds.size,
      bestToeic,
      bestIelts,
    };
  }, [exams, attempts]);

  const yearCountMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const e of exams) {
      if (mainTab === 'toeic' && e.examType !== 'toeic') continue;
      if (mainTab === 'ielts' && e.examType !== 'ielts') continue;
      map.set(e.year, (map.get(e.year) || 0) + 1);
    }
    return map;
  }, [exams, mainTab]);

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams.filter((exam) => {
      if (mainTab === 'toeic' && exam.examType !== 'toeic') return false;
      if (mainTab === 'ielts' && exam.examType !== 'ielts') return false;
      if (selectedYear !== 'all' && exam.year !== selectedYear) return false;
      if (mainTab === 'ielts' && ieltsTrack !== 'all' && exam.track !== ieltsTrack) return false;

      const hasDone = bestAttemptByExam.has(exam.id);
      if (statusFilter === 'completed' && !hasDone) return false;
      if (statusFilter === 'unattempted' && hasDone) return false;

      if (!q) return true;
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.subtitle.toLowerCase().includes(q) ||
        exam.theme.toLowerCase().includes(q) ||
        exam.code.toLowerCase().includes(q) ||
        String(exam.year).includes(q) ||
        exam.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [exams, mainTab, selectedYear, ieltsTrack, statusFilter, query, bestAttemptByExam]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<number, ExamMeta[]>();
    for (const exam of filteredExams) {
      const list = groups.get(exam.year) || [];
      list.push(exam);
      groups.set(exam.year, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0] - a[0]);
  }, [filteredExams]);

  const difficultyBadge = (diff: ExamMeta['difficulty']) => {
    if (diff === 'Nâng cao') {
      return 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300';
    }
    if (diff === 'Trung bình') {
      return 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300';
    }
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300';
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-emerald-600 p-6 text-white shadow-lg shadow-indigo-500/15 sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <GraduationCap className="h-3.5 w-3.5 text-amber-300" />
              Kho Luyện Đề Thi Chuẩn Format Quốc Tế (2020 – 2026)
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Luyện Đề TOEIC &amp; IELTS Qua Các Năm
            </h1>
            <p className="mt-2 text-sm text-indigo-100 sm:text-base">
              Trọn bộ <strong>{counts.total || 50} đề thi tuyển chọn</strong> ({counts.toeic || 25} đề TOEIC Listening &amp; Reading + {counts.ielts || 25} đề IELTS Academic &amp; General kèm Writing), tích hợp âm thanh AI, bấm giờ phòng thi, quy đổi điểm chuẩn và giải thích chi tiết từng câu.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 lg:min-w-[290px]">
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur">
              <div className="text-[11px] font-medium text-indigo-100">Đề đã hoàn thành</div>
              <div className="mt-1 text-xl font-extrabold">
                {counts.completedCount}
                <span className="text-sm font-medium text-indigo-200">/{counts.total || 50}</span>
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur">
              <div className="text-[11px] font-medium text-indigo-100">Tổng lượt thi</div>
              <div className="mt-1 text-xl font-extrabold">{attempts.length}</div>
            </div>
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur">
              <div className="text-[11px] font-medium text-indigo-100">TOEIC cao nhất</div>
              <div className="mt-1 text-lg font-extrabold text-amber-200">
                {counts.bestToeic > 0 ? `${counts.bestToeic}/990` : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 p-3.5 backdrop-blur">
              <div className="text-[11px] font-medium text-indigo-100">IELTS cao nhất</div>
              <div className="mt-1 text-lg font-extrabold text-emerald-200">
                {counts.bestIelts > 0 ? `Band ${counts.bestIelts.toFixed(1)}` : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `Tất cả đề (${counts.total})`, icon: GraduationCap },
              { id: 'toeic', label: `TOEIC (${counts.toeic})`, icon: Headphones },
              { id: 'ielts', label: `IELTS (${counts.ielts})`, icon: BookOpen },
              { id: 'history', label: `Lịch sử thi (${attempts.length})`, icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mainTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMainTab(tab.id);
                  if (tab.id !== 'ielts') setIeltsTrack('all');
                }}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? tab.id === 'ielts'
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-500/25'
                      : 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <Link
          to="/generate"
          className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Tạo thêm đề bằng Gemini AI
        </Link>
      </div>

      {/* History Tab */}
      {mainTab === 'history' ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Lịch sử luyện đề TOEIC &amp; IELTS
          </h2>
          {attempts.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Bạn chưa hoàn thành đề thi nào. Hãy chọn một đề TOEIC hoặc IELTS để bắt đầu nhé!
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {attempts.map((att) => {
                const pct = att.total > 0 ? Math.round((att.score / att.total) * 100) : 0;
                return (
                  <div
                    key={att.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-bold uppercase ${
                            att.examType === 'toeic'
                              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          }`}
                        >
                          {att.examType} {att.year}
                        </span>
                        <span className="rounded-lg bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                          {att.mode === 'exam' ? 'Phòng thi bấm giờ' : 'Luyện tập'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(att.completedAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <div className="mt-1.5 font-bold text-slate-900 dark:text-white">
                        {att.examTitle}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                        <span>
                          Đúng: <strong>{att.score}/{att.total}</strong> ({pct}%)
                        </span>
                        <span>
                          Nghe: <strong>{att.listeningCorrect}/{att.listeningTotal}</strong>
                        </span>
                        <span>
                          Đọc: <strong>{att.readingCorrect}/{att.readingTotal}</strong>
                        </span>
                        <span>Thời gian: {formatTimer(att.durationSeconds)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div
                        className={`rounded-2xl px-3.5 py-2 text-center text-sm font-extrabold ${
                          att.examType === 'toeic'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                        }`}
                      >
                        {formatExamScoreBadge(att.examType, att.estimatedScore)}
                      </div>
                      <Link
                        to={`/exams/${att.examId}?mode=exam`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Làm lại
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Year Timeline Pills */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-bold text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Chọn năm:
              </span>
              <button
                type="button"
                onClick={() => setSelectedYear('all')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  selectedYear === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                Tất cả các năm
              </button>
              {years.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    selectedYear === yr
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {yr} <span className="opacity-75">({yearCountMap.get(yr) || 0})</span>
                </button>
              ))}
            </div>

            {/* Search & Secondary Filters */}
            <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div className="relative flex-1 sm:max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm theo mã đề, chủ đề (Logistics, AI, Environment...), năm..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {mainTab === 'ielts' && (
                  <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'academic', label: 'Academic' },
                        { id: 'general', label: 'General' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setIeltsTrack(t.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          ieltsTrack === t.id
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  <SlidersHorizontal className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'unattempted', label: 'Chưa làm' },
                      { id: 'completed', label: 'Đã làm' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        statusFilter === st.id
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Content States */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16 text-sm font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
              Đang tải kho 50 đề thi TOEIC &amp; IELTS...
            </div>
          ) : error ? (
            <div className="flex items-center gap-3 rounded-3xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : groupedByYear.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
              <GraduationCap className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
              <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                Không tìm thấy đề thi phù hợp
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Thử đổi năm, từ khóa hoặc đặt lại bộ lọc để xem toàn bộ kho 50 đề thi.
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedByYear.map(([year, yearExams]) => (
                <section key={year} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-900 px-3.5 py-1.5 text-sm font-extrabold text-white dark:bg-white dark:text-slate-900">
                      <Calendar className="h-4 w-4" />
                      Bộ đề năm {year}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {yearExams.length} đề thi
                    </span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {yearExams.map((exam) => {
                      const best = bestAttemptByExam.get(exam.id);
                      const isToeic: boolean = exam.examType === ('toeic' as ExamType);
                      return (
                        <div
                          key={exam.id}
                          className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold uppercase ${
                                    isToeic
                                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                  }`}
                                >
                                  {isToeic
                                    ? 'TOEIC'
                                    : `IELTS ${exam.track === 'general' ? 'General' : 'Academic'}`}
                                </span>
                                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {exam.code}
                                </span>
                              </div>
                              <span
                                className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${difficultyBadge(
                                  exam.difficulty
                                )}`}
                              >
                                {exam.difficulty}
                              </span>
                            </div>

                            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                              {exam.title}
                            </h3>
                            <p className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {exam.theme}
                            </p>
                            <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                              {exam.subtitle}
                            </p>

                            {/* Meta chips */}
                            <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                                <Headphones className="h-3 w-3 text-indigo-500" />
                                {exam.listeningCount} Nghe
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                                <BookOpen className="h-3 w-3 text-emerald-500" />
                                {exam.readingCount} Đọc
                              </span>
                              {exam.hasWritingTask && (
                                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                                  <PenTool className="h-3 w-3 text-amber-500" />
                                  Writing
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                                <Clock className="h-3 w-3 text-slate-400" />
                                {exam.durationMinutes} phút
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                            <div className="mb-3 flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-500">{exam.targetScore}</span>
                              {best ? (
                                <span className="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {formatExamScoreBadge(exam.examType, best.estimatedScore)}
                                </span>
                              ) : (
                                <span className="text-slate-400">Chưa làm</span>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <Link
                                to={`/exams/${exam.id}?mode=exam`}
                                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition ${
                                  isToeic
                                    ? 'bg-indigo-600 hover:bg-indigo-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700'
                                }`}
                              >
                                <Play className="h-3.5 w-3.5" />
                                {best ? 'Thi lại' : 'Thi bấm giờ'}
                              </Link>
                              <Link
                                to={`/exams/${exam.id}?mode=practice`}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                              >
                                <Trophy className="h-3.5 w-3.5" />
                                Luyện tập
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
