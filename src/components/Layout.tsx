import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  BookA,
  MessagesSquare,
  Headphones,
  Mic,
  BarChart3,
  GraduationCap,
  Sparkles,
  PlusCircle,
  FolderKanban,
  Settings,
  Sun,
  Moon,
  Wifi,
  WifiOff,
  Download,
  Cloud,
  LogIn,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', icon: LayoutDashboard, end: true },
  { to: '/daily-chat', label: 'Chat AI mỗi ngày', icon: MessagesSquare },
  { to: '/vocabulary', label: 'Từ vựng 3000', icon: BookA },
  { to: '/knowledge', label: 'Ngữ pháp & Thì', icon: BookOpen },
  { to: '/listening', label: 'Luyện Nghe (7 tháng)', icon: Headphones },
  { to: '/speaking', label: 'Luyện Nói & AI Chat', icon: Mic },
  { to: '/progress', label: 'Tiến độ & Ôn SRS', icon: BarChart3 },
  { to: '/exams', label: 'Luyện đề TOEIC/IELTS', icon: GraduationCap },
  { to: '/exercises', label: 'Bài tập', icon: FolderKanban },
  { to: '/generate', label: 'Tạo AI', icon: Sparkles },
  { to: '/create', label: 'Nhập bài', icon: PlusCircle },
  { to: '/settings', label: 'Cài đặt', icon: Settings },
];

const MOBILE_NAV_ITEMS = [
  { to: '/daily-chat', label: 'Chat AI', icon: MessagesSquare },
  { to: '/listening', label: 'Nghe', icon: Headphones },
  { to: '/speaking', label: 'Nói', icon: Mic },
  { to: '/vocabulary', label: 'Từ vựng', icon: BookA },
  { to: '/progress', label: 'Tiến độ', icon: BarChart3 },
  { to: '/exams', label: 'Đề thi', icon: GraduationCap },
];

export const Layout: React.FC = () => {
  const { theme, toggleTheme, isOnline, canInstallPwa, installPwa, user, geminiSettings } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 md:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 px-2">
          <img src="/pwa-icon.svg" alt="EngMaster" className="h-9 w-9 rounded-xl shadow-sm" />
          <div>
            <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              EngMaster AI
            </div>
            <div className="text-[11px] font-medium text-slate-500">PWA • Gemini Pro</div>
          </div>
        </div>

        <nav className="mt-7 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom sidebar status card */}
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          {!user ? (
            <Link
              to="/settings"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <LogIn className="h-3.5 w-3.5" />
              Đăng nhập lưu dữ liệu
            </Link>
          ) : (
            <Link
              to="/settings"
              className="flex w-full items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100/70 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{user.displayName || user.email}</span>
            </Link>
          )}
          {canInstallPwa && (
            <button
              onClick={installPwa}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              Cài ứng dụng PWA
            </button>
          )}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
            <span className="inline-flex items-center gap-1.5 font-medium">
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-500" /> Trực tuyến
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-500" /> Ngoại tuyến (PWA)
                </>
              )}
            </span>
            <button
              onClick={toggleTheme}
              title="Đổi giao diện Sáng / Tối"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <div className="px-1 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5 truncate">
              <Cloud className="h-3 w-3 shrink-0 text-sky-500" />
              <span className="truncate">{user ? user.email : 'Chế độ Offline / Local'}</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 shrink-0 text-indigo-500" />
              <span>{geminiSettings.apiKey ? 'Gemini Key: Đã cấu hình' : 'Chưa nhập Gemini Key'}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/90">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/pwa-icon.svg" alt="EngMaster" className="h-8 w-8 rounded-lg" />
          <div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">EngMaster AI</div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              {isOnline ? (
                <span className="text-emerald-600 dark:text-emerald-400">● Online</span>
              ) : (
                <span className="text-amber-600">● Offline PWA</span>
              )}
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-1.5">
          {!user ? (
            <Link
              to="/settings"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
              title="Đăng nhập để lưu thông tin & đồng bộ Cloud"
            >
              <LogIn className="h-3.5 w-3.5" />
              Đăng nhập
            </Link>
          ) : (
            <Link
              to="/settings"
              className="inline-flex max-w-[110px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
              title={`Đã đăng nhập: ${user.email}`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Đã lưu</span>
            </Link>
          )}
          {canInstallPwa && (
            <button
              onClick={installPwa}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              Cài app
            </button>
          )}
          <button
            onClick={toggleTheme}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 dark:border-slate-700 dark:text-slate-300"
            aria-label="Đổi giao diện"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="pb-24 md:pb-10 md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1 py-2 backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-900/95">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-semibold transition ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
