import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  AdaptiveDifficultyState,
  ConversationScenario,
  DailyLesson,
  DailyLSProgressState,
  DayCompletionRecord,
  MonthRoadmapInfo,
  SRS_INTERVAL_DAYS,
  SRSReviewCategory,
  SRSReviewItem,
} from '../types/dailyLS';
import { firestoreDb } from './firebase';

const PROGRESS_KEY = 'engmaster_daily_ls_progress_v1';
const SRS_KEY = 'engmaster_daily_ls_srs_v1';

let cachedRoadmap: MonthRoadmapInfo[] | null = null;
const cachedMonths = new Map<number, DailyLesson[]>();

export const AI_CONVERSATION_SCENARIOS: ConversationScenario[] = [
  {
    id: 'colleague',
    title: 'Talking with a Colleague',
    titleVi: 'Trò chuyện cùng đồng nghiệp',
    partnerName: 'Alex',
    partnerRole: 'Coworker at a US tech office',
    descriptionVi: 'Trao đổi tiến độ công việc, giờ nghỉ trưa và kế hoạch cuối tuần nơi công sở.',
    openingLine: "Hey! How's your week going so far? Anything exciting on your plate today?",
    suggestedTopics: ['Daily tasks', 'Lunch plans', 'Weekend ideas'],
  },
  {
    id: 'new_friend',
    title: 'Meeting a New Friend',
    titleVi: 'Làm quen bạn mới',
    partnerName: 'Maya',
    partnerRole: 'Friendly neighbor in Seattle',
    descriptionVi: 'Giới thiệu bản thân, hỏi thăm quê quán, sở thích và cuộc sống thường ngày.',
    openingLine: "Hi there! I don't think we've met yet—I'm Maya. What brings you here today?",
    suggestedTopics: ['Hometown', 'Work or study', 'Local spots'],
  },
  {
    id: 'ordering_food',
    title: 'Ordering Food at a Restaurant',
    titleVi: 'Gọi món tại nhà hàng Mỹ',
    partnerName: 'Jordan',
    partnerRole: 'Server at an American bistro',
    descriptionVi: 'Gọi đồ ăn, hỏi thành phần món, điều chỉnh khẩu vị và thanh toán.',
    openingLine: "Welcome in! Can I get you started with something to drink while you look over the menu?",
    suggestedTopics: ['Menu specials', 'Dietary preferences', 'Paying the bill'],
  },
  {
    id: 'traveling_abroad',
    title: 'Traveling Abroad',
    titleVi: 'Giao tiếp khi du lịch nước ngoài',
    partnerName: 'Chris',
    partnerRole: 'Hotel concierge & local guide',
    descriptionVi: 'Check-in khách sạn, hỏi đường, phương tiện di chuyển và gợi ý địa điểm tham quan.',
    openingLine: "Welcome to our hotel! How was your flight in, and is this your first time visiting the city?",
    suggestedTopics: ['Directions', 'Sightseeing', 'Transportation'],
  },
  {
    id: 'job_interview',
    title: 'Job Interview Practice',
    titleVi: 'Phỏng vấn xin việc tiếng Anh',
    partnerName: 'Rachel',
    partnerRole: 'Hiring Manager',
    descriptionVi: 'Trả lời giới thiệu bản thân, điểm mạnh, kinh nghiệm làm việc và câu hỏi tình huống.',
    openingLine: "Thanks for coming in today! To kick things off, could you tell me a little bit about yourself and your background?",
    suggestedTopics: ['Experience', 'Strengths', 'Career goals'],
  },
  {
    id: 'hobbies',
    title: 'Talking About Hobbies',
    titleVi: 'Chia sẻ sở thích & giải trí',
    partnerName: 'Sam',
    partnerRole: 'Friend at a coffee shop',
    descriptionVi: 'Kể về phim ảnh, thể thao, âm nhạc, đọc sách và thói quen thư giãn sau giờ làm.',
    openingLine: "I finally finished that series everyone's been talking about! What do you usually like doing in your free time?",
    suggestedTopics: ['Movies & music', 'Sports & fitness', 'Weekend hobbies'],
  },
  {
    id: 'small_talk',
    title: 'Everyday Small Talk',
    titleVi: 'Trò chuyện xã giao hằng ngày',
    partnerName: 'Taylor',
    partnerRole: 'Friendly American local',
    descriptionVi: 'Luyện phản xạ nói tự nhiên về thời tiết, tin tức nhẹ, cà phê, kế hoạch trong ngày.',
    openingLine: "Pretty nice weather we're having today, huh? Do you have any fun plans after work?",
    suggestedTopics: ['Weather', 'Daily routine', 'Coffee & food'],
  },
];

