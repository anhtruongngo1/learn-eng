import { ExerciseSet, GeminiSettings, PracticeAttempt } from '../types';
import { VocabWord } from '../data/vocabTopics';
import { supabase } from './supabase';
import { STARTER_EXERCISE_SETS } from '../data/starterExercises';

const KEYS = {
  EXERCISES: 'engmaster_exercise_sets_v1',
  ATTEMPTS: 'engmaster_practice_attempts_v1',
  MASTERED: 'engmaster_mastered_topics_v1',
  VOCAB_CUSTOM: 'engmaster_vocab_custom_v1',
  VOCAB_MASTERED: 'engmaster_vocab_mastered_v1',
  VOCAB_COMPLETED_DAYS: 'engmaster_vocab_completed_days_v1',
  GEMINI: 'engmaster_gemini_settings_v1',
  THEME: 'engmaster_theme_v1',
  SEED_VERSION: 'engmaster_seed_version_v7',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadLocalExerciseSets(): ExerciseSet[] {
  const seedVer = localStorage.getItem(KEYS.SEED_VERSION);
  const existing = safeRead<ExerciseSet[]>(KEYS.EXERCISES, []);

  // Tự động cập nhật/nạp các bộ bài tập mẫu mới nhất mà không xóa bài tập người dùng đã tự tạo
  if (seedVer !== '7') {
    const starterIds = new Set(STARTER_EXERCISE_SETS.map((s) => s.id));
    const userCustomSets = existing.filter((s) => !starterIds.has(s.id));
    const merged = [...STARTER_EXERCISE_SETS, ...userCustomSets];
    localStorage.setItem(KEYS.SEED_VERSION, '7');
    localStorage.setItem(KEYS.EXERCISES, JSON.stringify(merged));
    return merged;
  }
  return existing;
}

export function saveLocalExerciseSets(sets: ExerciseSet[]) {
  localStorage.setItem(KEYS.EXERCISES, JSON.stringify(sets));
}

export function loadLocalAttempts(): PracticeAttempt[] {
  return safeRead<PracticeAttempt[]>(KEYS.ATTEMPTS, []);
}

export function saveLocalAttempts(attempts: PracticeAttempt[]) {
  localStorage.setItem(KEYS.ATTEMPTS, JSON.stringify(attempts));
}

export function loadMasteredTopics(): string[] {
  return safeRead<string[]>(KEYS.MASTERED, []);
}

export function saveMasteredTopics(topics: string[]) {
  localStorage.setItem(KEYS.MASTERED, JSON.stringify(topics));
}

export function loadCustomVocabWords(): VocabWord[] {
  return safeRead<VocabWord[]>(KEYS.VOCAB_CUSTOM, []);
}

export function saveCustomVocabWords(words: VocabWord[]) {
  localStorage.setItem(KEYS.VOCAB_CUSTOM, JSON.stringify(words));
}

export function loadMasteredVocabIds(): string[] {
  return safeRead<string[]>(KEYS.VOCAB_MASTERED, []);
}

export function saveMasteredVocabIds(ids: string[]) {
  localStorage.setItem(KEYS.VOCAB_MASTERED, JSON.stringify(ids));
}

export function loadCompletedVocabDays(): number[] {
  const raw = safeRead<number[]>(KEYS.VOCAB_COMPLETED_DAYS, []);
  return Array.from(new Set(raw.filter((d) => typeof d === 'number' && d >= 1))).sort(
    (a, b) => a - b
  );
}

export function saveCompletedVocabDays(days: number[]) {
  const clean = Array.from(new Set(days.filter((d) => typeof d === 'number' && d >= 1))).sort(
    (a, b) => a - b
  );
  localStorage.setItem(KEYS.VOCAB_COMPLETED_DAYS, JSON.stringify(clean));
}

const rawEnvGeminiKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() || '';
const rawEnvGeminiModel = (import.meta.env.VITE_GEMINI_MODEL as string | undefined)?.trim() || '';

export const envGeminiApiKey =
  rawEnvGeminiKey && !rawEnvGeminiKey.includes('your-gemini-api-key') ? rawEnvGeminiKey : '';

export const hasEnvGeminiKey = Boolean(envGeminiApiKey);

const DEPRECATED_MODELS = new Set(['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-2.0-flash']);

export function loadGeminiSettings(): GeminiSettings {
  const saved = safeRead<Partial<GeminiSettings>>(KEYS.GEMINI, {});
  const envModel =
    rawEnvGeminiModel && !DEPRECATED_MODELS.has(rawEnvGeminiModel) ? rawEnvGeminiModel : '';
  const savedModel =
    saved.model && !DEPRECATED_MODELS.has(saved.model) ? saved.model : '';

  return {
    apiKey: saved.apiKey?.trim() || envGeminiApiKey,
    model: savedModel || envModel || 'gemini-3.5-flash-lite',
    customModel: saved.customModel || '',
  };
}

export function saveGeminiSettings(settings: GeminiSettings) {
  localStorage.setItem(KEYS.GEMINI, JSON.stringify(settings));
}

export function loadTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(KEYS.THEME);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark') {
  localStorage.setItem(KEYS.THEME, theme);
}

