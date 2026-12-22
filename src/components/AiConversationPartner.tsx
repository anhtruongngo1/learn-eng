import React, { useEffect, useState } from 'react';
import {
  MessageSquare,
  Volume2,
  Languages,
  Sparkles,
  Loader2,
  RotateCcw,
  BookmarkPlus,
  CheckCircle2,
  User,
  Bot,
  AlertCircle,
} from 'lucide-react';
import {
  ConversationMessage,
  ConversationScenario,
  DailyLSLevel,
} from '../types/dailyLS';
import {
  addSRSItem,
  AI_CONVERSATION_SCENARIOS,
  pushDailyLSSRSToFirebase,
} from '../lib/dailyLSStorage';
import {
  continueAiConversationWithGemini,
  reviewConversationWithGemini,
  translateLineToVietnameseWithGemini,
} from '../lib/gemini';
import { speakEnglish, stopSpeaking } from '../lib/speech';
import { VoiceRecorder, VoiceRecordingResult } from './VoiceRecorder';
import { useApp } from '../context/AppContext';

interface AiConversationPartnerProps {
  currentDay: number;
  learnerLevel: DailyLSLevel;
  recommendedSpeed: number;
}

const OFFLINE_FOLLOWUPS: Record<string, string[]> = {
  colleague: [
    "That sounds like a busy schedule! What's the main task you're focusing on first?",
    'Got it! Are you planning to grab lunch around noon, or are you eating at your desk?',
    "Nice! Do you have anything relaxing planned for the weekend once work wraps up?",
  ],
  new_friend: [
    "That's awesome! How long have you been living in this area?",
    'Oh cool! What do you usually like to do around town on weekends?',
    "I'd love to check that out sometime. What's your favorite spot for coffee around here?",
  ],
  ordering_food: [
    "Sure thing, I'll bring that right out! Have you decided what you'd like to order for your main dish?",
    'Great choice—that one is really popular here! Would you like fries or a side salad with it?',
    'Sounds delicious. Anything else I can get for you, or are you all set for now?',
  ],
  traveling_abroad: [
    "Glad you made it safely! What kind of places are you most excited to explore while you're here?",
    'There is a great local neighborhood just ten minutes away by subway. Would you prefer walking or taking transit?',
    "Let me grab you a map. Are you looking for any local restaurant recommendations for dinner tonight?",
  ],
  job_interview: [
    'Thanks for sharing that! Could you tell me about a recent project or challenge you are especially proud of?',
    'That shows great initiative. How do you usually handle tight deadlines or unexpected changes at work?',
    'Very clear answer. What kind of team environment helps you do your best work?',
  ],
  hobbies: [
    'Oh, I love that too! How did you first get into that hobby?',
    'That sounds like a fun way to unwind. How often do you get to spend time on it each week?',
    'If a beginner wanted to try it for the first time, what tip would you give them?',
  ],
  small_talk: [
    "Totally agree! By the way, have you tried that new coffee shop down the street yet?",
    'Sounds like a solid plan. How has your week been treating you overall?',
    "Nice! Anything fun you're looking forward to later this month?",
  ],
};

