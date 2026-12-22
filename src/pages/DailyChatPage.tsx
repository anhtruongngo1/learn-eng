import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MessagesSquare,
  Volume2,
  Languages,
  Sparkles,
  Flame,
  CheckCircle2,
  RotateCcw,
  Lightbulb,
  Loader2,
  Edit3,
  Check,
  Bot,
  User,
  Calendar,
  BookmarkPlus,
  Gauge,
  AlertCircle,
} from 'lucide-react';
import {
  buildOfflineDailyReply,
  computeDailyChatStreak,
  createOpeningTurn,
  DAILY_CHAT_GOAL_TURNS,
  DailyChatSession,
  DailyChatState,
  DailyChatTurn,
  getTodayDateKey,
  loadDailyChatState,
  pushDailyChatToFirebase,
  saveDailyChatState,
} from '../lib/dailyChatStorage';
import {
  addSRSItem,
  getMonthForDay,
  loadDailyLSProgress,
  pushDailyLSSRSToFirebase,
} from '../lib/dailyLSStorage';
import { replyDailyChatWithGemini, reviewConversationWithGemini } from '../lib/gemini';
import { speakEnglish, stopSpeaking } from '../lib/speech';
import { VoiceRecorder, VoiceRecordingResult } from '../components/VoiceRecorder';
import { useApp } from '../context/AppContext';

