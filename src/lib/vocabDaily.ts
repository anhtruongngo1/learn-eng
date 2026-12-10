import { VOCAB_TOPICS, VocabTopicMeta, VocabWord } from '../data/vocabulary';

export const DAILY_VOCAB_SIZE = 30;

export interface DailyVocabLesson {
  day: number;
  words: VocabWord[];
  startNumber: number;
  endNumber: number;
  topics: VocabTopicMeta[];
  masteredCount: number;
  isCompleted: boolean;
  isStarted: boolean;
}

/**
 * Sắp xếp toàn bộ kho từ vựng lần lượt theo đúng thứ tự 15 chủ đề
 * (học trọn từng chủ đề rồi chuyển sang chủ đề kế tiếp cho đến hết 3.000+ từ),
 * sau đó chia đều mỗi ngày 30 từ.
 */
export function buildDailyVocabLessons(
  allWords: VocabWord[],
  masteredIds: string[],
  completedDays: number[],
  dailySize = DAILY_VOCAB_SIZE
): DailyVocabLesson[] {
  const masteredSet = new Set(masteredIds);
  const completedSet = new Set(completedDays);
  const topicMap = new Map<string, VocabTopicMeta>(VOCAB_TOPICS.map((t) => [t.id, t]));

  // Gom từ theo đúng thứ tự 15 chủ đề; trong mỗi chủ đề giữ nguyên thứ tự chuẩn (builtin trước, custom sau)
  const grouped = new Map<string, VocabWord[]>();
  for (const t of VOCAB_TOPICS) grouped.set(t.id, []);
  const otherWords: VocabWord[] = [];

  for (const w of allWords) {
    const list = grouped.get(w.topicId);
    if (list) list.push(w);
    else otherWords.push(w);
  }

  const orderedWords: VocabWord[] = [];
  for (const t of VOCAB_TOPICS) {
    const list = grouped.get(t.id) || [];
    const builtin = list.filter((w) => w.source !== 'manual' && w.source !== 'ai');
    const custom = list.filter((w) => w.source === 'manual' || w.source === 'ai');
    orderedWords.push(...builtin, ...custom);
  }
  orderedWords.push(...otherWords);

  const lessons: DailyVocabLesson[] = [];
  for (let i = 0; i < orderedWords.length; i += dailySize) {
    const slice = orderedWords.slice(i, i + dailySize);
    const day = Math.floor(i / dailySize) + 1;
    const seenTopicIds = new Set<string>();
    const topics: VocabTopicMeta[] = [];
    let masteredCount = 0;

    for (const w of slice) {
      if (masteredSet.has(w.id)) masteredCount++;
      if (!seenTopicIds.has(w.topicId)) {
        seenTopicIds.add(w.topicId);
        const meta = topicMap.get(w.topicId);
        if (meta) topics.push(meta);
      }
    }

    const isCompleted = completedSet.has(day) || (slice.length > 0 && masteredCount === slice.length);
    const isStarted = isCompleted || masteredCount > 0;

    lessons.push({
      day,
      words: slice,
      startNumber: i + 1,
      endNumber: i + slice.length,
      topics,
      masteredCount,
      isCompleted,
      isStarted,
    });
  }

  return lessons;
}