export function getDefaultProgress(): DailyLSProgressState {
  return {
    currentDay: 1,
    streakDays: 0,
    lastPracticeDate: null,
    totalTimeSeconds: 0,
    records: {},
    adaptation: {
      mode: 'standard',
      speedDelta: 0,
      guidedSpeakingEnabled: true,
      consecutiveHighScores: 0,
      recentListeningAccuracies: [],
      recentSpeakingFluency: [],
      reasonVi: 'Đang ở mức chuẩn theo lộ trình 7 tháng. Hoàn thành bài học để hệ thống tự điều chỉnh độ khó.',
    },
    updatedAt: new Date().toISOString(),
  };
}

export function loadDailyLSProgress(): DailyLSProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<DailyLSProgressState>;
    const def = getDefaultProgress();
    return {
      ...def,
      ...parsed,
      records: parsed.records || {},
      adaptation: { ...def.adaptation, ...(parsed.adaptation || {}) },
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveDailyLSProgress(state: DailyLSProgressState): void {
  const withTimestamp: DailyLSProgressState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(withTimestamp));
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeNextStreak(lastDate: string | null, currentStreak: number): number {
  const today = getTodayIsoDate();
  if (!lastDate) return 1;
  if (lastDate === today) return Math.max(1, currentStreak);

  const last = new Date(`${lastDate}T00:00:00`);
  const now = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return currentStreak + 1;
  return 1;
}

/**
 * Adaptive Difficulty Engine (Section 6):
 * - Listening < 60% -> easier audio (-0.10 speed) & replay prompts
 * - Listening 60%–80% -> maintain standard level
 * - Listening > 80% CONSISTENTLY (>= 2 consecutive sessions) -> increase challenge (+0.06 speed)
 * - Speaking fluency < 65 -> enable guided sentence starters & shorter prompts
 * Never raises difficulty from a single successful session.
 */
export function recalculateAdaptation(
  prev: AdaptiveDifficultyState,
  newListeningAccuracy?: number,
  newSpeakingFluency?: number
): AdaptiveDifficultyState {
  const recentListening =
    typeof newListeningAccuracy === 'number'
      ? [...prev.recentListeningAccuracies, newListeningAccuracy].slice(-6)
      : prev.recentListeningAccuracies;

  const recentFluency =
    typeof newSpeakingFluency === 'number'
      ? [...prev.recentSpeakingFluency, newSpeakingFluency].slice(-6)
      : prev.recentSpeakingFluency;

  let consecutiveHigh = prev.consecutiveHighScores;
  if (typeof newListeningAccuracy === 'number') {
    if (newListeningAccuracy > 80) consecutiveHigh += 1;
    else consecutiveHigh = 0;
  }

  const avgListening =
    recentListening.length > 0
      ? Math.round(recentListening.reduce((s, v) => s + v, 0) / recentListening.length)
      : 75;

  const avgFluency =
    recentFluency.length > 0
      ? Math.round(recentFluency.reduce((s, v) => s + v, 0) / recentFluency.length)
      : 70;

  let mode: AdaptiveDifficultyState['mode'] = 'standard';
  let speedDelta = 0;
  let reasonVi =
    'Độ chính xác Nghe đang ổn định (60–80%). Hệ thống giữ tốc độ chuẩn theo đúng tháng hiện tại.';

  const latestListening =
    typeof newListeningAccuracy === 'number'
      ? newListeningAccuracy
      : recentListening[recentListening.length - 1];

  if (typeof latestListening === 'number' && (latestListening < 60 || avgListening < 60)) {
    mode = 'easier';
    speedDelta = -0.1;
    reasonVi = `Độ chính xác Nghe gần đây dưới 60% (TB ${avgListening}%). Hệ thống tự giảm tốc độ audio (-0.10x) và ưu tiên nghe lặp lại để củng cố nền tảng.`;
  } else if (consecutiveHigh >= 2 && avgListening > 80) {
    mode = 'challenging';
    speedDelta = 0.06;
    reasonVi = `Bạn đạt trên 80% liên tiếp ${consecutiveHigh} buổi (TB ${avgListening}%). Hệ thống tăng nhẹ tốc độ nói tự nhiên (+0.06x) để nâng phản xạ.`;
  } else if (typeof latestListening === 'number' && latestListening > 80) {
    mode = 'standard';
    speedDelta = 0;
    reasonVi = `Bài vừa rồi đạt ${latestListening}%! Giữ mức chuẩn và chỉ cần thêm 1 buổi trên 80% nữa để hệ thống nâng độ thử thách.`;
  }

  const guidedSpeakingEnabled = avgFluency < 70 || mode === 'easier';

  return {
    mode,
    speedDelta,
    guidedSpeakingEnabled,
    consecutiveHighScores: consecutiveHigh,
    recentListeningAccuracies: recentListening,
    recentSpeakingFluency: recentFluency,
    reasonVi,
  };
}

export function updateDayRecord(
  state: DailyLSProgressState,
  day: number,
  month: number,
  patch: Partial<DayCompletionRecord>,
  extraTimeSeconds = 0,
  newListeningAccuracy?: number,
  newSpeakingFluency?: number
): DailyLSProgressState {
  const existing: DayCompletionRecord = state.records[day] || {
    day,
    month,
    timeSpentSeconds: 0,
    updatedAt: new Date().toISOString(),
  };

  const updatedRecord: DayCompletionRecord = {
    ...existing,
    ...patch,
    day,
    month,
    timeSpentSeconds: (existing.timeSpentSeconds || 0) + Math.max(0, extraTimeSeconds),
    updatedAt: new Date().toISOString(),
  };

  const nextRecords = { ...state.records, [day]: updatedRecord };
  const bothDone = Boolean(updatedRecord.listeningCompletedAt && updatedRecord.speakingCompletedAt);
  const nextCurrentDay =
    bothDone && day === state.currentDay && day < 210 ? day + 1 : state.currentDay;

  const nextAdaptation = recalculateAdaptation(
    state.adaptation,
    newListeningAccuracy,
    newSpeakingFluency
  );

  const nextState: DailyLSProgressState = {
    currentDay: nextCurrentDay,
    streakDays: computeNextStreak(state.lastPracticeDate, state.streakDays),
    lastPracticeDate: getTodayIsoDate(),
    totalTimeSeconds: (state.totalTimeSeconds || 0) + Math.max(0, extraTimeSeconds),
    records: nextRecords,
    adaptation: nextAdaptation,
    updatedAt: new Date().toISOString(),
  };

  saveDailyLSProgress(nextState);
  return nextState;
}

// ---------- Spaced Repetition (1 -> 3 -> 7 -> 14 days) ----------

export function loadSRSItems(): SRSReviewItem[] {
  try {
    const raw = localStorage.getItem(SRS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SRSReviewItem[]) : [];
  } catch {
    return [];
  }
}

export function saveSRSItems(items: SRSReviewItem[]): void {
  localStorage.setItem(SRS_KEY, JSON.stringify(items));
}

function addDaysIso(days: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString();
}

export function addSRSItem(input: {
  day: number;
  category: SRSReviewCategory;
  en: string;
  vi: string;
  note?: string;
  correctForm?: string;
}): SRSReviewItem[] {
  const items = loadSRSItems();
  const normalizedKey = `${input.category}:${input.en.trim().toLowerCase()}`;
  const exists = items.some(
    (it) => `${it.category}:${it.en.trim().toLowerCase()}` === normalizedKey
  );
  if (exists) return items;

  const newItem: SRSReviewItem = {
    id: crypto.randomUUID ? crypto.randomUUID() : `srs-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    day: input.day,
    category: input.category,
    en: input.en.trim(),
    vi: input.vi.trim(),
    note: input.note?.trim(),
    correctForm: input.correctForm?.trim(),
    intervalStep: 0, // First review after 1 day
    nextReviewAt: addDaysIso(SRS_INTERVAL_DAYS[0]),
    reviewCount: 0,
    lapseCount: 0,
    createdAt: new Date().toISOString(),
  };

  const next = [newItem, ...items];
  saveSRSItems(next);
  return next;
}

/**
 * Adjust review frequency based on learner performance:
 * - 'again': reset back to 1-day interval (step 0)
 * - 'good': advance one step (1 -> 3 -> 7 -> 14 days)
 * - 'easy': advance two steps (max 14 days)
 */
export function reviewSRSItem(
  itemId: string,
  rating: 'again' | 'good' | 'easy'
): SRSReviewItem[] {
  const items = loadSRSItems();
  const nowIso = new Date().toISOString();
  const next = items.map((item) => {
    if (item.id !== itemId) return item;
    let nextStep = item.intervalStep;
    let nextLapse = item.lapseCount;
    if (rating === 'again') {
      nextStep = 0;
      nextLapse += 1;
    } else if (rating === 'good') {
      nextStep = Math.min(SRS_INTERVAL_DAYS.length - 1, item.intervalStep + 1);
    } else {
      nextStep = Math.min(SRS_INTERVAL_DAYS.length - 1, item.intervalStep + 2);
    }
    const intervalDays = SRS_INTERVAL_DAYS[nextStep];
    return {
      ...item,
      intervalStep: nextStep,
      nextReviewAt: addDaysIso(intervalDays),
      reviewCount: item.reviewCount + 1,
      lapseCount: nextLapse,
      lastReviewedAt: nowIso,
    };
  });
  saveSRSItems(next);
  return next;
}

export function deleteSRSItem(itemId: string): SRSReviewItem[] {
  const next = loadSRSItems().filter((it) => it.id !== itemId);
  saveSRSItems(next);
  return next;
}

export function getDueSRSItems(items: SRSReviewItem[]): SRSReviewItem[] {
  const now = Date.now();
  return items.filter((it) => new Date(it.nextReviewAt).getTime() <= now);
}

// ---------- Curriculum Data Loaders (JSON files, NOT hardcoded in UI) ----------

export async function fetchDailyLSRoadmap(): Promise<MonthRoadmapInfo[]> {
  if (cachedRoadmap) return cachedRoadmap;
  const res = await fetch('/data/daily-ls/roadmap.json');
  if (!res.ok) throw new Error('Không thể tải lộ trình Listening & Speaking 7 tháng.');
  const data = (await res.json()) as MonthRoadmapInfo[];
  cachedRoadmap = Array.isArray(data) ? data : [];
  return cachedRoadmap;
}

export async function fetchDailyLSMonth(month: number): Promise<DailyLesson[]> {
  const safeMonth = Math.max(1, Math.min(7, Math.floor(month)));
  const cached = cachedMonths.get(safeMonth);
  if (cached) return cached;

  const res = await fetch(`/data/daily-ls/month-${safeMonth}.json`);
  if (!res.ok) throw new Error(`Không thể tải dữ liệu bài học Tháng ${safeMonth}.`);
  const data = (await res.json()) as DailyLesson[];
  const list = Array.isArray(data) ? data : [];
  cachedMonths.set(safeMonth, list);
  return list;
}

export async function fetchDailyLessonByDay(day: number): Promise<DailyLesson | null> {
  const safeDay = Math.max(1, Math.min(210, Math.floor(day)));
  const month = Math.ceil(safeDay / 30);
  const lessons = await fetchDailyLSMonth(month);
  return lessons.find((l) => l.day === safeDay) || null;
}

export function getMonthForDay(day: number): number {
  return Math.max(1, Math.min(7, Math.ceil(day / 30)));
}

// ---------- Firebase Cloud Sync (reuses existing Firestore auth & rules) ----------

export async function syncDailyLSWithFirebase(uid: string): Promise<{
  progress: DailyLSProgressState;
  srsItems: SRSReviewItem[];
} | null> {
  if (!firestoreDb) return null;

  const progRef = doc(firestoreDb, 'users', uid, 'profile', 'dailyLSProgress');
  const srsRef = doc(firestoreDb, 'users', uid, 'profile', 'dailyLSSRS');

  const [progSnap, srsSnap] = await Promise.all([getDoc(progRef), getDoc(srsRef)]);

  const localProg = loadDailyLSProgress();
  const remoteProg = progSnap.exists() ? (progSnap.data() as DailyLSProgressState) : null;

  let mergedProg = localProg;
  if (remoteProg) {
    const mergedRecords: Record<number, DayCompletionRecord> = { ...(remoteProg.records || {}) };
    for (const [k, localRec] of Object.entries(localProg.records || {})) {
      const dayNum = Number(k);
      const remRec = mergedRecords[dayNum];
      if (!remRec || new Date(localRec.updatedAt).getTime() > new Date(remRec.updatedAt).getTime()) {
        mergedRecords[dayNum] = localRec;
      }
    }
    const useLocalMeta =
      new Date(localProg.updatedAt).getTime() >= new Date(remoteProg.updatedAt || 0).getTime();
    mergedProg = {
      ...(useLocalMeta ? localProg : remoteProg),
      currentDay: Math.max(localProg.currentDay || 1, remoteProg.currentDay || 1),
      totalTimeSeconds: Math.max(localProg.totalTimeSeconds || 0, remoteProg.totalTimeSeconds || 0),
      records: mergedRecords,
      updatedAt: new Date().toISOString(),
    };
  }
  saveDailyLSProgress(mergedProg);
  await setDoc(progRef, JSON.parse(JSON.stringify(mergedProg)), { merge: true });

  const localSRS = loadSRSItems();
  const remoteSRS: SRSReviewItem[] =
    srsSnap.exists() && Array.isArray(srsSnap.data().items)
      ? (srsSnap.data().items as SRSReviewItem[])
      : [];
  const mapSRS = new Map<string, SRSReviewItem>();
  for (const item of remoteSRS) mapSRS.set(item.id, item);
  for (const item of localSRS) {
    const rem = mapSRS.get(item.id);
    if (!rem || (item.reviewCount || 0) >= (rem.reviewCount || 0)) {
      mapSRS.set(item.id, item);
    }
  }
  const mergedSRS = Array.from(mapSRS.values());
  saveSRSItems(mergedSRS);
  await setDoc(
    srsRef,
    { items: JSON.parse(JSON.stringify(mergedSRS)), updatedAt: new Date().toISOString() },
    { merge: true }
  );

  return { progress: mergedProg, srsItems: mergedSRS };
}

export async function pushDailyLSProgressToFirebase(
  uid: string,
  progress: DailyLSProgressState
): Promise<void> {
  if (!firestoreDb) return;
  const progRef = doc(firestoreDb, 'users', uid, 'profile', 'dailyLSProgress');
  await setDoc(progRef, JSON.parse(JSON.stringify(progress)), { merge: true });
}

export async function pushDailyLSSRSToFirebase(
  uid: string,
  items: SRSReviewItem[]
): Promise<void> {
  if (!firestoreDb) return;
  const srsRef = doc(firestoreDb, 'users', uid, 'profile', 'dailyLSSRS');
  await setDoc(
    srsRef,
    { items: JSON.parse(JSON.stringify(items)), updatedAt: new Date().toISOString() },
    { merge: true }
  );
}
