import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestoreDb } from './firebase';

const DAILY_CHAT_KEY = 'engmaster_daily_ai_chat_v1';
export const DAILY_CHAT_GOAL_TURNS = 5;

export interface DailyChatSuggestion {
  en: string;
  vi: string;
}

export interface DailyChatTurn {
  id: string;
  role: 'ai' | 'user';
  text: string;
  viTranslation?: string;
  suggestedReplies?: DailyChatSuggestion[];
  gentleTipVi?: string;
  timestamp: string;
}

export interface DailyChatSession {
  date: string; // YYYY-MM-DD
  messages: DailyChatTurn[];
  userTurns: number;
  completed: boolean;
  updatedAt: string;
}

export interface DailyChatState {
  userName: string;
  streakDays: number;
  lastCompletedDate: string | null;
  sessionsByDate: Record<string, DailyChatSession>;
  updatedAt: string;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTimeOfDayGreeting(): { en: string; vi: string } {
  const hour = new Date().getHours();
  if (hour < 12) return { en: 'Good morning', vi: 'Chào buổi sáng' };
  if (hour < 18) return { en: 'Good afternoon', vi: 'Chào buổi chiều' };
  return { en: 'Good evening', vi: 'Chào buổi tối' };
}

export function createOpeningTurn(userName: string): DailyChatTurn {
  const greet = getTimeOfDayGreeting();
  const cleanName = userName.trim();

  if (!cleanName) {
    return {
      id: `ai-open-${Date.now()}`,
      role: 'ai',
      text: `${greet.en}! I'm Sam, your daily English buddy. What's your name, and how's your day going so far?`,
      viTranslation: `${greet.vi}! Mình là Sam, người bạn trò chuyện tiếng Anh mỗi ngày của bạn. Bạn tên là gì và hôm nay của bạn thế nào rồi?`,
      suggestedReplies: [
        {
          en: "Hi Sam! I'm [Your Name]. My day is going pretty well so far.",
          vi: 'Chào Sam! Mình là [Tên bạn]. Hôm nay của mình khá ổn.',
        },
        {
          en: "Hey! My name is [Your Name]. Today has been a little busy, honestly.",
          vi: 'Chào bạn! Tên mình là [Tên bạn]. Thật ra hôm nay hơi bận một chút.',
        },
        {
          en: "Good to meet you, Sam! I'm [Your Name], and I'm having a relaxing day.",
          vi: 'Rất vui gặp bạn, Sam! Mình là [Tên bạn], hôm nay mình khá thoải mái.',
        },
      ],
      timestamp: new Date().toISOString(),
    };
  }

  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );

  const openers: Array<{
    text: string;
    vi: string;
    suggestions: DailyChatSuggestion[];
  }> = [
    {
      text: `${greet.en}, ${cleanName}! Nice to see you again. How's your day going so far?`,
      vi: `${greet.vi} ${cleanName}! Rất vui gặp lại bạn. Hôm nay của bạn thế nào rồi?`,
      suggestions: [
        { en: "Pretty good! I got a lot of work done today.", vi: 'Khá ổn! Hôm nay mình làm xong khá nhiều việc.' },
        { en: "Not bad, just a bit tired. How about you, Sam?", vi: 'Cũng tạm, hơi mệt một chút. Còn bạn thì sao, Sam?' },
        { en: "It's been a great day! I'm in a really good mood.", vi: 'Hôm nay thật tuyệt! Tâm trạng mình đang rất vui.' },
      ],
    },
    {
      text: `Hey ${cleanName}! ${greet.en}! What's been the highlight of your day today?`,
      vi: `Chào ${cleanName}! ${greet.vi}! Điều thú vị nhất trong ngày hôm nay của bạn là gì?`,
      suggestions: [
        { en: "I had a really delicious lunch with my friends.", vi: 'Mình có một bữa trưa rất ngon với bạn bè.' },
        { en: "Nothing huge, just enjoying a quiet day at home.", vi: 'Không có gì lớn, chỉ tận hưởng một ngày yên tĩnh ở nhà.' },
        { en: "I finally finished a project I've been working on all week.", vi: 'Cuối cùng mình cũng xong dự án làm cả tuần nay.' },
      ],
    },
    {
      text: `Hey ${cleanName}, welcome back! Did you do anything interesting today, or has it been a regular routine kind of day?`,
      vi: `Chào ${cleanName}, mừng bạn quay lại! Hôm nay bạn có làm gì thú vị không, hay là một ngày bình thường như mọi khi?`,
      suggestions: [
        { en: "Mostly my usual routine—work, coffee, and a little studying.", vi: 'Chủ yếu là thói quen hằng ngày—làm việc, cà phê và học một chút.' },
        { en: "Actually, I tried something new today!", vi: 'Thật ra hôm nay mình có thử một điều mới mẻ!' },
        { en: "Pretty quiet day, so I'm glad to practice speaking a bit now.", vi: 'Ngày khá yên ắng, nên giờ mình rất vui được luyện nói một chút.' },
      ],
    },
    {
      text: `${greet.en}, ${cleanName}! How are you feeling today—energized, relaxed, or ready for a nap?`,
      vi: `${greet.vi} ${cleanName}! Hôm nay bạn thấy trong người thế nào—tràn đầy năng lượng, thư giãn, hay chỉ muốn ngủ một giấc?`,
      suggestions: [
        { en: "Honestly, I'm a little sleepy, so coffee is helping a lot!", vi: 'Thật lòng là hơi buồn ngủ, may có cà phê cứu nguy!' },
        { en: "I'm feeling pretty energized and ready to get things done.", vi: 'Mình thấy khá tràn đầy năng lượng và sẵn sàng làm việc.' },
        { en: "Pretty relaxed! I'm taking things easy today.", vi: 'Khá thư giãn! Hôm nay mình sống chậm lại một chút.' },
      ],
    },
    {
      text: `Hi ${cleanName}! Good to catch up with you today. What did you eat today—anything tasty?`,
      vi: `Chào ${cleanName}! Rất vui được trò chuyện với bạn hôm nay. Hôm nay bạn ăn gì rồi—có món gì ngon không?`,
      suggestions: [
        { en: "I had noodles for lunch, and it was super delicious.", vi: 'Trưa nay mình ăn mì/phở, ngon cực kỳ luôn.' },
        { en: "I cooked a simple meal at home to save some time.", vi: 'Mình tự nấu bữa đơn giản ở nhà cho tiết kiệm thời gian.' },
        { en: "I grabbed a quick sandwich and an iced coffee.", vi: 'Mình mua nhanh bánh mì kẹp và một ly cà phê đá.' },
      ],
    },
  ];