// ---------- Supabase Cloud Sync helpers ----------

export async function fetchCloudData(userId: string) {
  if (!supabase) return null;

  const [setsRes, attemptsRes, progressRes] = await Promise.all([
    supabase
      .from('exercise_sets')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('practice_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false })
      .limit(100),
    supabase.from('user_progress').select('mastered_topics').eq('user_id', userId).maybeSingle(),
  ]);

  if (setsRes.error) throw setsRes.error;
  if (attemptsRes.error) throw attemptsRes.error;

  const sets: ExerciseSet[] = (setsRes.data || []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description || '',
    topic: row.topic || 'Tổng hợp',
    level: row.level || 'B1',
    source: row.source === 'ai' ? 'ai' : 'manual',
    questions: Array.isArray(row.questions) ? row.questions : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    synced: true,
  }));

  const attempts: PracticeAttempt[] = (attemptsRes.data || []).map((row) => ({
    id: row.id,
    exerciseSetId: row.exercise_set_id || '',
    exerciseSetTitle: row.exercise_set_title,
    score: row.score,
    total: row.total,
    answers: row.answers || {},
    completedAt: row.completed_at,
    synced: true,
  }));

  const mastered: string[] = Array.isArray(progressRes.data?.mastered_topics)
    ? progressRes.data.mastered_topics
    : [];

  return { sets, attempts, mastered };
}

export async function upsertCloudExerciseSet(userId: string, set: ExerciseSet) {
  if (!supabase) return;
  const { error } = await supabase.from('exercise_sets').upsert({
    id: set.id,
    user_id: userId,
    title: set.title,
    description: set.description,
    topic: set.topic,
    level: set.level,
    source: set.source,
    questions: set.questions,
    created_at: set.createdAt,
    updated_at: set.updatedAt,
  });
  if (error) throw error;
}

export async function deleteCloudExerciseSet(userId: string, id: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('exercise_sets')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function insertCloudAttempt(userId: string, attempt: PracticeAttempt) {
  if (!supabase) return;
  const { error } = await supabase.from('practice_attempts').upsert({
    id: attempt.id,
    user_id: userId,
    exercise_set_id: attempt.exerciseSetId || null,
    exercise_set_title: attempt.exerciseSetTitle,
    score: attempt.score,
    total: attempt.total,
    answers: attempt.answers,
    completed_at: attempt.completedAt,
  });
  if (error) throw error;
}

export async function upsertCloudMastered(userId: string, masteredTopics: string[]) {
  if (!supabase) return;
  const { error } = await supabase.from('user_progress').upsert({
    user_id: userId,
    mastered_topics: masteredTopics,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}