export const AiConversationPartner: React.FC<AiConversationPartnerProps> = ({
  currentDay,
  learnerLevel,
  recommendedSpeed,
}) => {
  const { geminiSettings, activeGeminiModel, isOnline, user } = useApp();
  const [scenario, setScenario] = useState<ConversationScenario>(AI_CONVERSATION_SCENARIOS[0]);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loadingReply, setLoadingReply] = useState(false);
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);

  // Post-conversation review state
  const [reviewLoading, setReviewLoading] = useState(false);
  const [review, setReview] = useState<{
    summaryVi: string;
    grammarMistakes: Array<{ original: string; corrected: string; explanationVi: string }>;
    naturalUpgrades: Array<{ expression: string; meaningVi: string }>;
  } | null>(null);
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});

  const startScenario = (nextScenario: ConversationScenario) => {
    stopSpeaking();
    setScenario(nextScenario);
    setReview(null);
    setErrorMsg('');
    const opening: ConversationMessage = {
      id: `ai-open-${Date.now()}`,
      role: 'ai',
      text: nextScenario.openingLine,
      timestamp: new Date().toISOString(),
    };
    setMessages([opening]);
    if (autoSpeak) {
      speakEnglish(nextScenario.openingLine, 'en-US', recommendedSpeed);
    }
  };

  useEffect(() => {
    startScenario(AI_CONVERSATION_SCENARIOS[0]);
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUserSpeak = async (result: VoiceRecordingResult) => {
    const clean = result.transcript.trim();
    if (!clean) return;
    setErrorMsg('');

    const userMsg: ConversationMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: clean,
      timestamp: new Date().toISOString(),
    };
    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setLoadingReply(true);

    try {
      let replyText = '';
      if (isOnline && geminiSettings.apiKey.trim()) {
        replyText = await continueAiConversationWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          scenario,
          learnerLevel,
          history: updatedHistory,
        });
      } else {
        const userTurns = updatedHistory.filter((m) => m.role === 'user').length;
        const pool = OFFLINE_FOLLOWUPS[scenario.id] || OFFLINE_FOLLOWUPS.small_talk;
        replyText = pool[(userTurns - 1) % pool.length];
      }

      const aiMsg: ConversationMessage = {
        id: `ai-${Date.now()}`,
        role: 'ai',
        text: replyText,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMsg]);
      if (autoSpeak) {
        speakEnglish(replyText, 'en-US', recommendedSpeed);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối AI Conversation Partner. Đang chuyển sang phản hồi dự phòng.'
      );
    } finally {
      setLoadingReply(false);
    }
  };

  const handleTranslateMessage = async (msg: ConversationMessage) => {
    if (msg.viTranslation) return;
    if (!isOnline || !geminiSettings.apiKey.trim()) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id
            ? {
                ...m,
                viTranslation:
                  'Cần kết nối Internet và Gemini API Key trong Cài đặt để dịch và giải thích tự động câu thoại AI.',
              }
            : m
        )
      );
      return;
    }

    setTranslatingId(msg.id);
    try {
      const vi = await translateLineToVietnameseWithGemini({
        apiKey: geminiSettings.apiKey,
        model: activeGeminiModel,
        englishText: msg.text,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, viTranslation: vi } : m))
      );
    } catch {
      setErrorMsg('Không thể dịch câu này lúc này.');
    } finally {
      setTranslatingId(null);
    }
  };

  const handleReviewConversation = async () => {
    const userCount = messages.filter((m) => m.role === 'user').length;
    if (userCount === 0) {
      setErrorMsg('Hãy nói ít nhất 1 lượt trước khi yêu cầu tổng kết & sửa lỗi.');
      return;
    }
    setErrorMsg('');
    setReviewLoading(true);
    try {
      if (isOnline && geminiSettings.apiKey.trim()) {
        const res = await reviewConversationWithGemini({
          apiKey: geminiSettings.apiKey,
          model: activeGeminiModel,
          scenario,
          learnerLevel,
          history: messages,
        });
        setReview(res);
      } else {
        setReview({
          summaryVi: `Bạn đã hoàn thành ${userCount} lượt phản hồi bằng tiếng Anh Mỹ trong tình huống "${scenario.titleVi}". Hãy thêm Gemini API Key trong trang Cài đặt để nhận phân tích lỗi ngữ pháp và cụm diễn đạt tự nhiên chi tiết cho từng lượt nói.`,
          grammarMistakes: [],
          naturalUpgrades: [
            { expression: "How's it going?", meaningVi: 'Dạo này sao rồi? (cách hỏi tự nhiên kiểu Mỹ)' },
            { expression: 'That sounds great!', meaningVi: 'Nghe tuyệt quá!' },
          ],
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tổng kết hội thoại.');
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
      day: currentDay,
      category,
      en,
      vi,
      correctForm,
      note: `Từ AI Conversation: ${scenario.titleVi}`,
    });
    setSavedKeys((prev) => ({ ...prev, [key]: true }));
    if (user && isOnline) {
      pushDailyLSSRSToFirebase(user.id, next).catch(() => {});
    }
  };

  return (
    <div className="space-y-5">
      {/* Scenario Selector */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Chọn tình huống giao tiếp (7 kịch bản thực tế)
            </h2>
            <p className="text-xs text-slate-500">
              Bạn nói bằng giọng nói • AI đóng vai người Mỹ hỏi từng câu một, không ngắt lời sửa lỗi giữa chừng.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Tự động đọc phản hồi AI (en-US)
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {AI_CONVERSATION_SCENARIOS.map((sc) => {
            const active = sc.id === scenario.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => startScenario(sc)}
                className={`rounded-2xl border p-3 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-500/20 dark:bg-indigo-500/15'
                    : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800/40'
                }`}
              >
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {sc.titleVi}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                  {sc.partnerName} • {sc.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Workspace */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                {scenario.partnerName} ({scenario.partnerRole})
              </div>
              <div className="text-xs text-slate-500">
                Trình độ điều chỉnh tự động: <strong>{learnerLevel}</strong> • {scenario.descriptionVi}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startScenario(scenario)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Bắt đầu lại
            </button>
            <button
              type="button"
              disabled={reviewLoading}
              onClick={handleReviewConversation}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {reviewLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Kết thúc &amp; Sửa lỗi
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="my-4 max-h-[380px] space-y-3 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isAi = msg.role === 'ai';
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${isAi ? 'justify-start' : 'justify-end'}`}
              >
                {isAi && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    isAi
                      ? 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'
                      : 'bg-indigo-600 text-white'
                  }`}
                >
                  <div className="leading-relaxed">{msg.text}</div>

                  {isAi && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakEnglish(msg.text, 'en-US', recommendedSpeed)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-indigo-700 shadow-sm hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-300"
                      >
                        <Volume2 className="h-3 w-3" />
                        Nghe lại
                      </button>
                      <button
                        type="button"
                        disabled={translatingId === msg.id}
                        onClick={() => handleTranslateMessage(msg)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-slate-600 shadow-sm hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300"
                      >
                        {translatingId === msg.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Languages className="h-3 w-3" />
                        )}
                        Giải thích tiếng Việt
                      </button>
                    </div>
                  )}

                  {msg.viTranslation && (
                    <div className="mt-2 rounded-xl bg-white/80 px-3 py-2 text-xs text-slate-700 dark:bg-slate-900/80 dark:text-slate-200">
                      {msg.viTranslation}
                    </div>
                  )}
                </div>

                {!isAi && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {loadingReply && (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              {scenario.partnerName} đang phản hồi...
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Voice / Text Reply Input */}
        <VoiceRecorder
          compact
          buttonLabel="Trả lời bằng giọng nói"
          submitLabel="Gửi lượt nói"
          placeholder={`Trả lời ${scenario.partnerName} bằng câu tiếng Anh hoàn chỉnh...`}
          onComplete={handleUserSpeak}
        />
      </div>

      {/* Post-Conversation Feedback & Corrections */}
      {review && (
        <div className="space-y-4 rounded-3xl border border-emerald-200 bg-emerald-50/50 p-6 shadow-sm dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2 text-base font-extrabold text-emerald-800 dark:text-emerald-300">
            <Sparkles className="h-5 w-5" />
            Tổng kết &amp; Sửa lỗi sau hội thoại
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {review.summaryVi}
          </p>

          {review.grammarMistakes.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                Các điểm cần sửa để nói tự nhiên hơn
              </h4>
              {review.grammarMistakes.map((m, idx) => {
                const key = `m-${idx}`;
                return (
                  <div
                    key={idx}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="text-rose-600 line-through dark:text-rose-400">{m.original}</div>
                      <div className="mt-0.5 font-bold text-emerald-700 dark:text-emerald-400">
                        → {m.corrected}
                      </div>
                      <div className="mt-1 text-slate-600 dark:text-slate-300">{m.explanationVi}</div>
                    </div>
                    <button
                      type="button"
                      disabled={savedKeys[key]}
                      onClick={() =>
                        handleSaveToSRS(key, 'grammar_mistake', m.original, m.explanationVi, m.corrected)
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-bold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      {savedKeys[key] ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Đã lưu SRS
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-3.5 w-3.5" /> Lưu ôn tập
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {review.naturalUpgrades.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Cụm diễn đạt tiếng Anh Mỹ tự nhiên nên nhớ
              </h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {review.naturalUpgrades.map((u, idx) => {
                  const key = `u-${idx}`;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{u.expression}</div>
                        <div className="text-slate-500">{u.meaningVi}</div>
                      </div>
                      <button
                        type="button"
                        disabled={savedKeys[key]}
                        onClick={() =>
                          handleSaveToSRS(key, 'speaking_expression', u.expression, u.meaningVi)
                        }
                        className="shrink-0 rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 disabled:text-emerald-600 dark:hover:bg-slate-800"
                        title="Lưu vào ôn tập ngắt quãng"
                      >
                        {savedKeys[key] ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <BookmarkPlus className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