  const picked = openers[dayOfYear % openers.length];
  return {
    id: `ai-open-${Date.now()}`,
    role: 'ai',
    text: picked.text,
    viTranslation: picked.vi,
    suggestedReplies: picked.suggestions,
    timestamp: new Date().toISOString(),
  };
}

export function extractNameLocally(text: string): string | null {
  const patterns = [
    /(?:my name is|my name's|call me)\s+([A-Za-zÀ-ỹ][A-Za-zÀ-ỹ'-]{1,20})/i,
    /\b(?:i'm|i am)\s+([A-Z][a-zÀ-ỹ'-]{1,20})\b/,
  ];
  const blacklist = new Set([
    'good',
    'fine',
    'great',
    'okay',
    'ok',
    'tired',
    'busy',
    'happy',
    'doing',
    'having',
    'feeling',
    'from',
    'here',
    'ready',
    'sorry',
    'pretty',
    'really',
    'very',
    'just',
    'not',
    'a',
  ]);
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const candidate = m[1].trim();
      if (!blacklist.has(candidate.toLowerCase())) {
        return candidate;
      }
    }
  }
  return null;
}

export function buildOfflineDailyReply(params: {
  userText: string;
  userName: string;
  userTurnCount: number;
}): {
  detectedName: string | null;
  replyEn: string;
  replyVi: string;
  suggestedReplies: DailyChatSuggestion[];
} {
  const detectedName = !params.userName ? extractNameLocally(params.userText) : null;
  const activeName = detectedName || params.userName;
  const namePrefix = activeName ? `${activeName}` : 'friend';

  if (detectedName) {
    return {
      detectedName,
      replyEn: `Nice to meet you, ${detectedName}! I'll remember your name for our daily chats. What have you been up to today?`,
      replyVi: `Rất vui được làm quen với bạn, ${detectedName}! Mình sẽ nhớ tên bạn cho các buổi trò chuyện hằng ngày. Hôm nay bạn đã làm những gì rồi?`,
      suggestedReplies: [
        { en: "I've been working on my tasks and practicing English.", vi: 'Mình làm việc và tranh thủ luyện tiếng Anh.' },
        { en: "I went out for coffee and ran a few errands.", vi: 'Mình ra ngoài uống cà phê và giải quyết vài việc vặt.' },
      ],
    };
  }

  const flow = [
    {
      replyEn: `That sounds really relatable, ${namePrefix}! What's one thing you're planning to do later today or tomorrow?`,
      replyVi: `Nghe rất gần gũi luôn đó ${namePrefix}! Bạn có dự định làm gì vào cuối ngày hôm nay hoặc ngày mai không?`,
      suggestedReplies: [
        { en: "I'm planning to relax, watch a show, and go to bed early.", vi: 'Mình định thư giãn, xem phim rồi đi ngủ sớm.' },
        { en: "I want to spend some time with my family and cook dinner.", vi: 'Mình muốn dành thời gian cho gia đình và nấu bữa tối.' },
      ],
    },
    {
      replyEn: `Nice! By the way, what do you usually like doing to unwind after a long day?`,
      replyVi: `Tuyệt đấy! Nhân tiện, sau một ngày dài bạn thường thích làm gì để thư giãn?`,
      suggestedReplies: [
        { en: "I usually listen to music or go for a short walk.", vi: 'Mình thường nghe nhạc hoặc đi bộ một vòng.' },
        { en: "I like watching YouTube videos or reading before sleep.", vi: 'Mình thích xem YouTube hoặc đọc sách trước khi ngủ.' },
      ],
    },
    {
      replyEn: `Love that! If you had a completely free weekend coming up, where would you love to go?`,
      replyVi: `Mình thích ý đó đấy! Nếu cuối tuần tới bạn rảnh hoàn toàn, bạn muốn đi đâu chơi?`,
      suggestedReplies: [
        { en: "I'd love to take a short trip to the beach or the mountains.", vi: 'Mình muốn đi du lịch ngắn ngày ra biển hoặc lên núi.' },
        { en: "Honestly, I'd just stay cozy at home and catch up on rest.", vi: 'Thật ra mình chỉ muốn ở nhà nghỉ ngơi thoải mái thôi.' },
      ],
    },
    {
      replyEn: `Awesome chatting with you today, ${namePrefix}! You hit today's daily speaking goal. Anything else on your mind before we wrap up?`,
      replyVi: `Hôm nay trò chuyện với bạn rất vui, ${namePrefix}! Bạn đã hoàn thành mục tiêu giao tiếp hôm nay rồi. Bạn còn muốn chia sẻ thêm gì trước khi kết thúc không?`,
      suggestedReplies: [
        { en: "Thanks Sam! See you tomorrow for another quick chat.", vi: 'Cảm ơn Sam! Hẹn gặp bạn ngày mai để nói chuyện tiếp nhé.' },
        { en: "That was fun! Let's keep talking for one more minute.", vi: 'Vui quá! Mình nói chuyện thêm một chút nữa nhé.' },
      ],
    },
  ];

  const picked = flow[Math.min(Math.max(0, params.userTurnCount - 1), flow.length - 1)];
  return {
    detectedName: null,
    ...picked,
  };
}

