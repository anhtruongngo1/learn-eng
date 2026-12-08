import { VOCAB_TOPICS, VocabWord } from './vocabTopics';
import { VOCAB_CORE_PART_1 } from './vocabCore1';
import { VOCAB_CORE_PART_2 } from './vocabCore2';

export { VOCAB_TOPICS };
export type { VocabTopicMeta, VocabWord } from './vocabTopics';

const ALL_TUPLES = [...VOCAB_CORE_PART_1, ...VOCAB_CORE_PART_2];

export const BUILTIN_VOCAB_WORDS: VocabWord[] = ALL_TUPLES.map(
  ([topicId, word, ipa, pos, level, meaning, exampleEn, exampleVi], idx) => ({
    id: `vocab-${topicId}-${idx + 1}`,
    topicId,
    word,
    ipa,
    pos,
    level,
    meaning,
    exampleEn,
    exampleVi,
    source: 'builtin',
  })
);

export const VOCAB_GOAL_TOTAL = VOCAB_TOPICS.reduce((sum, t) => sum + t.targetCount, 0); // 3000 từ
