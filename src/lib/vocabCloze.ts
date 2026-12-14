import { VocabWord } from '../data/vocabulary';
import { generateVocabClozeWithGemini } from './gemini';

export interface ClozeQuestionItem {
  word: VocabWord;
  sentenceWithBlank: string;
  fullSentence: string;
  vietnameseHint: string;
  expectedAnswer: string;
  acceptableAnswers: string[];
  source: 'ai' | 'offline';
}

const HISTORY_STORAGE_KEY = 'engmaster_vocab_cloze_history_v1';
const MAX_HISTORY_PER_WORD = 8;

export function loadClozeHistory(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

export function recordClozeHistory(items: Array<{ wordId: string; sentence: string }>) {
  if (!items.length) return;
  const history = loadClozeHistory();
  for (const { wordId, sentence } of items) {
    const clean = sentence.trim();
    if (!clean) continue;
    const prev = Array.isArray(history[wordId]) ? history[wordId] : [];
    const deduped = [...prev.filter((s) => s !== clean), clean].slice(-MAX_HISTORY_PER_WORD);
    history[wordId] = deduped;
  }
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Bỏ qua nếu bộ nhớ đầy
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildFromExample(word: VocabWord): Omit<ClozeQuestionItem, 'source'> | null {
  const ex = (word.exampleEn || '').trim();
  const base = word.word.trim();
  if (!ex || !base) return null;

  // Khớp chính xác từ gốc hoặc các biến thể cơ bản (-s, -es, -ed, -ing, -d)
  const stem = base.length > 4 && base.endsWith('e') ? base.slice(0, -1) : base;
  const pattern = new RegExp(
    `\\b(${escapeRegExp(base)}(?:s|es|ed|d|ing)?|${escapeRegExp(stem)}(?:ing|ed|ies|ied))\\b`,
    'i'
  );
  const match = ex.match(pattern);
  if (!match) return null;

  const matchedText = match[0];
  const sentenceWithBlank = ex.replace(pattern, '_____');
  const acceptable = Array.from(
    new Set([matchedText.toLowerCase(), base.toLowerCase()])
  );

  return {
    word,
    sentenceWithBlank,
    fullSentence: ex,
    vietnameseHint: word.exampleVi || `Nghĩa của từ cần điền: ${word.meaning}`,
    expectedAnswer: matchedText,
    acceptableAnswers: acceptable,
  };
}

interface OfflineTemplate {
  en: (blank: string) => string;
  vi: (meaning: string) => string;
}

const NOUN_TEMPLATES: OfflineTemplate[] = [
  {
    en: (b) => `During our discussion today, everyone talked about the importance of ${b}.`,
    vi: (m) => `Trong buổi thảo luận hôm nay, mọi người đã nói về tầm quan trọng của "${m}".`,
  },
  {
    en: (b) => `She wrote a detailed note about ${b} before the presentation started.`,
    vi: (m) => `Cô ấy đã ghi chú chi tiết về "${m}" trước khi bài thuyết trình bắt đầu.`,
  },
  {
    en: (b) => `Could you give me a clearer example of ${b} in everyday life?`,
    vi: (m) => `Bạn có thể cho tôi một ví dụ rõ hơn về "${m}" trong đời sống hàng ngày không?`,
  },
  {
    en: (b) => `The article explains how ${b} can make a big difference in our daily routine.`,
    vi: (m) => `Bài báo giải thích cách "${m}" có thể tạo ra khác biệt lớn trong sinh hoạt hàng ngày.`,
  },
  {
    en: (b) => `We need to pay more attention to ${b} if we want better results.`,
    vi: (m) => `Chúng ta cần chú ý hơn tới "${m}" nếu muốn có kết quả tốt hơn.`,
  },
  {
    en: (b) => `My teacher asked us to prepare a short topic related to ${b}.`,
    vi: (m) => `Giáo viên yêu cầu chúng tôi chuẩn bị một chủ đề ngắn liên quan đến "${m}".`,
  },
];

const VERB_TEMPLATES: OfflineTemplate[] = [
  {
    en: (b) => `You should try to ${b} carefully before making your final decision.`,
    vi: (m) => `Bạn nên cố gắng "${m}" thật cẩn thận trước khi đưa ra quyết định cuối cùng.`,
  },
  {
    en: (b) => `Every member of the team agreed to ${b} as soon as possible.`,
    vi: (m) => `Mọi thành viên trong nhóm đã đồng ý sẽ "${m}" càng sớm càng tốt.`,
  },
  {
    en: (b) => `It is not always easy to ${b} when you are under a lot of pressure.`,
    vi: (m) => `Không phải lúc nào cũng dễ "${m}" khi bạn đang chịu nhiều áp lực.`,
  },
  {
    en: (b) => `She promised to ${b} right after she finished her morning tasks.`,
    vi: (m) => `Cô ấy đã hứa sẽ "${m}" ngay sau khi hoàn thành công việc buổi sáng.`,
  },
  {
    en: (b) => `We plan to ${b} together during the upcoming weekend.`,
    vi: (m) => `Chúng tôi dự định sẽ cùng nhau "${m}" vào dịp cuối tuần sắp tới.`,
  },
  {
    en: (b) => `Learning how to ${b} effectively will save you a lot of time.`,
    vi: (m) => `Học cách "${m}" hiệu quả sẽ giúp bạn tiết kiệm rất nhiều thời gian.`,
  },
];

const ADJ_TEMPLATES: OfflineTemplate[] = [
  {
    en: (b) => `Many people found the whole situation surprisingly ${b}.`,
    vi: (m) => `Nhiều người cảm thấy toàn bộ tình huống này thật bất ngờ vì nó "${m}".`,
  },
  {
    en: (b) => `From my point of view, this plan looks much more ${b} than the previous one.`,
    vi: (m) => `Theo quan điểm của tôi, kế hoạch này trông "${m}" hơn nhiều so với kế hoạch trước.`,
  },
  {
    en: (b) => `Staying ${b} in difficult moments is a skill everyone should practice.`,
    vi: (m) => `Giữ được sự "${m}" trong những lúc khó khăn là kỹ năng ai cũng nên rèn luyện.`,
  },
  {
    en: (b) => `Their new proposal sounds very ${b}, so the manager approved it immediately.`,
    vi: (m) => `Đề xuất mới của họ nghe rất "${m}", vì vậy quản lý đã duyệt ngay lập tức.`,
  },
  {
    en: (b) => `Honestly, I did not expect the final outcome to be so ${b}.`,
    vi: (m) => `Thật lòng mà nói, tôi không ngờ kết quả cuối cùng lại "${m}" đến vậy.`,
  },
  {
    en: (b) => `Everyone in the room agreed that the idea was truly ${b}.`,
    vi: (m) => `Mọi người trong phòng đều đồng ý rằng ý tưởng đó thực sự "${m}".`,
  },
];

const ADV_TEMPLATES: OfflineTemplate[] = [
  {
    en: (b) => `She handled the unexpected problem ${b}, which impressed all her colleagues.`,
    vi: (m) => `Cô ấy đã xử lý sự cố bất ngờ một cách "${m}", khiến mọi đồng nghiệp đều ấn tượng.`,
  },
  {
    en: (b) => `Please speak ${b} so that everyone in the back row can follow clearly.`,
    vi: (m) => `Vui lòng nói một cách "${m}" để mọi người ở hàng ghế sau có thể theo dõi rõ ràng.`,
  },
  {
    en: (b) => `The team completed the assignment ${b} ahead of the deadline.`,
    vi: (m) => `Cả nhóm đã hoàn thành nhiệm vụ một cách "${m}" trước thời hạn.`,
  },
  {
    en: (b) => `Things changed ${b} after the new policy took effect last month.`,
    vi: (m) => `Mọi thứ đã thay đổi "${m}" sau khi chính sách mới có hiệu lực từ tháng trước.`,
  },
  {
    en: (b) => `He listened ${b} before sharing his honest feedback.`,
    vi: (m) => `Anh ấy lắng nghe một cách "${m}" trước khi đưa ra góp ý thẳng thắn.`,
  },
];

const GENERAL_TEMPLATES: OfflineTemplate[] = [
  {
    en: (b) => `In this context, the most accurate expression to use is "${b}".`,
    vi: (m) => `Trong ngữ cảnh này, từ/cụm từ chính xác nhất mang nghĩa "${m}" là từ cần điền.`,
  },
  {
    en: (b) => `We often come across the word "${b}" in daily conversations and news reports.`,
    vi: (m) => `Chúng ta thường gặp từ mang nghĩa "${m}" trong giao tiếp hàng ngày và bản tin.`,
  },
  {
    en: (b) => `Make sure you remember how to use "${b}" properly in real situations.`,
    vi: (m) => `Hãy chắc chắn bạn nhớ cách dùng từ mang nghĩa "${m}" đúng trong tình huống thực tế.`,
  },
  {
    en: (b) => `Her explanation became much clearer once she used the expression "${b}".`,
    vi: (m) => `Lời giải thích của cô ấy rõ ràng hơn hẳn khi dùng từ mang nghĩa "${m}".`,
  },
];

function getTemplatesForPos(pos: string): OfflineTemplate[] {
  const p = pos.toLowerCase();
  if (p.startsWith('v')) return VERB_TEMPLATES;
  if (p.startsWith('adj')) return ADJ_TEMPLATES;
  if (p.startsWith('adv')) return ADV_TEMPLATES;
  if (p.startsWith('n')) return NOUN_TEMPLATES;
  return GENERAL_TEMPLATES;
}

export function buildOfflineClozeForWord(
  word: VocabWord,
  history: Record<string, string[]>
): ClozeQuestionItem {
  const used = new Set(history[word.id] || []);
  const candidates: ClozeQuestionItem[] = [];

  const fromEx = buildFromExample(word);
  if (fromEx) {
    candidates.push({ ...fromEx, source: 'offline' });
  }

  const templates = getTemplatesForPos(word.pos);
  for (const tpl of templates) {
    const sentenceWithBlank = tpl.en('_____');
    const fullSentence = tpl.en(word.word);
    candidates.push({
      word,
      sentenceWithBlank,
      fullSentence,
      vietnameseHint: tpl.vi(word.meaning),
      expectedAnswer: word.word,
      acceptableAnswers: [word.word.toLowerCase()],
      source: 'offline',
    });
  }

  // Ưu tiên chọn câu chưa từng xuất hiện trong lịch sử
  const unseen = candidates.filter((c) => !used.has(c.sentenceWithBlank));
  const pool =
    unseen.length > 0
      ? unseen
      : candidates.filter((c) => c.sentenceWithBlank !== (history[word.id] || []).slice(-1)[0]);

  const finalPool = pool.length > 0 ? pool : candidates;
  const picked = finalPool[Math.floor(Math.random() * finalPool.length)];
  return picked;
}

/**
 * Tạo danh sách câu điền từ vào ô trống (không trùng lặp) cho 1 phần (tối đa 50 từ).
 * - Nếu bật AI & có mạng & có API Key: gọi Gemini AI sinh câu mới hoàn toàn, truyền lịch sử câu cũ để tránh lặp.
 * - Các từ còn thiếu (hoặc khi offline/tắt AI): tự động dùng bộ sinh đa mẫu offline không lặp lịch sử.
 */
export async function generateClozeDeckForChunk(params: {
  words: VocabWord[];
  useAi: boolean;
  apiKey: string;
  model: string;
  isOnline: boolean;
  onProgress?: (done: number, total: number) => void;
}): Promise<{ items: ClozeQuestionItem[]; aiCount: number; aiError?: string }> {
  const history = loadClozeHistory();
  let aiMap: Record<
    string,
    {
      wordId: string;
      sentenceWithBlank: string;
      fullSentence: string;
      vietnameseHint: string;
      expectedAnswer: string;
    }
  > = {};
  let aiError: string | undefined;

  if (params.useAi && params.isOnline && params.apiKey.trim()) {
    try {
      aiMap = await generateVocabClozeWithGemini({
        apiKey: params.apiKey,
        model: params.model,
        words: params.words,
        avoidHistoryByWordId: history,
        onProgress: params.onProgress,
      });
    } catch (err) {
      aiError =
        err instanceof Error
          ? err.message
          : 'Không thể kết nối Gemini AI, đã tự chuyển sang bộ sinh câu Offline.';
    }
  }

  let aiCount = 0;
  const items: ClozeQuestionItem[] = params.words.map((word) => {
    const aiItem = aiMap[word.id];
    if (aiItem) {
      aiCount++;
      const acceptable = Array.from(
        new Set([aiItem.expectedAnswer.toLowerCase(), word.word.toLowerCase()])
      );
      return {
        word,
        sentenceWithBlank: aiItem.sentenceWithBlank,
        fullSentence: aiItem.fullSentence,
        vietnameseHint: aiItem.vietnameseHint || `Gợi ý nghĩa: ${word.meaning}`,
        expectedAnswer: aiItem.expectedAnswer,
        acceptableAnswers: acceptable,
        source: 'ai',
      };
    }
    return buildOfflineClozeForWord(word, history);
  });

  // Lưu lịch sử các câu đã dùng để các lần dò sau luôn sinh câu khác
  recordClozeHistory(
    items.map((it) => ({ wordId: it.word.id, sentence: it.sentenceWithBlank }))
  );

  return { items, aiCount, aiError };
}
