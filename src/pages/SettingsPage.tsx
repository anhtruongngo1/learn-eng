import React, { useState } from 'react';
import {
  KeyRound,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  Cloud,
  LogOut,
  RefreshCw,
  Download,
  AlertCircle,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  fetchAvailableGeminiModels,
  GEMINI_MODELS,
  testGeminiConnection,
} from '../lib/gemini';
import { hasEnvGeminiKey } from '../lib/storage';

export const SettingsPage: React.FC = () => {
  const {
    geminiSettings,
    updateGeminiSettings,
    activeGeminiModel,
    user,
    cloudProvider,
    isCloudReady,
    syncStatus,
    syncMessage,
    syncNow,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    canInstallPwa,
    installPwa,
    exerciseSets,
    attempts,
  } = useApp();

  // Gemini state
  const [apiKey, setApiKey] = useState(geminiSettings.apiKey);
  const [model, setModel] = useState(geminiSettings.model);
  const [customModel, setCustomModel] = useState(geminiSettings.customModel || '');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [liveModels, setLiveModels] = useState<Array<{ id: string; label: string; desc: string }>>(
    []
  );

  // Supabase Auth state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authMsg, setAuthMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSaveGemini = (e: React.FormEvent) => {
    e.preventDefault();
    updateGeminiSettings({
      apiKey: apiKey.trim(),
      model,
      customModel: customModel.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleTestKey = async () => {
    const modelToTest =
      model === 'custom' && customModel.trim() ? customModel.trim() : model;
    setTesting(true);
    setTestResult(null);
    try {
      const reply = await testGeminiConnection(apiKey.trim(), modelToTest);
      updateGeminiSettings({ apiKey: apiKey.trim(), model, customModel: customModel.trim() });
      setTestResult({ ok: true, msg: `Kết nối thành công với ${modelToTest}: "${reply}"` });
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Kiểm tra thất bại.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleFetchLiveModels = async () => {
    setLoadingModels(true);
    setTestResult(null);
    try {
      const list = await fetchAvailableGeminiModels(apiKey.trim());
      setLiveModels(list);
      if (list.length === 0) {
        setTestResult({
          ok: false,
          msg: 'Không tìm thấy model generateContent nào cho API Key này.',
        });
      }
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : 'Không thể tải danh sách model.',
      });
    } finally {
      setLoadingModels(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthMsg(null);
    try {
      if (authMode === 'login') {
        await signIn(email.trim(), password);
        setAuthMsg({ ok: true, text: 'Đăng nhập thành công! Đang đồng bộ dữ liệu...' });
      } else {
        const res = await signUp(email.trim(), password);
        setAuthMsg({
          ok: true,
          text: res.needsConfirmation
            ? 'Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản.'
            : 'Đăng ký và đăng nhập thành công!',
        });
      }
      setPassword('');
    } catch (err) {
      setAuthMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi xác thực tài khoản.',
      });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthSubmitting(true);
    setAuthMsg(null);
    try {
      await signInWithGoogle();
      setAuthMsg({ ok: true, text: 'Đăng nhập Google thành công! Đang đồng bộ dữ liệu...' });
    } catch (err) {
      setAuthMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Lỗi đăng nhập Google.',
      });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      exerciseSets,
      attempts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engmaster-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Cài Đặt &amp; Tài Khoản
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Đăng nhập đồng bộ Firebase Cloud, quản lý Gemini API Key và cài đặt ứng dụng PWA.
        </p>
      </div>

      {/* 1. Cloud Account & Sync (Firebase / Supabase) */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Tài khoản &amp; Đồng bộ Cloud ({cloudProvider === 'firebase' ? 'Firebase Firestore' : cloudProvider === 'supabase' ? 'Supabase' : 'Firebase / Supabase'})
            </h2>
            <p className="text-xs text-slate-500">
              Đồng bộ kho bài tập, lịch sử điểm số, tiến độ các thì và từ vựng đã thuộc giữa điện thoại &amp; máy tính.
            </p>
          </div>
        </div>

        {!isCloudReady ? (
          <div className="mt-4 space-y-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
            <p className="font-bold text-slate-900 dark:text-white">
              Đang hoạt động ở chế độ Offline / Local (chưa cấu hình Cloud trong .env)
            </p>
            <p>
              Mọi bài tập, lịch sử và 3.000 từ vựng hiện vẫn được lưu ngay trên thiết bị. Để bật đăng nhập &amp; đồng bộ bằng <strong>Firebase (khuyên dùng)</strong>:
            </p>
            <ol className="list-decimal space-y-1 pl-4">
              <li>
                Tạo dự án miễn phí tại <strong>console.firebase.google.com</strong> → tạo <strong>Web App</strong> để lấy bộ config.
              </li>
              <li>
                Vào <strong>Authentication → Sign-in method</strong> → bật <strong>Email/Password</strong> và <strong>Google</strong>.
              </li>
              <li>
                Vào <strong>Firestore Database → Create database</strong>, sau đó dán nội dung file <code>firebase/firestore.rules</code> vào mục <strong>Rules → Publish</strong>.
              </li>
              <li>
                Điền 6 biến <code>VITE_FIREBASE_*</code> vào file <code>.env</code> (theo mẫu <code>.env.example</code>) rồi khởi động lại <code>npm run dev</code>.
              </li>
            </ol>
            <p className="text-[11px] text-slate-500">
              *(Hoặc nếu dùng Supabase: chạy <code>supabase/schema.sql</code> và điền <code>VITE_SUPABASE_URL</code> + <code>VITE_SUPABASE_ANON_KEY</code>.)*
            </p>
          </div>
        ) : user ? (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50/70 p-4 dark:bg-emerald-950/30">
              <div>
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Đã kết nối {cloudProvider === 'firebase' ? 'Firebase Firestore' : 'Supabase Cloud'}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {user.displayName ? `${user.displayName} (${user.email})` : user.email}
                </div>
                {syncMessage && <div className="mt-0.5 text-xs text-slate-500">{syncMessage}</div>}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={syncNow}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  Đồng bộ ngay
                </button>
                <button
                  type="button"
                  onClick={signOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:bg-slate-900 dark:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {cloudProvider === 'firebase' && (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={authSubmitting}
                  onClick={handleGoogleSignIn}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Đăng nhập nhanh bằng Google (Firebase)
                </button>
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span>hoặc bằng Email / Mật khẩu</span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
                    authMode === 'login'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold ${
                    authMode === 'register'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Đăng ký tài khoản mới
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email của bạn"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              {authMsg && (
                <p
                  className={`text-xs font-medium ${
                    authMsg.ok ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {authMsg.text}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {authSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {authMode === 'login' ? 'Đăng nhập & Đồng bộ' : 'Tạo tài khoản'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 2. Gemini API Configuration */}
      <form
        onSubmit={handleSaveGemini}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Cấu hình Gemini API Key
            </h2>
            <p className="text-xs text-slate-500">
              Dùng để tạo bài tập tự động, trích xuất bài tập từ file và giải thích chi tiết đáp án.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {hasEnvGeminiKey && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Đã tự động nạp <code>VITE_GEMINI_API_KEY</code> từ file <code>.env</code>. Bạn có thể bấm Kiểm tra kết nối ngay hoặc thay key khác bên dưới.
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Gemini API Key (lấy miễn phí/Pro tại{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-indigo-600 underline dark:text-indigo-400"
              >
                aistudio.google.com/apikey
              </a>
              )
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AQ.Ab8RN6... hoặc AIzaSy..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-4 pr-11 text-sm font-mono outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chọn Model Gemini
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {GEMINI_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModel(m.id)}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    model === m.id
                      ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50'
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{m.label}</div>
                  <div className="mt-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {m.badge}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{m.desc}</p>
                </button>
              ))}
            </div>

            <div className="mt-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={model === 'custom'}
                    onChange={(e) =>
                      setModel(e.target.checked ? 'custom' : 'gemini-3.5-flash-lite')
                    }
                    className="rounded accent-indigo-600"
                  />
                  Dùng tên model tùy chỉnh (VD: <code>gemini-3.5-flash-lite</code>)
                </label>

                <button
                  type="button"
                  disabled={loadingModels || !apiKey.trim()}
                  onClick={handleFetchLiveModels}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  {loadingModels ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Tải danh sách model khả dụng từ Key
                </button>
              </div>

              {liveModels.length > 0 && (
                <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                  <div className="mb-2 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                    Tìm thấy {liveModels.length} model hoạt động trên API Key của bạn (bấm để chọn):
                  </div>
                  <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                    {liveModels.map((lm) => {
                      const active =
                        (model === 'custom' && customModel === lm.id) || model === lm.id;
                      return (
                        <button
                          key={lm.id}
                          type="button"
                          onClick={() => {
                            const isPreset = GEMINI_MODELS.some((m) => m.id === lm.id);
                            if (isPreset) {
                              setModel(lm.id);
                              updateGeminiSettings({
                                apiKey: apiKey.trim(),
                                model: lm.id,
                                customModel: '',
                              });
                            } else {
                              setModel('custom');
                              setCustomModel(lm.id);
                              updateGeminiSettings({
                                apiKey: apiKey.trim(),
                                model: 'custom',
                                customModel: lm.id,
                              });
                            }
                          }}
                          className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                            active
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-indigo-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700'
                          }`}
                        >
                          {lm.id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {model === 'custom' && (
                <input
                  type="text"
                  value={customModel}
                  onChange={(e) => setCustomModel(e.target.value)}
                  placeholder="Nhập mã model Gemini..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                />
              )}
            </div>
          </div>

          {testResult && (
            <div
              className={`flex items-start gap-2 rounded-xl p-3 text-xs ${
                testResult.ok
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
              }`}
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{testResult.msg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Lưu cấu hình
            </button>
            <button
              type="button"
              disabled={testing || !apiKey.trim()}
              onClick={handleTestKey}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Kiểm tra kết nối ({activeGeminiModel})
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> Đã lưu!
              </span>
            )}
          </div>
        </div>
      </form>

      {/* 3. PWA Install & Local Backup */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Ứng dụng PWA &amp; Sao lưu dữ liệu
            </h2>
            <p className="text-xs text-slate-500">
              Cài đặt EngMaster ra màn hình chính để học 12 thì và làm bài tập mượt mà ngay cả khi mất mạng.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {canInstallPwa ? (
            <button
              type="button"
              onClick={installPwa}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Smartphone className="h-4 w-4" />
              Cài đặt ứng dụng (PWA) ngay
            </button>
          ) : (
            <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Mẹo: Trên Chrome/Edge bấm biểu tượng <strong>Cài đặt</strong> trên thanh địa chỉ, hoặc trên iOS Safari chọn <strong>Chia sẻ → Thêm vào MH chính</strong>.
            </div>
          )}

          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            Xuất file sao lưu (.json)
          </button>
        </div>
      </div>
    </div>
  );
};