export const DailyChatPage: React.FC = () => {
  const { geminiSettings, activeGeminiModel, isOnline, user } = useApp();
  const todayKey = getTodayDateKey();
  const dailyLS = loadDailyLSProgress();

  const learnerLevel = useMemo(() => {
    const m = getMonthForDay(dailyLS.currentDay);
    if (m === 1) return 'Beginner';
    if (m === 2) return 'Beginner to Elementary';
    if (m === 3) return 'Elementary';
    if (m === 4) return 'Pre-Intermediate';
    return 'Intermediate';
  }, [dailyLS.currentDay]);

  const [chatState, setChatState] = useState<DailyChatState>(() => {
    const loaded = loadDailyChatState();
    if (!loaded.sessionsByDate[todayKey]) {
      const opening = createOpeningTurn(loaded.userName);
      const next: DailyChatState = {
        ...loaded,
        sessionsByDate: {
          ...loaded.sessionsByDate,
          [todayKey]: {
            date: todayKey,
            messages: [opening],
            userTurns: 0,
            completed: false,
            updatedAt: new Date().toISOString(),
          },
        },
      };
      saveDailyChatState(next);
      return next;
    }
    return loaded;
  });

  const [autoSpeak, setAutoSpeak] = useState(true);
  const [speechRate, setSpeechRate] = useState(0.95);
  const [showHints, setShowHints] = useState(true);
  const [shownViIds, setShownViIds] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [recorderKey, setRecorderKey] = useState(0);

  // Name editing
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(chatState.userName);

  // Post-chat summary/review
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewData, setReviewData] = useState<{
    summaryVi: string;
    grammarMistakes: Array<{ original: string; corrected: string; explanationVi: string }>;
    naturalUpgrades: Array<{ expression: string; meaningVi: string }>;
  } | null>(null);
  const [savedSrsKeys, setSavedSrsKeys] = useState<Record<string, boolean>>({});

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const todaySession: DailyChatSession = useMemo(() => {
    return (
      chatState.sessionsByDate[todayKey] || {
        date: todayKey,
        messages: [],
        userTurns: 0,
        completed: false,
        updatedAt: new Date().toISOString(),
      }
    );
  }, [chatState.sessionsByDate, todayKey]);

  const latestAiMessage = useMemo(() => {
    for (let i = todaySession.messages.length - 1; i >= 0; i--) {
      if (todaySession.messages[i].role === 'ai') return todaySession.messages[i];
    }
    return null;
  }, [todaySession.messages]);

  const pastSessions = useMemo(() => {
    return Object.values(chatState.sessionsByDate)
      .filter((s) => s.date !== todayKey && s.userTurns > 0)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7);
  }, [chatState.sessionsByDate, todayKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [todaySession.messages.length, sending]);

  useEffect(() => {
    let timer: number | undefined;
    if (autoSpeak && todaySession.messages.length === 1 && todaySession.messages[0].role === 'ai') {
      const openingText = todaySession.messages[0].text;
      timer = window.setTimeout(() => {
        speakEnglish(openingText, 'en-US', speechRate);
      }, 200);
    }
    return () => {
      if (timer) window.clearTimeout(timer);
      stopSpeaking();
    };
    // Only run when opening the page for a fresh daily session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistState = (next: DailyChatState) => {
    setChatState(next);
    saveDailyChatState(next);
    if (user && isOnline) {
      pushDailyChatToFirebase(user.id, next).catch(() => {});
    }
  };

  const handleSaveName = () => {
    const clean = nameDraft.trim();
    const next: DailyChatState = {
      ...chatState,
      userName: clean,
      updatedAt: new Date().toISOString(),
    };
    persistState(next);
    setEditingName(false);
  };

  const handleRestartToday = () => {
    stopSpeaking();
    setReviewData(null);
    setErrorMsg('');
    setShownViIds({});
    const opening = createOpeningTurn(chatState.userName);
    const next: DailyChatState = {
      ...chatState,
      sessionsByDate: {
        ...chatState.sessionsByDate,
        [todayKey]: {
          date: todayKey,
          messages: [opening],
          userTurns: 0,
          completed: false,
          updatedAt: new Date().toISOString(),
        },
      },
    };
    persistState(next);
    setRecorderKey((k) => k + 1);
    if (autoSpeak) {
      speakEnglish(opening.text, 'en-US', speechRate);
    }
  };

  const handleSendUserTurn = async (res: VoiceRecordingResult) => {
    const typedOrStt = res.transcript.trim();
    const hasAudio = Boolean(res.audioBlob && res.audioBlob.size > 0);
    if (!typedOrStt && !hasAudio) return;

    setErrorMsg('');
    setSending(true);
    stopSpeaking();

    const userMsgId = `user-${Date.now()}`;
    const provisionalUserTurn: DailyChatTurn = {
      id: userMsgId,
      role: 'user',
      text: typedOrStt || '🎤 (Đang nghe bản ghi âm của bạn...)',
      timestamp: new Date().toISOString(),
    };

    const nextUserTurns = todaySession.userTurns + 1;
    const prevMessages = [...todaySession.messages, provisionalUserTurn];

    setChatState((prev) => ({
      ...prev,
      sessionsByDate: {
        ...prev.sessionsByDate,
        [todayKey]: {
          ...todaySession,
          messages: prevMessages,
          userTurns: nextUserTurns,
          updatedAt: new Date().toISOString(),
        },
      },
    }));

    try {
      let heardText = typedOrStt;
      let detectedName: string | null = null;
      let replyEn = '';
      let replyVi = '';
      let suggestedReplies: Array<{ en: string; vi: string }> = [];
      let gentleTipVi: string | undefined;

      if (isOnline && geminiSettings.apiKey.trim()) {
        const aiRes = await replyDailyChatWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          userName: chatState.userName,
          learnerLevel,
          history: todaySession.messages.map((m) => ({ role: m.role, text: m.text })),
          latestUserText: typedOrStt,
          audioBlob: res.audioBlob,
          audioMimeType: res.audioMimeType,
          userTurnNumber: nextUserTurns,
          dailyGoalTurns: DAILY_CHAT_GOAL_TURNS,
        });
        heardText = aiRes.heardUserText || typedOrStt || '(Bản ghi âm)';
        detectedName = aiRes.detectedName;
        replyEn = aiRes.replyEn;
        replyVi = aiRes.replyVi;
        suggestedReplies = aiRes.suggestedReplies;
        gentleTipVi = aiRes.gentleTipVi;
      } else {
        const offline = buildOfflineDailyReply({
          userText: typedOrStt,
          userName: chatState.userName,
          userTurnCount: nextUserTurns,
        });
        heardText = typedOrStt || '(Bạn vừa ghi âm — thêm Gemini Key để AI nghe trực tiếp)';
        detectedName = offline.detectedName;
        replyEn = offline.replyEn;
        replyVi = offline.replyVi;
        suggestedReplies = offline.suggestedReplies;
      }

      const finalUserTurn: DailyChatTurn = {
        ...provisionalUserTurn,
        text: heardText,
      };
      const aiTurn: DailyChatTurn = {
        id: `ai-${Date.now()}`,
        role: 'ai',
        text: replyEn,
        viTranslation: replyVi,
        suggestedReplies,
        gentleTipVi,
        timestamp: new Date().toISOString(),
      };

      const completedNow = nextUserTurns >= DAILY_CHAT_GOAL_TURNS;
      const wasCompleted = todaySession.completed;
      const nextStreak =
        completedNow && !wasCompleted
          ? computeDailyChatStreak(chatState.lastCompletedDate, chatState.streakDays, todayKey)
          : chatState.streakDays;

      const updatedName = chatState.userName || detectedName || '';
      if (detectedName && !chatState.userName) {
        setNameDraft(detectedName);
      }

      const finalMessages = [...todaySession.messages, finalUserTurn, aiTurn];
      const nextState: DailyChatState = {
        ...chatState,
        userName: updatedName,
        streakDays: nextStreak,
        lastCompletedDate: completedNow ? todayKey : chatState.lastCompletedDate,
        sessionsByDate: {
          ...chatState.sessionsByDate,
          [todayKey]: {
            date: todayKey,
            messages: finalMessages,
            userTurns: nextUserTurns,
            completed: completedNow || wasCompleted,
            updatedAt: new Date().toISOString(),
          },
        },
        updatedAt: new Date().toISOString(),
      };

      persistState(nextState);
      setRecorderKey((k) => k + 1);

      if (autoSpeak) {
        speakEnglish(replyEn, 'en-US', speechRate);
      }
    } catch (err) {
      const offline = buildOfflineDailyReply({
        userText: typedOrStt,
        userName: chatState.userName,
        userTurnCount: nextUserTurns,
      });
      const aiTurn: DailyChatTurn = {
        id: `ai-fb-${Date.now()}`,
        role: 'ai',
        text: offline.replyEn,
        viTranslation: offline.replyVi,
        suggestedReplies: offline.suggestedReplies,
        timestamp: new Date().toISOString(),
      };
      const finalMessages = [
        ...todaySession.messages,
        { ...provisionalUserTurn, text: typedOrStt || '(Bản ghi âm)' },
        aiTurn,
      ];
      const nextState: DailyChatState = {
        ...chatState,
        sessionsByDate: {
          ...chatState.sessionsByDate,
          [todayKey]: {
            date: todayKey,
            messages: finalMessages,
            userTurns: nextUserTurns,
            completed: nextUserTurns >= DAILY_CHAT_GOAL_TURNS || todaySession.completed,
            updatedAt: new Date().toISOString(),
          },
        },
        updatedAt: new Date().toISOString(),
      };
      persistState(nextState);
      setRecorderKey((k) => k + 1);
      setErrorMsg(
        `AI tạm thời bận (${err instanceof Error ? err.message : 'Lỗi kết nối'}). Sam đã phản hồi bằng chế độ dự phòng.`
      );
      if (autoSpeak) {
        speakEnglish(offline.replyEn, 'en-US', speechRate);
      }
    } finally {
      setSending(false);
    }
  };

  const handleReviewTodayChat = async () => {
    if (todaySession.userTurns === 0) return;
    setReviewLoading(true);
    setErrorMsg('');
    try {
      if (isOnline && geminiSettings.apiKey.trim()) {
        const res = await reviewConversationWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          scenario: {
            id: 'small_talk',
            title: 'Daily Check-in Chat',
            titleVi: 'Trò chuyện tự nhiên hằng ngày',
            partnerName: 'Sam',
            partnerRole: 'Daily American English buddy',
            descriptionVi: 'Trò chuyện tự nhiên về tên, cảm xúc, công việc và ngày hôm nay.',
            openingLine: '',
            suggestedTopics: [],
          },
          learnerLevel,
          history: todaySession.messages.map((m) => ({
            id: m.id,
            role: m.role,
            text: m.text,
            timestamp: m.timestamp,
          })),
        });
        setReviewData(res);
      } else {
        setReviewData({
          summaryVi: `Bạn đã trò chuyện được ${todaySession.userTurns} lượt hôm nay! Hãy giữ thói quen nói vài câu mỗi ngày để tạo phản xạ tự nhiên. Thêm Gemini API Key trong Cài đặt để nhận góp ý chi tiết cách diễn đạt tự nhiên kiểu Mỹ.`,
          grammarMistakes: [],
          naturalUpgrades: [
            { expression: "My day's going pretty well!", meaningVi: 'Hôm nay của mình khá ổn!' },
            { expression: "Nothing much, just keeping busy.", meaningVi: 'Không có gì đặc biệt, chỉ bận rộn chút thôi.' },
          ],
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tổng kết buổi trò chuyện.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleSaveToSRS = (
    key: string,
    category: 'grammar_mistake' | 'speaking_expression',
    en: string,
    vi: string,
    correctForm?: string
  ) => {
    const next = addSRSItem({
      day: dailyLS.currentDay,
      category,
      en,
      vi,
      correctForm,
      note: `Trò chuyện AI ngày ${todayKey}`,
    });
    setSavedSrsKeys((prev) => ({ ...prev, [key]: true }));
    if (user && isOnline) {
      pushDailyLSSRSToFirebase(user.id, next).catch(() => {});
    }
  };

  const progressPct = Math.min(
    100,
    Math.round((todaySession.userTurns / DAILY_CHAT_GOAL_TURNS) * 100)
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header Card */}
      <div className="rounded-3xl bg-gradient-to-br from-teal-600 via-emerald-600 to-sky-600 p-6 text-white shadow-lg shadow-emerald-500/15">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
                <MessagesSquare className="h-3.5 w-3.5 text-amber-300" />
                Trò chuyện AI mỗi ngày • 2–3 phút
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">
                <Flame className="h-3.5 w-3.5 text-amber-300" />
                Chuỗi {chatState.streakDays} ngày
              </span>
              {todaySession.completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-extrabold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Đạt mục tiêu hôm nay!
                </span>
              )}
            </div>

            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight">
              Chào {chatState.userName || 'bạn'}! Nói vài câu tiếng Anh với Sam nhé
            </h1>
            <p className="mt-1 text-sm text-emerald-50">
              Không áp lực ngữ pháp — cứ nói tự nhiên về tên, cảm xúc và ngày hôm nay của bạn.
            </p>
          </div>

          {/* User Name Badge & Edit */}
          <div className="flex flex-col items-start gap-2 sm:items-end">
            {!editingName ? (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(chatState.userName);
                  setEditingName(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur hover:bg-white/25"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {chatState.userName ? `Tên của bạn: ${chatState.userName}` : 'Đặt tên để Sam gọi bạn'}
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl bg-white/20 p-1 backdrop-blur">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="Tên tiếng Anh/Việt..."
                  className="w-32 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-900 outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="rounded-lg bg-emerald-500 p-1.5 text-white hover:bg-emerald-400"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="w-44">
              <div className="flex justify-between text-[11px] font-bold text-emerald-100">
                <span>Mục tiêu hôm nay</span>
                <span>
                  {todaySession.userTurns}/{DAILY_CHAT_GOAL_TURNS} lượt
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                Sam • American English Buddy
              </div>
              <div className="text-[11px] text-slate-500">
                Trình độ tự điều chỉnh: <strong>{learnerLevel}</strong> • Bấm micro để trả lời bằng giọng nói
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
              <Gauge className="h-3.5 w-3.5 text-emerald-600" />
              <select
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="bg-transparent font-bold outline-none"
              >
                <option value={0.8}>0.8x (Chậm)</option>
                <option value={0.95}>0.95x (Tự nhiên)</option>
                <option value={1.08}>1.08x (Nhanh)</option>
              </select>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              Tự đọc
            </label>

            <button
              type="button"
              onClick={handleRestartToday}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title="Bắt đầu cuộc trò chuyện mới"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nói mới
            </button>

            {todaySession.userTurns > 0 && (
              <button
                type="button"
                disabled={reviewLoading}
                onClick={handleReviewTodayChat}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                {reviewLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Góp ý buổi chat
              </button>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="my-4 max-h-[400px] space-y-3.5 overflow-y-auto pr-1">
          {todaySession.messages.map((msg) => {
            const isAi = msg.role === 'ai';
            const showVi = Boolean(shownViIds[msg.id]);
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isAi ? 'justify-start' : 'justify-end'}`}
              >
                {isAi && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    isAi
                      ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  <div className="leading-relaxed">{msg.text}</div>

                  {isAi && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakEnglish(msg.text, 'en-US', speechRate)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-700 shadow-sm hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-300"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe Sam nói
                      </button>
                      {msg.viTranslation && (
                        <button
                          type="button"
                          onClick={() =>
                            setShownViIds((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300"
                        >
                          <Languages className="h-3.5 w-3.5" />
                          {showVi ? 'Ẩn dịch' : 'Dịch tiếng Việt'}
                        </button>
                      )}
                    </div>
                  )}

                  {isAi && showVi && msg.viTranslation && (
                    <div className="mt-2 rounded-xl bg-white/85 px-3 py-2 text-xs text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                      {msg.viTranslation}
                    </div>
                  )}

                  {isAi && msg.gentleTipVi && (
                    <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                      💡 Mẹo nhỏ: {msg.gentleTipVi}
                    </div>
                  )}
                </div>

                {!isAi && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Sam đang nghe và nghĩ câu trả lời...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Helpful Reply Hints so user never freezes */}
        {latestAiMessage?.suggestedReplies && latestAiMessage.suggestedReplies.length > 0 && (
          <div className="mb-3 rounded-2xl border border-amber-200/70 bg-amber-50/50 p-3 dark:border-amber-900/40 dark:bg-amber-950/15">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                <Lightbulb className="h-3.5 w-3.5" />
                Gợi ý cách trả lời tự nhiên (bấm loa nghe mẫu rồi tự nói theo ý bạn):
              </span>
              <button
                type="button"
                onClick={() => setShowHints((v) => !v)}
                className="text-[11px] font-bold text-amber-700 hover:underline dark:text-amber-300"
              >
                {showHints ? 'Ẩn gợi ý' : 'Hiện gợi ý'}
              </button>
            </div>
            {showHints && (
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {latestAiMessage.suggestedReplies.map((sug, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => speakEnglish(sug.en, 'en-US', speechRate)}
                    className="rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-left text-xs transition hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900"
                    title="Bấm để nghe phát âm câu gợi ý"
                  >
                    <div className="flex items-start justify-between gap-1 font-bold text-slate-800 dark:text-slate-100">
                      <span>{sug.en}</span>
                      <Volume2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    </div>
                    {sug.vi && <div className="mt-0.5 text-[11px] text-slate-500">{sug.vi}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Voice-First Input */}
        <VoiceRecorder
          key={`daily-chat-rec-${recorderKey}`}
          compact
          buttonLabel="Bấm nói với Sam (Micro)"
          submitLabel={sending ? 'Đang gửi...' : 'Gửi câu nói'}
          placeholder="Bấm nút Micro để nói tiếng Anh tự nhiên, hoặc gõ câu trả lời ngắn vào đây rồi bấm Gửi..."
          onComplete={handleSendUserTurn}
        />
      </div>

      {/* Optional Post-Chat Summary & Natural Upgrades */}
      {reviewData && (
        <div className="space-y-3 rounded-3xl border border-indigo-200 bg-indigo-50/50 p-5 shadow-sm dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <div className="flex items-center gap-2 text-sm font-extrabold text-indigo-800 dark:text-indigo-300">
            <Sparkles className="h-4 w-4" />
            Góp ý tự nhiên cho buổi trò chuyện hôm nay
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {reviewData.summaryVi}
          </p>

          {reviewData.grammarMistakes.length > 0 && (
            <div className="space-y-2">
              {reviewData.grammarMistakes.map((m, idx) => {
                const key = `dc-m-${idx}`;
                return (
                  <div
                    key={idx}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <span className="text-rose-600 line-through">{m.original}</span>{' '}
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        → {m.corrected}
                      </span>
                      <div className="mt-0.5 text-slate-500">{m.explanationVi}</div>
                    </div>
                    <button
                      type="button"
                      disabled={savedSrsKeys[key]}
                      onClick={() =>
                        handleSaveToSRS(key, 'grammar_mistake', m.original, m.explanationVi, m.corrected)
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-700 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      {savedSrsKeys[key] ? <CheckCircle2 className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                      {savedSrsKeys[key] ? 'Đã lưu SRS' : 'Lưu SRS'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {reviewData.naturalUpgrades.length > 0 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {reviewData.naturalUpgrades.map((u, idx) => {
                const key = `dc-u-${idx}`;
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{u.expression}</div>
                      <div className="text-slate-500">{u.meaningVi}</div>
                    </div>
                    <button
                      type="button"
                      disabled={savedSrsKeys[key]}
                      onClick={() =>
                        handleSaveToSRS(key, 'speaking_expression', u.expression, u.meaningVi)
                      }
                      className="shrink-0 rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 disabled:text-emerald-600"
                    >
                      {savedSrsKeys[key] ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <BookmarkPlus className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Past Daily Check-ins */}
      {pastSessions.length > 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
            <Calendar className="h-4 w-4 text-emerald-600" />
            Lịch sử trò chuyện gần đây
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {pastSessions.map((sess) => (
              <div
                key={sess.date}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{sess.date}</div>
                  <div className="text-slate-500">{sess.userTurns} lượt nói tiếng Anh</div>
                </div>
                {sess.completed ? (
                  <span className="rounded-lg bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    Hoàn thành ✓
                  </span>
                ) : (
                  <span className="rounded-lg bg-slate-200 px-2 py-0.5 font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    Đang dở
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