export function getDefaultDailyChatState(): DailyChatState {
  return {
    userName: '',
    streakDays: 0,
    lastCompletedDate: null,
    sessionsByDate: {},
    updatedAt: new Date().toISOString(),
  };
}

export function loadDailyChatState(): DailyChatState {
  try {
    const raw = localStorage.getItem(DAILY_CHAT_KEY);
    if (!raw) return getDefaultDailyChatState();
    const parsed = JSON.parse(raw) as Partial<DailyChatState>;
    return {
      ...getDefaultDailyChatState(),
      ...parsed,
      sessionsByDate: parsed.sessionsByDate || {},
    };
  } catch {
    return getDefaultDailyChatState();
  }
}

export function saveDailyChatState(state: DailyChatState): void {
  const next: DailyChatState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(DAILY_CHAT_KEY, JSON.stringify(next));
}

export function computeDailyChatStreak(
  lastCompletedDate: string | null,
  currentStreak: number,
  todayKey: string
): number {
  if (!lastCompletedDate) return 1;
  if (lastCompletedDate === todayKey) return Math.max(1, currentStreak);
  const last = new Date(`${lastCompletedDate}T00:00:00`);
  const now = new Date(`${todayKey}T00:00:00`);
  const diffDays = Math.round((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return currentStreak + 1;
  return 1;
}

export async function syncDailyChatWithFirebase(uid: string): Promise<DailyChatState | null> {
  if (!firestoreDb) return null;
  const ref = doc(firestoreDb, 'users', uid, 'profile', 'dailyAiChat');
  const snap = await getDoc(ref);
  const local = loadDailyChatState();
  const remote = snap.exists() ? (snap.data() as DailyChatState) : null;

  let merged = local;
  if (remote) {
    const mergedSessions: Record<string, DailyChatSession> = { ...(remote.sessionsByDate || {}) };
    for (const [dateKey, localSess] of Object.entries(local.sessionsByDate || {})) {
      const remSess = mergedSessions[dateKey];
      if (!remSess || (localSess.userTurns || 0) >= (remSess.userTurns || 0)) {
        mergedSessions[dateKey] = localSess;
      }
    }
    merged = {
      userName: local.userName || remote.userName || '',
      streakDays: Math.max(local.streakDays || 0, remote.streakDays || 0),
      lastCompletedDate: local.lastCompletedDate || remote.lastCompletedDate || null,
      sessionsByDate: mergedSessions,
      updatedAt: new Date().toISOString(),
    };
  }

  saveDailyChatState(merged);
  await setDoc(ref, JSON.parse(JSON.stringify(merged)), { merge: true });
  return merged;
}

export async function pushDailyChatToFirebase(uid: string, state: DailyChatState): Promise<void> {
  if (!firestoreDb) return;
  const ref = doc(firestoreDb, 'users', uid, 'profile', 'dailyAiChat');
  await setDoc(ref, JSON.parse(JSON.stringify(state)), { merge: true });
}
