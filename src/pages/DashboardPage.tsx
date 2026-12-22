import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  BookA,
  MessagesSquare,
  Headphones,
  Mic,
  BarChart3,
  GraduationCap,
  Sparkles,
  PlusCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Cloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ALL_TENSES, CORE_TENSES } from '../data/tenses';
import { VOCAB_GOAL_TOTAL } from '../data/vocabulary';
import { loadExamAttempts } from '../lib/examStorage';
import { getDueSRSItems, getMonthForDay, loadDailyLSProgress, loadSRSItems } from '../lib/dailyLSStorage';
import { DAILY_CHAT_GOAL_TURNS, getTodayDateKey, loadDailyChatState } from '../lib/dailyChatStorage';

export const DashboardPage: React.FC = () => {
  const {
    exerciseSets,
    attempts,
    masteredTopics,
    allVocabWords,
    masteredVocabIds,
    geminiSettings,
    user,
    cloudProvider,
    isCloudReady,
  } = useApp();

  const masteredCoreCount = CORE_TENSES.filter((t) => masteredTopics.includes(t.id)).length;
  const masteredAllCount = ALL_TENSES.filter((t) => masteredTopics.includes(t.id)).length;
  const examAttempts = loadExamAttempts();
  const completedExamCount = new Set(examAttempts.map((a) => a.examId)).size;
  const dailyLS = loadDailyLSProgress();
  const dailyLSMonth = getMonthForDay(dailyLS.currentDay);
  const dueSrsCount = getDueSRSItems(loadSRSItems()).length;
  const dailyChat = loadDailyChatState();
  const todayChatSess = dailyChat.sessionsByDate[getTodayDateKey()];
  const todayChatTurns = todayChatSess?.userTurns || 0;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-sky-600 p-6 text-white shadow-lg shadow-indigo-500/20 sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            PWA Học Tiếng Anh Thông Minh • Gemini Pro
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Chào mừng trở lại EngMaster AI!
          </h1>
          <p className="mt-2 text-sm text-indigo-100 sm:text-base">
            Nắm vững 12 thì tiếng Anh, tự biên soạn bộ đề hoặc để Gemini Pro tạo bài tập cá nhân hóa và giải thích chi tiết từng lỗi sai.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/daily-chat"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-300 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-sm transition hover:bg-teal-200"
            >
              <MessagesSquare className="h-4 w-4" />
              Chat AI hôm nay ({todayChatTurns}/{DAILY_CHAT_GOAL_TURNS})
            </Link>
            <Link
              to={`/listening?day=${dailyLS.currentDay}`}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-emerald-300"
            >
              <Headphones className="h-4 w-4" />
              Nghe &amp; Nói Ngày {dailyLS.currentDay}/210
            </Link>
            <Link
              to="/exams"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-amber-200"
            >
              <GraduationCap className="h-4 w-4" />
              Luyện đề TOEIC &amp; IELTS (50 đề)
            </Link>
            <Link
              to="/generate"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              <Sparkles className="h-4 w-4" />
              Tạo bài tập bằng AI
            </Link>
            <Link
              to="/knowledge"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
            >
              <BookOpen className="h-4 w-4" />
              Học 6 Thì Trọng Tâm &amp; Nền Tảng
            </Link>
            <Link
              to="/vocabulary"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
            >
              <BookA className="h-4 w-4" />
              3.000 Từ Thông Dụng
            </Link>
          </div>
        </div>
      </div>

      {/* Quick setup nudges */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {!geminiSettings.apiKey && (
          <Link
            to="/settings"
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 transition hover:bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Chưa cài đặt Gemini API Key
                </div>
                <div className="text-xs text-amber-800/80 dark:text-amber-300/80">
                  Thêm key Gemini Pro để mở khóa tính năng tạo đề &amp; gia sư AI.
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-amber-600" />
          </Link>
        )}

        {!user && (
          <Link
            to="/settings"
            className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 transition hover:bg-sky-50 dark:border-sky-900/60 dark:bg-sky-950/30"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                <Cloud className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-sky-900 dark:text-sky-200">
                  {isCloudReady
                    ? `Đăng nhập ${cloudProvider === 'firebase' ? 'Firebase' : 'Supabase'} để đồng bộ Cloud`
                    : 'Đang chạy chế độ Offline / Local'}
                </div>
                <div className="text-xs text-sky-800/80 dark:text-sky-300/80">
                  {isCloudReady
                    ? 'Đồng bộ bộ bài tập, từ vựng và tiến độ giữa điện thoại & máy tính.'
                    : 'Cấu hình Firebase (hoặc Supabase) trong .env bất cứ lúc nào để đồng bộ đa thiết bị.'}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-sky-600" />
          </Link>
        )}
      </div>

      {/* Daily Listening & Speaking 7-Month Spotlight Card */}
      <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50 via-white to-rose-50/70 p-5 shadow-sm dark:border-indigo-900/50 dark:from-indigo-950/30 dark:via-slate-900 dark:to-rose-950/20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-indigo-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                Lộ trình 7 Tháng (210 Ngày)
              </span>
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Ngày {dailyLS.currentDay}/210 • Tháng {dailyLSMonth}/7 • Chuỗi {dailyLS.streakDays} ngày
              </span>
              {dueSrsCount > 0 && (
                <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  {dueSrsCount} mục SRS cần ôn
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
              Daily Listening &amp; Speaking — Luyện phản xạ giao tiếp tiếng Anh Mỹ (30 phút/ngày)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              15 phút Nghe không phụ đề &amp; Shadowing + 15 phút Nói &amp; Hội thoại AI Partner tự động thích ứng độ khó.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/listening?day=${dailyLS.currentDay}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Headphones className="h-3.5 w-3.5" />
              Nghe 15p
            </Link>
            <Link
              to={`/speaking?day=${dailyLS.currentDay}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
            >
              <Mic className="h-3.5 w-3.5" />
              Nói &amp; AI Chat
            </Link>
            <Link
              to="/progress"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Tiến độ &amp; SRS
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Thì trọng tâm đã thuộc</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {masteredCoreCount}
            <span className="text-base font-medium text-slate-400">/{CORE_TENSES.length}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Tổng: {masteredAllCount}/{ALL_TENSES.length} thì
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${(masteredCoreCount / CORE_TENSES.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Bộ bài tập</span>
            <ClipboardList className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {exerciseSets.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {exerciseSets.filter((s) => s.source === 'ai').length} bộ tạo bởi AI
          </p>
        </div>

        <Link
          to="/exams"
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Luyện đề TOEIC / IELTS</span>
            <GraduationCap className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {completedExamCount}
            <span className="text-base font-medium text-slate-400">/50</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            25 TOEIC + 25 IELTS (2020–2026)
          </p>
        </Link>

        <Link
          to="/vocabulary"
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Từ vựng 3000</span>
            <BookA className="h-4 w-4 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {masteredVocabIds.length}
            <span className="text-base font-medium text-slate-400">
              /{VOCAB_GOAL_TOTAL.toLocaleString('vi-VN')}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Kho hiện có {allVocabWords.length} từ (15 chủ đề)
          </p>
        </Link>
      </div>

      {/* Bottom 2 columns: Recent Exercise Sets & Recent History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Bộ bài tập gần đây
            </h2>
            <Link
              to="/exercises"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Xem tất cả →
            </Link>
          </div>

          <div className="mt-4 space-y-2.5">
            {exerciseSets.slice(0, 4).map((set) => (
              <Link
                key={set.id}
                to={`/practice/${set.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-indigo-700"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {set.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {set.topic} • {set.questions.length} câu • {set.level}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <Link
              to="/create"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Nhập bài tập mới
            </Link>
            <Link
              to="/generate"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Tạo đề AI
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Lịch sử làm bài gần nhất
          </h2>
          {attempts.length === 0 ? (
            <div className="mt-8 text-center text-sm text-slate-500">
              Bạn chưa hoàn thành bài luyện tập nào. Hãy chọn một bộ đề bên trái để bắt đầu ngay!
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {attempts.slice(0, 5).map((att) => {
                const pct = att.total > 0 ? Math.round((att.score / att.total) * 100) : 0;
                return (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {att.exerciseSetTitle}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {new Date(att.completedAt).toLocaleString('vi-VN')}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-xl px-3 py-1 text-xs font-bold ${
                        pct >= 80
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : pct >= 50
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                      }`}
                    >
                      {att.score}/{att.total} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
