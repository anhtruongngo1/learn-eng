import { CefrLevel, Question, QuestionType } from '../types';
import { VocabWord } from '../data/vocabTopics';
import {
  ConversationMessage,
  ConversationScenario,
  SentenceCheckResult,
  SpeakingFeedbackResult,
  SpeechDeliveryMetrics,
} from '../types/dailyLS';

export const GEMINI_MODELS = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    badge: 'Khuyên dùng • Hỗ trợ tài khoản mới',
    desc: 'Model mới nhất Google khuyến nghị cho API Key mới, tốc độ rất nhanh và ổn định.',
  },
  {
    id: 'gemini-3.5-flash',
    label: 'Gemini 3.5 Flash',
    badge: 'Nhanh • Cân bằng',
    desc: 'Phản hồi nhanh, cân bằng tốt giữa tốc độ và độ sâu phân tích ngữ pháp.',
  },
  {
    id: 'gemini-3.5-pro',
    label: 'Gemini 3.5 Pro',
    badge: 'Chuyên sâu • Chính xác cao',
    desc: 'Phân tích ngữ pháp sâu và giải thích chi tiết (cần gói hỗ trợ Pro).',
  },
];

export interface GenerateExerciseParams {
  apiKey: string;
  model: string;
  topic: string;
  level: CefrLevel;
  count: number;
  types: QuestionType[];
  customNotes?: string;
}

export interface GeneratedExerciseResult {
  title: string;
  description: string;
  questions: Question[];
}

function getEndpoint(model: string, apiKey: string) {
  const cleanModel = model.trim() || 'gemini-3.5-flash-lite';
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanModel
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
}

export async function fetchAvailableGeminiModels(
  apiKey: string
): Promise<Array<{ id: string; label: string; desc: string }>> {
  if (!apiKey.trim()) {
    throw new Error('Vui lòng nhập API Key trước khi tải danh sách model.');
  }
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    apiKey.trim()
  )}`;
  const response = await fetch(url);
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(parseApiError(response.status, errText));
  }
  const data = await response.json();
  const rawModels: Array<{
    name?: string;
    displayName?: string;
    description?: string;
    supportedGenerationMethods?: string[];
  }> = Array.isArray(data?.models) ? data.models : [];

  return rawModels
    .filter(
      (m) =>
        m.name?.includes('gemini') &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m) => {
      const id = String(m.name || '').replace(/^models\//, '');
      return {
        id,
        label: m.displayName || id,
        desc: m.description || '',
      };
    });
}

function parseApiError(status: number, bodyText: string): string {
  try {
    const parsed = JSON.parse(bodyText);
    const msg = parsed?.error?.message as string | undefined;
    if (status === 400 && msg?.toLowerCase().includes('api key')) {
      return 'API Key Gemini không hợp lệ. Vui lòng kiểm tra lại key trong trang Cài đặt.';
    }
    if (status === 403) {
      return 'API Key không có quyền truy cập model này hoặc đã bị giới hạn.';
    }
    if (status === 404) {
      return `Model không tồn tại hoặc chưa hỗ trợ trên API Key này (${msg || '404'}). Hãy chọn Gemini 3.5 Flash Lite hoặc bấm "Tải danh sách model khả dụng" trong Cài đặt.`;
    }
    if (status === 429) {
      return 'Bạn đã vượt quá giới hạn request (Rate Limit / Quota) của Gemini API. Vui lòng đợi 1 phút hoặc chuyển sang model khác trong Cài đặt.';
    }
    if (status === 503 || status === 500 || msg?.toLowerCase().includes('high demand')) {
      return 'Máy chủ Gemini đang quá tải tạm thời (503). Hệ thống đã tự thử lại & chuyển model dự phòng nhưng vẫn bận — bạn hãy đợi vài giây rồi bấm lại nhé!';
    }
    return msg || `Lỗi Gemini API (HTTP ${status})`;
  } catch {
    if (status === 503) {
      return 'Máy chủ Gemini đang quá tải tạm thời (503). Bạn hãy đợi vài giây rồi bấm thử lại nhé!';
    }
    return `Lỗi kết nối Gemini API (HTTP ${status})`;
  }
}

const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.5-pro'];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiGenerate(
  apiKey: string,
  preferredModel: string,
  payload: Record<string, unknown>
): Promise<unknown> {
  const primary = preferredModel.trim() || 'gemini-3.5-flash-lite';
  const candidates = [primary, ...FALLBACK_MODELS.filter((m) => m !== primary)];

  let lastStatus = 500;
  let lastErrText = '';

  for (let mIdx = 0; mIdx < candidates.length; mIdx++) {
    const currentModel = candidates[mIdx];
    const maxAttempts = mIdx === 0 ? 2 : 1; // Thử lại 1 lần cho model chính nếu gặp 503

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const response = await fetch(getEndpoint(currentModel, apiKey), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        return response.json();
      }

      const errText = await response.text();
      lastStatus = response.status;
      lastErrText = errText;

      const isOverloaded =
        response.status === 503 ||
        response.status === 429 ||
        errText.toLowerCase().includes('high demand') ||
        errText.toLowerCase().includes('overloaded');

      // Lỗi API key sai / không hợp lệ -> dừng ngay không cần thử model khác
      if (response.status === 400 || response.status === 401 || response.status === 403) {
        throw new Error(parseApiError(response.status, errText));
      }

      // Model chính quá tải -> chờ 1.2s rồi thử lại lần 2 trước khi chuyển model dự phòng
      if (isOverloaded && attempt < maxAttempts) {
        await sleep(1200);
        continue;
      }

      // Nếu không phải quá tải và đây là model chính (VD: 404 model cũ) -> dừng báo lỗi rõ ràng
      if (!isOverloaded && mIdx === 0) {
        throw new Error(parseApiError(response.status, errText));
      }

      // Nếu đang thử fallback mà gặp 404 hoặc 503 -> chuyển tiếp fallback kế tiếp
      break;
    }
  }

  throw new Error(parseApiError(lastStatus, lastErrText));
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

const TYPE_DESCRIPTIONS: Record<QuestionType, string> = {
  multiple_choice:
    'multiple_choice: Câu hỏi trắc nghiệm 4 lựa chọn trong mảng "options" (không gắn nhãn A./B./C./D., chỉ ghi nội dung đáp án). "correctAnswer" phải khớp chính xác 1 phần tử trong "options".',
  fill_blank:
    'fill_blank: Điền từ/chia động từ vào chỗ trống (dùng "_____" trong "prompt"). Nếu là chia động từ, đặt động từ nguyên mẫu trong ngoặc hoặc ở trường "hint". "options" để mảng rỗng []. Có thể thêm "acceptableAnswers" cho dạng viết tắt/đầy đủ.',
  error_correction:
    'error_correction: Đưa ra 1 câu tiếng Anh có ĐÚNG 1 lỗi ngữ pháp trong "prompt" (hướng dẫn rõ yêu cầu sửa lỗi hoặc viết lại câu đúng). Trong "hint" gợi ý vùng lỗi. "correctAnswer" là câu hoàn chỉnh đã sửa đúng (hoặc từ đúng nếu đề yêu cầu). Nên yêu cầu viết lại cả câu đúng để dễ chấm.',
  sentence_reorder:
    'sentence_reorder: Sắp xếp các từ/cụm từ thành câu hoàn chỉnh. "prompt" mô tả ngữ cảnh ngắn hoặc yêu cầu sắp xếp (VD: "Sắp xếp các từ sau thành câu hoàn chỉnh:"). "options" là mảng các từ/cụm từ ĐÃ ĐƯỢC XÁO TRỘN ngẫu nhiên. "correctAnswer" là câu hoàn chỉnh đúng thứ tự, đúng dấu câu.',
};

export async function generateExercisesWithGemini(
  params: GenerateExerciseParams
): Promise<GeneratedExerciseResult> {
  if (!params.apiKey.trim()) {
    throw new Error('Chưa nhập Gemini API Key. Vui lòng vào Cài đặt để thêm key.');
  }

  const selectedTypeRules = params.types.map((t) => `- ${TYPE_DESCRIPTIONS[t]}`).join('\n');

  const systemPrompt = `Bạn là giáo viên tiếng Anh chuyên nghiệp người Việt Nam, chuyên biên soạn bài tập chuẩn mực cho người Việt học tiếng Anh.
Hãy tạo một bộ bài tập gồm đúng ${params.count} câu hỏi.
- Chủ đề ngữ pháp / nội dung: ${params.topic}
- Trình độ CEFR: ${params.level}
- Các dạng câu hỏi được phép sử dụng (phân bổ đều):
${selectedTypeRules}
${params.customNotes?.trim() ? `- Yêu cầu bổ sung từ người học: ${params.customNotes.trim()}` : ''}

QUY TẮC BẮT BUỘC:
1. Trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm text bên ngoài).
2. Mọi lời giải thích ("explanation") và "hint" viết bằng tiếng Việt tự nhiên, rõ ràng, chỉ rõ cấu trúc/thì/dấu hiệu nhận biết.
3. Đối với dạng "sentence_reorder", đảm bảo ghép các phần tử trong "options" lại tạo thành đúng câu "correctAnswer" (không thừa/thiếu từ) và thứ tự trong "options" đã bị xáo trộn.
4. Đối với dạng "error_correction", yêu cầu người học viết lại câu đúng hoàn chỉnh và đặt câu đúng hoàn chỉnh vào "correctAnswer".
5. Schema JSON bắt buộc:
{
  "title": "Tiêu đề ngắn gọn hấp dẫn cho bộ bài tập",
  "description": "Mô tả 1-2 câu về mục tiêu luyện tập",
  "questions": [
    {
      "type": "multiple_choice | fill_blank | error_correction | sentence_reorder",
      "prompt": "Nội dung câu hỏi",
      "options": ["..."],
      "hint": "Gợi ý ngắn (có thể để chuỗi rỗng)",
      "correctAnswer": "Đáp án chuẩn",
      "acceptableAnswers": ["Biến thể đáp án khác nếu có"],
      "explanation": "Giải thích chi tiết bằng tiếng Việt"
    }
  ]
}`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: systemPrompt }] }],
    generationConfig: {
      temperature: 0.7,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini không trả về nội dung. Vui lòng thử lại.');
  }

  let parsed: {
    title?: string;
    description?: string;
    questions?: Array<Partial<Question>>;
  };

  try {
    parsed = JSON.parse(extractJsonObject(rawText));
  } catch {
    throw new Error('Không thể phân tích JSON từ Gemini. Vui lòng nhấn tạo lại.');
  }

  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('Danh sách câu hỏi trả về trống. Vui lòng thử lại.');
  }

  const validTypes: QuestionType[] = [
    'multiple_choice',
    'fill_blank',
    'error_correction',
    'sentence_reorder',
  ];

  const questions: Question[] = parsed.questions.map((q, idx) => {
    const type: QuestionType = validTypes.includes(q.type as QuestionType)
      ? (q.type as QuestionType)
      : params.types[0] || 'multiple_choice';

    return {
      id: crypto.randomUUID ? crypto.randomUUID() : `q-${Date.now()}-${idx}`,
      type,
      prompt: String(q.prompt || '').trim(),
      options: Array.isArray(q.options) ? q.options.map((o) => String(o)) : [],
      hint: q.hint ? String(q.hint).trim() : undefined,
      correctAnswer: String(q.correctAnswer || '').trim(),
      acceptableAnswers: Array.isArray(q.acceptableAnswers)
        ? q.acceptableAnswers.map((a) => String(a).trim()).filter(Boolean)
        : [],
      explanation: String(q.explanation || 'Chưa có giải thích.').trim(),
    };
  });

  return {
    title: parsed.title?.trim() || `Luyện tập ${params.topic} (${params.level})`,
    description:
      parsed.description?.trim() ||
      `Bộ ${questions.length} câu hỏi về ${params.topic} trình độ ${params.level} được tạo bởi Gemini AI.`,
    questions,
  };
}

export interface ExtractFromDocumentParams {
  apiKey: string;
  model: string;
  fileName: string;
  /** Nội dung text đã đọc từ .docx / .txt */
  extractedText?: string;
  /** Hoặc file nhị phân (.pdf / ảnh) gửi multimodal */
  inlineFile?: { mimeType: string; base64: string };
  /** 0 = không giới hạn, lấy toàn bộ câu hỏi có trong file */
  maxQuestions: number;
  preferredTitle?: string;
  customInstructions?: string;
  onProgress?: (info: {
    chunkIndex: number;
    totalChunks: number;
    extractedCount: number;
  }) => void;
}

function splitDocumentIntoChunks(text: string, maxChars = 4800): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (normalized.length <= maxChars) return [normalized];

  const lines = normalized.split('\n');
  const chunks: string[] = [];
  let current = '';

  for (const line of lines) {
    // Nếu 1 dòng đơn lẻ quá dài
    if (line.length > maxChars) {
      if (current.trim()) {
        chunks.push(current.trim());
        current = '';
      }
      for (let i = 0; i < line.length; i += maxChars) {
        chunks.push(line.slice(i, i + maxChars));
      }
      continue;
    }

    if (current.length + line.length + 1 > maxChars && current.trim()) {
      chunks.push(current.trim());
      current = line;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export async function extractExercisesFromDocumentWithGemini(
  params: ExtractFromDocumentParams
): Promise<GeneratedExerciseResult & { detectedTopic: string; detectedLevel: CefrLevel }> {
  if (!params.apiKey.trim()) {
    throw new Error('Chưa nhập Gemini API Key. Vui lòng vào Cài đặt để thêm key.');
  }

  const typeRules = (Object.keys(TYPE_DESCRIPTIONS) as QuestionType[])
    .map((t) => `- ${TYPE_DESCRIPTIONS[t]}`)
    .join('\n');

  const validTypes: QuestionType[] = [
    'multiple_choice',
    'fill_blank',
    'error_correction',
    'sentence_reorder',
  ];
  const validLevels: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

  const buildPrompt = (remainingLimit: number, chunkNote: string) => {
    const limitText =
      remainingLimit > 0
        ? `Trích xuất tối đa ${remainingLimit} câu hỏi bài tập từ phần tài liệu này.`
        : 'Trích xuất TẤT CẢ các câu hỏi bài tập có trong phần tài liệu này, KHÔNG bỏ sót câu nào. Nếu phần này chỉ có lý thuyết mà không có câu hỏi bài tập nào thì trả về "questions": [].';

    return `Bạn là giáo viên tiếng Anh chuyên nghiệp người Việt Nam.
Nhiệm vụ: Đọc phần tài liệu bài tập tiếng Anh dưới đây (file: "${params.fileName}"${chunkNote}) và CHUYỂN ĐỔI toàn bộ bài tập thành câu hỏi tương tác chuẩn JSON.

YÊU CẦU QUAN TRỌNG:
1. Chỉ trích xuất CÁC CÂU HỎI BÀI TẬP thực sự có trong tài liệu (bỏ qua phần lý thuyết/giảng bài thuần túy). Giữ sát nội dung câu hỏi tiếng Anh gốc.
2. ${limitText}
3. Tự động chọn dạng phù hợp nhất trong 4 dạng:
${typeRules}
4. Nếu tài liệu gốc chưa có đáp án/lời giải, TỰ GIẢI chính xác tuyệt đối, điền "correctAnswer", "acceptableAnswers" (nếu có dạng viết tắt/đầy đủ) và "explanation" giải thích ngắn gọn, súc tích (1-2 câu tiếng Việt).
5. Câu khoanh tròn 2-4 phương án (VD: "(am / is / are)" hoặc "will / is going to") → chuyển thành "multiple_choice".
6. Câu chia động từ trong ngoặc (VD: "She (go) _____ to school") → chuyển thành "fill_blank" (đáp án là phần chia đúng, VD: "goes").
7. Câu sắp xếp từ hoặc viết lại câu từ gợi ý → chọn "sentence_reorder" (nếu có từ xáo trộn) hoặc "fill_blank" (nếu viết câu hoàn chỉnh).
${params.customInstructions?.trim() ? `8. Yêu cầu bổ sung từ người dùng: ${params.customInstructions.trim()}` : ''}

TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ theo schema:
{
  "title": "Tên bộ bài tập ngắn gọn",
  "description": "Mô tả ngắn 1 câu về nội dung bài tập",
  "detectedTopic": "Chủ đề ngữ pháp/từ vựng chính",
  "detectedLevel": "A1 | A2 | B1 | B2 | C1",
  "questions": [
    {
      "type": "multiple_choice | fill_blank | error_correction | sentence_reorder",
      "prompt": "Nội dung câu hỏi",
      "options": ["..."],
      "hint": "Gợi ý ngắn nếu cần",
      "correctAnswer": "Đáp án chuẩn",
      "acceptableAnswers": ["Biến thể khác nếu có"],
      "explanation": "Giải thích súc tích 1-2 câu bằng tiếng Việt"
    }
  ]
}`;
  };

  type RawDocResult = {
    title?: string;
    description?: string;
    detectedTopic?: string;
    detectedLevel?: CefrLevel;
    questions?: Array<Partial<Question>>;
  };

  const extractSinglePart = async (
    parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }>
  ): Promise<RawDocResult> => {
    const data = (await callGeminiGenerate(params.apiKey, params.model, {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.25,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

    const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini không trả về dữ liệu trích xuất. Vui lòng thử lại.');
    }
    try {
      return JSON.parse(extractJsonObject(rawText)) as RawDocResult;
    } catch {
      throw new Error(
        'Phản hồi JSON từ Gemini bị cắt ngang do đoạn quá nhiều câu. Hãy thử bấm lại hoặc giảm nhẹ nội dung.'
      );
    }
  };

  const allQuestions: Question[] = [];
  const seenPrompts = new Set<string>();
  let metaTitle = '';
  let metaDesc = '';
  let metaTopic = '';
  let metaLevel: CefrLevel = 'B1';

  const appendParsedQuestions = (parsed: RawDocResult, chunkIdx: number) => {
    if (!metaTitle && parsed.title?.trim()) metaTitle = parsed.title.trim();
    if (!metaDesc && parsed.description?.trim()) metaDesc = parsed.description.trim();
    if (!metaTopic && parsed.detectedTopic?.trim()) metaTopic = parsed.detectedTopic.trim();
    if (validLevels.includes(parsed.detectedLevel as CefrLevel)) {
      metaLevel = parsed.detectedLevel as CefrLevel;
    }

    if (!Array.isArray(parsed.questions)) return;
    for (let i = 0; i < parsed.questions.length; i++) {
      const q = parsed.questions[i];
      const promptText = String(q.prompt || '').trim();
      const answerText = String(q.correctAnswer || '').trim();
      if (!promptText || !answerText) continue;

      const dedupKey = promptText.toLowerCase().replace(/\s+/g, ' ');
      if (seenPrompts.has(dedupKey)) continue;
      seenPrompts.add(dedupKey);

      const type: QuestionType = validTypes.includes(q.type as QuestionType)
        ? (q.type as QuestionType)
        : 'multiple_choice';

      allQuestions.push({
        id: crypto.randomUUID
          ? crypto.randomUUID()
          : `doc-q-${Date.now()}-${chunkIdx}-${i}`,
        type,
        prompt: promptText,
        options: Array.isArray(q.options) ? q.options.map((o) => String(o)) : [],
        hint: q.hint ? String(q.hint).trim() : undefined,
        correctAnswer: answerText,
        acceptableAnswers: Array.isArray(q.acceptableAnswers)
          ? q.acceptableAnswers.map((a) => String(a).trim()).filter(Boolean)
          : [],
        explanation: String(q.explanation || 'Chưa có giải thích.').trim(),
      });
    }
  };

  if (params.inlineFile) {
    params.onProgress?.({ chunkIndex: 1, totalChunks: 1, extractedCount: 0 });
    const parsed = await extractSinglePart([
      { text: buildPrompt(params.maxQuestions, '') },
      {
        inlineData: {
          mimeType: params.inlineFile.mimeType,
          data: params.inlineFile.base64,
        },
      },
    ]);
    appendParsedQuestions(parsed, 0);
    params.onProgress?.({
      chunkIndex: 1,
      totalChunks: 1,
      extractedCount: allQuestions.length,
    });
  } else if (params.extractedText) {
    const chunks = splitDocumentIntoChunks(params.extractedText, 4800);
    const totalChunks = chunks.length;

    for (let c = 0; c < totalChunks; c++) {
      if (params.maxQuestions > 0 && allQuestions.length >= params.maxQuestions) {
        break;
      }
      params.onProgress?.({
        chunkIndex: c + 1,
        totalChunks,
        extractedCount: allQuestions.length,
      });

      const remaining =
        params.maxQuestions > 0 ? Math.max(1, params.maxQuestions - allQuestions.length) : 0;
      const chunkNote = totalChunks > 1 ? `, phần ${c + 1}/${totalChunks}` : '';
      const parsed = await extractSinglePart([
        { text: buildPrompt(remaining, chunkNote) },
        { text: `--- NỘI DUNG PHẦN ${c + 1}/${totalChunks} ---\n${chunks[c]}` },
      ]);

      appendParsedQuestions(parsed, c);
      params.onProgress?.({
        chunkIndex: c + 1,
        totalChunks,
        extractedCount: allQuestions.length,
      });
    }
  } else {
    throw new Error('Chưa có nội dung file để trích xuất.');
  }

  const finalQuestions =
    params.maxQuestions > 0 ? allQuestions.slice(0, params.maxQuestions) : allQuestions;

  if (finalQuestions.length === 0) {
    throw new Error(
      'AI không tìm thấy câu hỏi bài tập nào trong file này. Hãy kiểm tra lại nội dung file hoặc ghi rõ yêu cầu.'
    );
  }

  const cleanFileTitle = params.fileName.replace(/\.[^.]+$/, '');

  return {
    title: params.preferredTitle?.trim() || metaTitle || `Bài tập từ ${cleanFileTitle}`,
    description:
      metaDesc ||
      `Trích xuất ${finalQuestions.length} câu hỏi từ file "${params.fileName}" bằng Gemini AI.`,
    detectedTopic: metaTopic || cleanFileTitle,
    detectedLevel: metaLevel,
    questions: finalQuestions,
  };
}

export async function explainAnswerWithGemini(params: {
  apiKey: string;
  model: string;
  question: Question;
  userAnswer: string;
  isCorrect: boolean;
}): Promise<string> {
  if (!params.apiKey.trim()) {
    throw new Error('Vui lòng nhập Gemini API Key trong Cài đặt để dùng tính năng AI giải thích.');
  }

  const prompt = `Bạn là gia sư tiếng Anh tận tâm. Hãy giải thích câu bài tập sau cho học viên người Việt một cách dễ hiểu, ngắn gọn, có cấu trúc rõ ràng (dùng gạch đầu dòng):

- Dạng bài: ${params.question.type}
- Đề bài: ${params.question.prompt}
${params.question.options?.length ? `- Các lựa chọn/từ cho sẵn: ${params.question.options.join(' | ')}` : ''}
- Đáp án học viên đã chọn/nhập: "${params.userAnswer || '(Chưa trả lời)'}"
- Kết quả: ${params.isCorrect ? 'ĐÚNG' : 'SAI'}
- Đáp án chuẩn: "${params.question.correctAnswer}"

Hãy trình bày theo 4 mục ngắn gọn:
1. **Dịch nghĩa câu hoàn chỉnh**
2. **Phân tích ngữ pháp & dấu hiệu nhận biết** (tại sao đáp án chuẩn là đúng)
3. **${params.isCorrect ? 'Mẹo mở rộng để nhớ lâu' : 'Vì sao đáp án của bạn chưa chính xác'}**
4. **1 ví dụ tương tự** (kèm dịch tiếng Việt)`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.4,
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('Không nhận được phản hồi giải thích từ Gemini.');
  }
  return text.trim();
}

export async function testGeminiConnection(apiKey: string, model: string): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error('Vui lòng nhập API Key trước khi kiểm tra.');
  }

  const response = await fetch(getEndpoint(model, apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: 'Reply with exactly: OK - EngMaster connected!' }],
        },
      ],
      generationConfig: {
        maxOutputTokens: 32,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(parseApiError(response.status, errText));
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return text?.trim() || 'Kết nối thành công!';
}

export async function generateVocabWithGemini(params: {
  apiKey: string;
  model: string;
  topicId: string;
  topicName: string;
  count: number;
  level: CefrLevel | 'mixed';
  existingWords: string[];
}): Promise<VocabWord[]> {
  if (!params.apiKey.trim()) {
    throw new Error('Vui lòng nhập Gemini API Key trong Cài đặt để nạp thêm từ vựng bằng AI.');
  }

  const avoidList = params.existingWords.slice(0, 180).join(', ');
  const levelRule =
    params.level === 'mixed'
      ? 'phân bổ đều từ A1 đến B2 (ưu tiên nhóm từ cốt lõi trong danh sách Oxford 3000)'
      : `trình độ CEFR ${params.level} thuộc nhóm 3000 từ thông dụng nhất`;

  const prompt = `Bạn là chuyên gia biên soạn từ điển tiếng Anh cho người Việt.
Hãy tạo đúng ${params.count} từ vựng tiếng Anh THÔNG DỤNG NHẤT (chuẩn Oxford 3000) thuộc chủ đề: "${params.topicName}".
- Mức độ: ${levelRule}.
- TUYỆT ĐỐI KHÔNG lặp lại bất kỳ từ nào trong danh sách đã có sau: [${avoidList}]

QUY TẮC BẮT BUỘC:
1. Trả về DUY NHẤT 1 đối tượng JSON hợp lệ theo schema sau (không kèm văn bản ngoài JSON):
{
  "words": [
    {
      "word": "từ tiếng Anh viết thường",
      "ipa": "/phiên âm IPA chuẩn/",
      "pos": "n | v | adj | adv | phr",
      "level": "A1 | A2 | B1 | B2",
      "meaning": "nghĩa tiếng Việt ngắn gọn, chuẩn xác",
      "exampleEn": "1 câu ví dụ tiếng Anh tự nhiên dùng đúng từ đó",
      "exampleVi": "dịch tiếng Việt tự nhiên của câu ví dụ"
    }
  ]
}`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.65,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini không trả về danh sách từ vựng. Vui lòng thử lại.');

  let parsed: { words?: Array<Partial<VocabWord>> };
  try {
    parsed = JSON.parse(extractJsonObject(rawText));
  } catch {
    throw new Error('Không thể đọc dữ liệu JSON từ Gemini. Vui lòng thử lại.');
  }

  if (!Array.isArray(parsed.words) || parsed.words.length === 0) {
    throw new Error('Không có từ vựng mới nào được tạo.');
  }

  const existingSet = new Set(params.existingWords.map((w) => w.toLowerCase().trim()));
  const validLevels: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

  const results: VocabWord[] = [];
  for (let i = 0; i < parsed.words.length; i++) {
    const w = parsed.words[i];
    const cleanWord = String(w.word || '').trim();
    if (!cleanWord || existingSet.has(cleanWord.toLowerCase())) continue;
    existingSet.add(cleanWord.toLowerCase());
    const lv = validLevels.includes(w.level as CefrLevel) ? (w.level as CefrLevel) : 'B1';
    results.push({
      id: `vocab-ai-${params.topicId}-${Date.now()}-${i}`,
      topicId: params.topicId,
      word: cleanWord,
      ipa: String(w.ipa || '').trim() || `/${cleanWord}/`,
      pos: String(w.pos || 'n').trim(),
      level: lv,
      meaning: String(w.meaning || '').trim(),
      exampleEn: String(w.exampleEn || '').trim(),
      exampleVi: String(w.exampleVi || '').trim(),
      source: 'ai',
    });
  }

  if (results.length === 0) {
    throw new Error('Các từ tạo ra bị trùng với kho hiện tại. Hãy bấm thử lại nhé.');
  }
  return results;
}

export interface GeneratedClozeItem {
  wordId: string;
  sentenceWithBlank: string;
  fullSentence: string;
  vietnameseHint: string;
  expectedAnswer: string;
}

export async function generateVocabClozeWithGemini(params: {
  apiKey: string;
  model: string;
  words: VocabWord[];
  avoidHistoryByWordId: Record<string, string[]>;
  onProgress?: (completed: number, total: number) => void;
}): Promise<Record<string, GeneratedClozeItem>> {
  if (!params.apiKey.trim()) {
    throw new Error('Chưa cấu hình Gemini API Key.');
  }

  const results: Record<string, GeneratedClozeItem> = {};
  const BATCH_SIZE = 20;
  const total = params.words.length;
  const sessionSalt = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  for (let start = 0; start < total; start += BATCH_SIZE) {
    const batch = params.words.slice(start, start + BATCH_SIZE);
    const itemsList = batch
      .map((w, idx) => {
        const used = (params.avoidHistoryByWordId[w.id] || []).slice(-4);
        const avoidNote = used.length
          ? ` | TRÁNH LẶP LẠI các câu sau: ${used.map((s) => `"${s}"`).join('; ')}`
          : '';
        const origEx = w.exampleEn ? ` | Không chép nguyên câu mẫu: "${w.exampleEn}"` : '';
        return `${idx + 1}. id="${w.id}" | word="${w.word}" (${w.pos}) | meaning="${w.meaning}"${origEx}${avoidNote}`;
      })
      .join('\n');

    const prompt = `Bạn là giáo viên tiếng Anh sáng tạo. Mã phiên: ${sessionSalt}.
Hãy viết cho MỖI từ vựng dưới đây ĐÚNG 1 câu tiếng Anh MỚI HOÀN TOÀN, tự nhiên, giàu ngữ cảnh đời thực (mỗi câu thuộc tình huống đa dạng: công việc, gia đình, du lịch, học tập, công nghệ, sức khỏe...), sao cho người học đọc câu là suy ra được từ cần điền.

DANH SÁCH TỪ (${batch.length} từ):
${itemsList}

QUY TẮC BẮT BUỘC:
1. Mỗi câu dùng ĐÚNG 1 chỗ trống "_____" thay cho từ đích.
2. Ưu tiên đặt câu sao cho từ điền vào ô trống dùng đúng dạng gốc (word) hoặc dạng chia tự nhiên nhất; ghi rõ đáp án chính xác trong "expectedAnswer".
3. TUYỆT ĐỐI KHÔNG lặp lại câu mẫu gốc hoặc các câu trong danh sách TRÁNH LẶP LẠI.
4. Viết "vietnameseHint" là bản dịch tiếng Việt tự nhiên của cả câu (giúp người học hiểu nghĩa ngữ cảnh để điền đúng từ).
5. Trả về DUY NHẤT 1 JSON hợp lệ theo cấu trúc:
{
  "items": [
    {
      "wordId": "id chính xác của từ",
      "sentenceWithBlank": "Câu tiếng Anh chứa đúng 1 chỗ trống _____.",
      "fullSentence": "Câu tiếng Anh đầy đủ đã điền từ.",
      "vietnameseHint": "Dịch tiếng Việt tự nhiên của cả câu.",
      "expectedAnswer": "từ tiếng Anh chính xác điền vào ô trống"
    }
  ]
}`;

    const data = (await callGeminiGenerate(params.apiKey, params.model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawText) {
      try {
        const parsed = JSON.parse(extractJsonObject(rawText)) as {
          items?: Array<Partial<GeneratedClozeItem>>;
        };
        if (Array.isArray(parsed.items)) {
          for (const item of parsed.items) {
            const wordId = String(item.wordId || '').trim();
            const sentenceWithBlank = String(item.sentenceWithBlank || '').trim();
            const fullSentence = String(item.fullSentence || '').trim();
            const expectedAnswer = String(item.expectedAnswer || '').trim();
            const vietnameseHint = String(item.vietnameseHint || '').trim();
            if (
              wordId &&
              sentenceWithBlank.includes('_____') &&
              fullSentence &&
              expectedAnswer
            ) {
              results[wordId] = {
                wordId,
                sentenceWithBlank,
                fullSentence,
                vietnameseHint,
                expectedAnswer,
              };
            }
          }
        }
      } catch {
        // Bỏ qua batch lỗi JSON — caller sẽ tự fallback offline cho các từ còn thiếu
      }
    }

    params.onProgress?.(Math.min(start + batch.length, total), total);
  }

  return results;
}

export async function evaluateIeltsWritingWithGemini(params: {
  apiKey: string;
  model: string;
  taskType: string;
  prompt: string;
  essay: string;
}): Promise<string> {
  const aiPrompt = `Bạn là giám khảo IELTS Writing giàu kinh nghiệm. Hãy chấm bài viết dưới đây theo đúng 4 tiêu chí IELTS chính thức và phản hồi bằng TIẾNG VIỆT rõ ràng, dễ học:

Đề bài (${params.taskType}):
${params.prompt}

Bài viết của học viên:
${params.essay}

Hãy trình bày ngắn gọn, có cấu trúc:
1. **Ước lượng Band điểm**: Tổng Band (VD: 6.5) kèm điểm 4 tiêu chí (Task Response, Coherence & Cohesion, Lexical Resource, Grammatical Range & Accuracy).
2. **Điểm mạnh** (2–3 gạch đầu dòng).
3. **Lỗi cần sửa & cách nâng cấp Band 7.5–8.0** (trích trực tiếp câu yếu trong bài và viết lại câu nâng cấp kèm giải thích).
4. **Từ vựng / cấu trúc ăn điểm gợi ý** (4–5 cụm từ sát đề).`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: aiPrompt }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 2048,
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini không trả về nhận xét bài viết.');
  return text.trim();
}

/**
 * Local zero-cost speaking evaluator (used offline or without API key,
 * and as a complement separating delivery metrics from AI linguistic grading).
 */
export function buildOfflineSpeakingFeedback(params: {
  transcript: string;
  metrics: SpeechDeliveryMetrics;
  modelAnswer?: string;
}): SpeakingFeedbackResult {
  const words = params.transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const wpm = params.metrics.wordsPerMinute || 0;

  const fluency =
    wordCount >= 35 && wpm >= 95 && wpm <= 165
      ? 84
      : wordCount >= 20 && wpm >= 70
        ? 72
        : wordCount >= 10
          ? 60
          : 45;

  const pronEst =
    params.metrics.avgConfidence !== null
      ? Math.round(Math.max(45, Math.min(95, params.metrics.avgConfidence * 100)))
      : wordCount >= 15
        ? 72
        : 60;

  const uniqueRatio = wordCount > 0 ? new Set(words.map((w) => w.toLowerCase())).size / wordCount : 0;
  const vocabulary = Math.round(Math.min(88, Math.max(50, uniqueRatio * 95 + (wordCount >= 25 ? 10 : 0))));
  const grammar = wordCount >= 18 ? 72 : 62;
  const sentenceStructure = wordCount >= 25 ? 75 : wordCount >= 12 ? 64 : 52;
  const relevance = wordCount >= 10 ? 78 : 55;
  const overallScore = Math.round(
    (pronEst + fluency + grammar + vocabulary + sentenceStructure + relevance) / 6
  );

  return {
    source: 'offline_heuristic',
    overallScore,
    deliveryClarityNote:
      'Đánh giá chế độ ngoại tuyến dựa trên tốc độ nói (WPM), độ dài câu trả lời và độ nhận diện giọng nói của trình duyệt. Hãy nhập Gemini API Key để nhận phân tích ngữ pháp và cách diễn đạt tự nhiên chuyên sâu.',
    scores: {
      pronunciationEstimate: pronEst,
      fluency,
      grammar,
      vocabulary,
      sentenceStructure,
      relevance,
    },
    strengthsVi: [
      wordCount >= 20
        ? `Bạn đã nói được câu trả lời đầy đủ (${wordCount} từ, tốc độ ~${wpm} từ/phút).`
        : `Bạn đã chủ động phản hồi bằng tiếng Anh (${wordCount} từ).`,
      'Tiếp tục luyện nói thành câu hoàn chỉnh thay vì trả lời từng từ đơn lẻ.',
    ],
    improvementsVi: [
      wordCount < 25
        ? 'Hãy mở rộng ý thêm 1–2 câu giải thích lý do hoặc ví dụ cụ thể.'
        : 'Chú ý ngắt nghỉ tự nhiên giữa các mệnh đề và nhấn trọng âm từ khóa.',
      wpm < 85
        ? 'Tốc độ nói hơi chậm — thử nghe lại câu mẫu và đọc nối âm nhẹ nhàng hơn.'
        : 'Giữ nhịp độ ổn định và tránh ngập ngừng kéo dài.',
    ],
    grammarMistakes: [],
    naturalExpressions: [],
    suggestedAnswer:
      params.modelAnswer ||
      'Try expanding your answer with a clear reason (because...) and a short real-life example.',
  };
}

export async function evaluateSpeakingWithGemini(params: {
  apiKey: string;
  model: string;
  level: string;
  topic: string;
  questions: string[];
  transcript: string;
  metrics: SpeechDeliveryMetrics;
}): Promise<SpeakingFeedbackResult> {
  const prompt = `Bạn là huấn luyện viên giao tiếp tiếng Anh Mỹ (American English).
Hãy đánh giá câu trả lời nói dưới đây của học viên trình độ ${params.level}.

CHỦ ĐỀ: ${params.topic}
CÁC CÂU HỎI GỢI Ý:
${params.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}

BẢN GHI LỜI NÓI (Speech-to-Text):
"${params.transcript}"

CHỈ SỐ ĐO TỪ MICROPHONE (tách biệt với đánh giá ngôn ngữ):
- Thời lượng nói: ${params.metrics.durationSeconds} giây
- Số từ: ${params.metrics.wordCount} từ (~${params.metrics.wordsPerMinute} từ/phút)
- Độ tin cậy nhận diện STT: ${params.metrics.avgConfidence !== null ? `${Math.round(params.metrics.avgConfidence * 100)}%` : 'không có'}

LƯU Ý QUAN TRỌNG:
- Speech-to-Text KHÔNG thể chấm chính xác hoàn toàn âm vị phát âm, nên hãy ước lượng "pronunciationEstimate" thận trọng dựa trên độ rõ STT + cấu trúc từ khó, và nêu rõ lời khuyên phát âm tiếng Anh Mỹ thực tế trong "deliveryClarityNote".
- Tất cả nhận xét viết bằng TIẾNG VIỆT đơn giản, dễ hiểu, khích lệ.
- Câu gợi ý "suggestedAnswer" phải là tiếng Anh Mỹ giao tiếp ĐỜI THƯỜNG, tự nhiên, phù hợp trình độ ${params.level} (KHÔNG dùng tiếng Anh học thuật hàn lâm).

Trả về DUY NHẤT 1 JSON hợp lệ:
{
  "overallScore": 78,
  "deliveryClarityNote": "Nhận xét ngắn tiếng Việt về tốc độ nói, độ rõ và lưu ý phát âm tiếng Anh Mỹ.",
  "scores": {
    "pronunciationEstimate": 75,
    "fluency": 78,
    "grammar": 74,
    "vocabulary": 76,
    "sentenceStructure": 75,
    "relevance": 85
  },
  "strengthsVi": ["Điểm làm tốt 1", "Điểm làm tốt 2"],
  "improvementsVi": ["Điểm cần cải thiện 1", "Điểm cần cải thiện 2"],
  "grammarMistakes": [
    {
      "original": "cụm sai trong bài nói",
      "corrected": "cụm đã sửa đúng",
      "explanationVi": "giải thích ngắn gọn bằng tiếng Việt"
    }
  ],
  "naturalExpressions": [
    {
      "expression": "cụm từ giao tiếp tiếng Anh Mỹ tự nhiên",
      "meaningVi": "nghĩa tiếng Việt dễ hiểu"
    }
  ],
  "suggestedAnswer": "Đoạn trả lời tiếng Anh Mỹ tự nhiên nâng cấp từ ý của học viên."
}`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini không trả về phản hồi luyện nói.');

  const parsed = JSON.parse(extractJsonObject(rawText)) as Partial<SpeakingFeedbackResult>;
  const scores = parsed.scores || {
    pronunciationEstimate: 72,
    fluency: 72,
    grammar: 72,
    vocabulary: 72,
    sentenceStructure: 72,
    relevance: 75,
  };

  return {
    source: 'gemini',
    overallScore: Number(parsed.overallScore) || 74,
    deliveryClarityNote:
      parsed.deliveryClarityNote ||
      'Nhận diện giọng nói chỉ mang tính ước lượng phát âm; hãy chú ý nối âm và trọng âm tiếng Anh Mỹ.',
    scores: {
      pronunciationEstimate: Number(scores.pronunciationEstimate) || 72,
      fluency: Number(scores.fluency) || 72,
      grammar: Number(scores.grammar) || 72,
      vocabulary: Number(scores.vocabulary) || 72,
      sentenceStructure: Number(scores.sentenceStructure) || 72,
      relevance: Number(scores.relevance) || 75,
    },
    strengthsVi: Array.isArray(parsed.strengthsVi) ? parsed.strengthsVi : [],
    improvementsVi: Array.isArray(parsed.improvementsVi) ? parsed.improvementsVi : [],
    grammarMistakes: Array.isArray(parsed.grammarMistakes) ? parsed.grammarMistakes : [],
    naturalExpressions: Array.isArray(parsed.naturalExpressions) ? parsed.naturalExpressions : [],
    suggestedAnswer: parsed.suggestedAnswer || '',
  };
}

export async function continueAiConversationWithGemini(params: {
  apiKey: string;
  model: string;
  scenario: ConversationScenario;
  learnerLevel: string;
  history: ConversationMessage[];
}): Promise<string> {
  const transcriptLines = params.history
    .slice(-10)
    .map((m) => `${m.role === 'ai' ? params.scenario.partnerName : 'Learner'}: ${m.text}`)
    .join('\n');

  const prompt = `You are ${params.scenario.partnerName}, a friendly American English speaker (${params.scenario.partnerRole}).
Scenario: ${params.scenario.title} — ${params.scenario.descriptionVi}
Learner level: ${params.learnerLevel}

RULES:
1. Reply naturally in casual, everyday American English appropriate for ${params.learnerLevel} level.
2. Keep your reply concise (2–3 natural sentences max).
3. Ask ONLY ONE natural follow-up question at the end to keep the conversation flowing.
4. Do NOT interrupt or lecture about grammar mistakes during the conversation.
5. Output ONLY your spoken reply in English (no quotes, no speaker label, no markdown).

Conversation so far:
${transcriptLines}

${params.scenario.partnerName}:`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 256,
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Không nhận được phản hồi từ AI Conversation Partner.');
  return text.trim().replace(/^["']|["']$/g, '');
}

export async function translateLineToVietnameseWithGemini(params: {
  apiKey: string;
  model: string;
  englishText: string;
}): Promise<string> {
  const prompt = `Dịch câu tiếng Anh Mỹ giao tiếp sau sang tiếng Việt thật tự nhiên, ngắn gọn, kèm giải thích 1 cụm từ hay nếu có (tối đa 2–3 dòng):
"${params.englishText}"`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 256 },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Không thể dịch câu này.');
  return text.trim();
}

export async function reviewConversationWithGemini(params: {
  apiKey: string;
  model: string;
  scenario: ConversationScenario;
  learnerLevel: string;
  history: ConversationMessage[];
}): Promise<{
  summaryVi: string;
  grammarMistakes: Array<{ original: string; corrected: string; explanationVi: string }>;
  naturalUpgrades: Array<{ expression: string; meaningVi: string }>;
}> {
  const transcript = params.history
    .map((m) => `${m.role === 'ai' ? params.scenario.partnerName : 'Learner'}: ${m.text}`)
    .join('\n');

  const prompt = `Bạn là giáo viên giao tiếp tiếng Anh Mỹ. Hãy tổng kết và sửa lỗi nhẹ nhàng bằng TIẾNG VIỆT cho phần nói của học viên (Learner, trình độ ${params.learnerLevel}) trong tình huống "${params.scenario.title}":

HỘI THOẠI:
${transcript}

Trả về DUY NHẤT 1 JSON hợp lệ:
{
  "summaryVi": "Nhận xét tổng quan ngắn gọn về phản xạ, độ tự nhiên và điểm mạnh của học viên (3–4 câu tiếng Việt).",
  "grammarMistakes": [
    { "original": "câu/cụm học viên nói chưa chuẩn", "corrected": "cách nói chuẩn tự nhiên hơn", "explanationVi": "giải thích dễ hiểu" }
  ],
  "naturalUpgrades": [
    { "expression": "cụm giao tiếp Mỹ tự nhiên liên quan hội thoại", "meaningVi": "nghĩa tiếng Việt" }
  ]
}`;

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 1536,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Không nhận được tổng kết hội thoại từ Gemini.');

  const parsed = JSON.parse(extractJsonObject(rawText)) as {
    summaryVi?: string;
    grammarMistakes?: Array<{ original: string; corrected: string; explanationVi: string }>;
    naturalUpgrades?: Array<{ expression: string; meaningVi: string }>;
  };

  return {
    summaryVi: parsed.summaryVi || 'Bạn đã hoàn thành tốt đoạn hội thoại!',
    grammarMistakes: Array.isArray(parsed.grammarMistakes) ? parsed.grammarMistakes : [],
    naturalUpgrades: Array.isArray(parsed.naturalUpgrades) ? parsed.naturalUpgrades : [],
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Không thể đọc dữ liệu âm thanh vừa ghi.'));
    reader.readAsDataURL(blob);
  });
}

function detectOfflineLinkingAndSilent(sentence: string) {
  const words = sentence
    .replace(/[.,!?;:"()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const silentOrReducedSounds: Array<{ word: string; silentPart: string; explanationVi: string }> = [];
  const silentPatterns: Array<{ test: RegExp; part: string; note: string }> = [
    { test: /mb$/i, part: 'Chữ "b" câm (sau m)', note: 'Âm B đứng sau M ở cuối từ thường câm (VD: climb /klaɪm/, bomb /bɒm/).' },
    { test: /^(debt|doubt|subtle)/i, part: 'Chữ "b" câm (trước t)', note: 'Âm B đứng trước T bị câm (VD: debt /det/, doubt /daʊt/).' },
    { test: /^(muscle|scissors|science|scene)/i, part: 'Chữ "c" câm (sau s)', note: 'Chữ C đi sau S không phát âm riêng (VD: muscle /ˈmʌs.əl/).' },
    { test: /(dge$|handsome|wednesday|sandwich)/i, part: 'Chữ "d" câm', note: 'Âm D thường câm trong cụm -dge hoặc các từ như handsome, Wednesday.' },
    { test: /(gn$|gn[aeiou]|foreign|design|sign)/i, part: 'Chữ "g" câm (trước n)', note: 'Âm G đứng trước N bị câm (VD: sign /saɪn/, foreign /ˈfɒr.ən/).' },
    { test: /^(what|where|when|why|which|while|white|hour|honest|honor|heir)/i, part: 'Chữ "h" câm', note: 'Âm H câm sau W (what, why) hoặc đầu một số từ gốc (hour /ˈaʊər/, honest).' },
    { test: /^kn/i, part: 'Chữ "k" câm (trước n)', note: 'Đứng đầu từ trước N nên K hoàn toàn không đọc (VD: know /noʊ/, knife /naɪf/).' },
    { test: /^(would|could|should|talk|walk|calm|palm|half|salmon|chalk)/i, part: 'Chữ "l" câm', note: 'Âm L thường câm trước F, M, K, D (VD: talk /tɔːk/, should /ʃʊd/, half /hæf/).' },
    { test: /^(psychology|receipt|pneumonia|cupboard)/i, part: 'Chữ "p" câm', note: 'Âm P câm trước N, S, T trong các từ gốc Hy Lạp/Pháp (VD: receipt /rɪˈsiːt/).' },
    { test: /^(listen|often|castle|fasten|whistle|christmas)/i, part: 'Chữ "t" câm', note: 'Âm T câm trong các từ như listen /ˈlɪs.ən/, castle, often.' },
    { test: /^(wr|answer|sword|two|whole)/i, part: 'Chữ "w" câm', note: 'Âm W câm trước R (write /raɪt/, wrong) hoặc trong answer /ˈæn.sər/.' },
    { test: /^gu[aeiou]/i, part: 'Chữ "u" câm (sau g)', note: 'Âm U sau G trước nguyên âm thường câm (VD: guess /ɡes/, guitar /ɡɪˈtɑːr/).' },
    { test: /^(business)$/i, part: 'Chữ "i" câm', note: 'Từ business đọc 2 âm tiết /ˈbɪz.nɪs/, chữ I ở giữa câm.' },
    { test: /^(potato|polite|confuse|tonight|today|support)$/i, part: 'Nuốt nguyên âm /ə/ (Elision)', note: 'Nguyên âm yếu /ə/ sau /p, t, k/ thường được đọc rất nhẹ hoặc nuốt khi nói nhanh.' },
    { test: /^(interview|internet|international|center|twenty|wanted)$/i, part: 'Lược bỏ /t/ sau /n/ (tiếng Mỹ)', note: 'Trong tiếng Anh Mỹ nói nhanh, âm /t/ sau /n/ thường lược bỏ (VD: internet /ˈɪn.ər.net/).' },
    { test: /^(city|water|better|later|tomato|little|meeting|party)$/i, part: 'Flap T (/t/ → /d/ nhẹ)', note: 'Âm /t/ kẹp giữa hai nguyên âm không nhấn mạnh đọc lướt thành âm /d/ nhẹ (city → si-đi).' },
    { test: /^(to|for|of|and|the|at)$/i, part: 'Âm đọc lướt (Weak form)', note: 'Từ cấu trúc (structure word) đọc nhẹ, không nhấn mạnh; riêng "of" trước phụ âm thường nuốt /v/ thành /ə/.' },
  ];

  const seenSilent = new Set<string>();
  for (const w of words) {
    const lw = w.toLowerCase();
    if (seenSilent.has(lw)) continue;
    for (const pat of silentPatterns) {
      if (pat.test.test(lw)) {
        seenSilent.add(lw);
        silentOrReducedSounds.push({
          word: w,
          silentPart: pat.part,
          explanationVi: pat.note,
        });
        break;
      }
    }
  }

  const linkingSounds: Array<{ phrase: string; linkedSound: string; explanationVi: string }> = [];
  for (let i = 0; i < words.length - 1; i++) {
    const a = words[i];
    const b = words[i + 1];
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    const lastChar = la[la.length - 1] || '';
    const firstChar = lb[0] || '';

    // Quy tắc 4: Nối đặc biệt với /j/ (you / your / yet / year)
    if (/^(you|your|yours|yourself|yet|year|years)$/.test(lb)) {
      if (lastChar === 't' || la.endsWith("n't")) {
        linkingSounds.push({
          phrase: `${a} ${b}`,
          linkedSound: `t + y → /tʃ/ (ch)`,
          explanationVi: `Quy tắc 4: Âm /t/ nối với /j/ trong "${b}" biến thành âm /tʃ/ (VD: don't you → /doʊntʃuː/, not yet → /nɑːtʃet/).`,
        });
        continue;
      }
      if (lastChar === 'd') {
        linkingSounds.push({
          phrase: `${a} ${b}`,
          linkedSound: `d + y → /dʒ/ (tr/gi)`,
          explanationVi: `Quy tắc 4: Âm /d/ nối với /j/ trong "${b}" biến thành âm /dʒ/ (VD: could you → /kʊdʒuː/).`,
        });
        continue;
      }
      if (lastChar === 's' && !la.endsWith("'s")) {
        linkingSounds.push({
          phrase: `${a} ${b}`,
          linkedSound: `s + y → /ʃ/ (sh)`,
          explanationVi: `Quy tắc 4: Âm /s/ nối với /j/ trong "${b}" đọc thành /ʃ/ (VD: miss you → /mɪʃuː/).`,
        });
        continue;
      }
      if (la.endsWith("'s") || lastChar === 'z') {
        linkingSounds.push({
          phrase: `${a} ${b}`,
          linkedSound: `z + y → /ʒ/ (zh)`,
          explanationVi: `Quy tắc 4: Âm /z/ nối với /j/ trong "${b}" biến thành âm /ʒ/ (VD: who's your → /huːʒər/).`,
        });
        continue;
      }
    }

    // Nuốt /h/ trong he/him/his/her
    if (/^(he|him|his|her|hers)$/.test(lb) && /[bcdfgklmnprstvz]/.test(lastChar)) {
      linkingSounds.push({
        phrase: `${a} ${b}`,
        linkedSound: `${a}‿${lb.slice(1)} (lược /h/)`,
        explanationVi: `Quy tắc 1 & Nuốt /h/: Khi nói nhanh, âm /h/ ở "${b}" thường được lược bỏ, nối phụ âm cuối của "${a}" thẳng sang nguyên âm sau.`,
      });
      continue;
    }

    // Nuốt /v/ trong "of" trước phụ âm
    if (la === 'of' && /[bcdfghjklmnpqrstvwxz]/.test(firstChar)) {
      linkingSounds.push({
        phrase: `${a} ${b}`,
        linkedSound: `/ə/ ${b} (nuốt /v/)`,
        explanationVi: `Nuốt phụ âm /v/: Từ "of" đứng trước phụ âm thường đọc gọn thành /ə/ (VD: a lot of → /ə lɑːt ə/).`,
      });
      continue;
    }

    // Quy tắc 2: Nguyên âm + Nguyên âm
    const isVowelEnd = /[aeiouy]/.test(lastChar) && !la.endsWith('e');
    const isVowelStart = /[aeiou]/.test(firstChar);
    if ((isVowelEnd || /^(i|she|he|we|me|be|see|free|say|day|they|go|so|do|too|you|no|how|now)$/.test(la)) && isVowelStart) {
      const roundVowel = /^(go|so|do|too|you|no|to|who|how|now|know)$/.test(la) || /[ou]$/.test(la);
      linkingSounds.push({
        phrase: `${a} ${b}`,
        linkedSound: roundVowel ? `${a}‿w‿${b}` : `${a}‿y‿${b}`,
        explanationVi: roundVowel
          ? `Quy tắc 2 (Nối bằng /w/): "${a}" kết thúc bằng nguyên âm tròn môi nên chèn nhẹ âm /w/ nối sang "${b}".`
          : `Quy tắc 2 (Nối bằng /j/ - y): "${a}" kết thúc bằng nguyên âm dẹt môi nên chèn nhẹ âm /j/ nối sang "${b}".`,
      });
      continue;
    }

    // Quy tắc 1: Phụ âm + Nguyên âm
    const isConsonantEnd = /[bcdfghjklmnpqrstvwxz]/.test(lastChar);
    if (isConsonantEnd && isVowelStart) {
      linkingSounds.push({
        phrase: `${a} ${b}`,
        linkedSound: `${a}‿${b}`,
        explanationVi: `Quy tắc 1 (Phụ âm + Nguyên âm): Nối phụ âm cuối "${lastChar}" của "${a}" liền mạch sang nguyên âm đầu của "${b}".`,
      });
      continue;
    }

    // Quy tắc 3: Phụ âm + Phụ âm giống nhau hoặc đồng hóa t/d
    if (
      (lastChar === firstChar && /[bcdfgklmnprstvz]/.test(lastChar)) ||
      ((lastChar === 't' || lastChar === 'd') && (firstChar === 't' || firstChar === 'd'))
    ) {
      linkingSounds.push({
        phrase: `${a} ${b}`,
        linkedSound: `${a}‿${b} (gộp/đồng hóa phụ âm)`,
        explanationVi: `Quy tắc 3 (Phụ âm + Phụ âm): Hai phụ âm giống/gần giống nhau đứng sát nhau — giữ hơi nhẹ rồi bật thành 1 âm nối liền, không tách đôi.`,
      });
    }
  }

  return {
    linkingSounds: linkingSounds.slice(0, 4),
    silentOrReducedSounds: silentOrReducedSounds.slice(0, 4),
  };
}

export function evaluateSentenceSpeakingOffline(params: {
  targetSentence: string;
  transcript: string;
}): SentenceCheckResult {
  const cleanWords = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);

  const targetWords = cleanWords(params.targetSentence);
  const spokenWords = cleanWords(params.transcript);
  const spokenSet = new Set(spokenWords);
  const { linkingSounds, silentOrReducedSounds } = detectOfflineLinkingAndSilent(
    params.targetSentence
  );

  if (spokenWords.length === 0) {
    return {
      passed: false,
      score: 0,
      source: 'offline',
      heardText: '',
      missingOrWrongWords: targetWords,
      pronunciationTipsVi: [
        'Trình duyệt chưa nhận diện được giọng nói (hoặc bạn chưa bật Gemini API Key để AI nghe trực tiếp file ghi âm). Hãy nói to, rõ hơn gần micro rồi thử lại.',
      ],
      verdictVi: 'Chưa đạt — chưa nhận được lời nói rõ ràng.',
      rhythmAndStressVi:
        'Nhấn mạnh vào các từ mang nghĩa chính (danh từ, động từ chính, tính từ) và đọc lướt nhẹ các từ nối như to, a, the, in.',
      linkingSounds,
      silentOrReducedSounds,
    };
  }

  const missing: string[] = [];
  let matched = 0;
  for (const w of targetWords) {
    if (spokenSet.has(w)) matched += 1;
    else if (!missing.includes(w)) missing.push(w);
  }

  const score = targetWords.length > 0 ? Math.round((matched / targetWords.length) * 100) : 0;
  const passed = score >= 75;

  return {
    passed,
    score,
    source: 'offline',
    heardText: params.transcript.trim(),
    missingOrWrongWords: missing,
    pronunciationTipsVi: passed
      ? [
          'Bạn đã đọc khớp hầu hết các từ khóa của câu! Nhập Gemini API Key trong Cài đặt để AI nghe trực tiếp giọng ghi âm và phân tích IPA từng từ, nối âm và ngữ pháp chi tiết hơn.',
        ]
      : [
          `Còn thiếu hoặc chưa rõ ${missing.length} từ: ${missing.slice(0, 6).join(', ')}. Hãy nghe lại câu mẫu chậm (0.72x) rồi đọc lại rõ âm cuối nhé.`,
        ],
    verdictVi: passed
      ? `Đạt (${score}/100) — Đọc rõ và khớp nội dung câu mẫu!`
      : `Chưa đạt (${score}/100) — Hãy đọc lại rõ hơn các từ còn thiếu.`,
    rhythmAndStressVi:
      'Nhấn mạnh vào các từ khóa mang nghĩa chính và đọc nối các từ đứng sát nhau để câu nghe tự nhiên như người Mỹ.',
    linkingSounds,
    silentOrReducedSounds,
  };
}

/**
 * Sends the actual recorded audio blob to Gemini so AI listens directly to the
 * learner's pronunciation and returns a clear Đạt (Pass) / Chưa đạt (Fail) result
 * along with deep phonetic coaching (IPA, linking, silent/reduced sounds, grammar notes).
 */
export async function evaluateSentenceSpeakingWithGemini(params: {
  apiKey: string;
  model: string;
  targetSentence: string;
  focusTip?: string;
  audioBlob: Blob | null;
  audioMimeType?: string | null;
  transcript?: string;
}): Promise<SentenceCheckResult> {
  const parts: Array<Record<string, unknown>> = [];

  if (params.audioBlob && params.audioBlob.size > 0) {
    const base64Audio = await blobToBase64(params.audioBlob);
    const mimeType = (params.audioMimeType || params.audioBlob.type || 'audio/webm').split(';')[0];
    parts.push({
      inlineData: {
        mimeType,
        data: base64Audio,
      },
    });
  }

  const prompt = `Bạn là giáo viên luyện phát âm và giao tiếp tiếng Anh Mỹ (American English) cực kỳ tận tâm cho học viên Việt Nam.
Hãy NGHE TRỰC TIẾP đoạn ghi âm đính kèm (nếu có), chấm xem học viên đọc câu mục tiêu dưới đây đã **ĐẠT** hay **CHƯA ĐẠT**, đồng thời soạn phần **KIẾN THỨC & HƯỚNG DẪN CÁCH ĐỌC CHI TIẾT** cho câu này để học viên nhớ lâu và ôn tập lại kiến thức.

CÂU MỤC TIÊU: "${params.targetSentence}"
${params.focusTip ? `TRỌNG TÂM PHÁT ÂM: ${params.focusTip}` : ''}
${params.transcript ? `Bản ghi phụ từ STT trình duyệt (chỉ tham khảo): "${params.transcript}"` : ''}

TIÊU CHÍ CHẤM:
- **Đạt (passed: true)** khi: điểm >= 75/100, đọc đúng gần như đầy đủ câu mục tiêu, phát âm đủ rõ để người bản xứ hiểu tự nhiên.
- **Chưa đạt (passed: false)** khi: điểm < 75/100, đọc thiếu từ quan trọng, phát âm sai gây hiểu nhầm, quá ngập ngừng hoặc không nghe rõ câu mục tiêu.

YÊU CẦU CHI TIẾT PHẦN KIẾN THỨC & CÁCH ĐỌC (viết bằng TIẾNG VIỆT dễ hiểu, thực tế, bám sát hệ thống quy tắc chuẩn, KHÔNG bịa đặt):
1. "fullSentenceIpa": Phiên âm IPA chuẩn tiếng Anh Mỹ cho cả câu (dùng dấu ‿ ở chỗ nối âm).
2. "rhythmAndStressVi": Phân tách rõ **Từ nội dung (Content words — NHẤN MẠNH: động từ chính, danh từ, tính từ, trạng từ, phủ định don't/can't, từ để hỏi)** vs **Từ cấu trúc (Structure words — đọc nhẹ/lướt: đại từ, giới từ, mạo từ a/an/the, trợ động từ, to be)** và ngữ điệu lên/xuống giọng ở cuối câu.
3. "wordGuides": Tách 4–7 từ/cụm quan trọng nhất trong câu (ưu tiên các từ học viên đọc chưa rõ hoặc hay đọc sai), mỗi mục gồm:
   - "word": từ/cụm tiếng Anh
   - "ipa": phiên âm Mỹ chuẩn (VD: /ˈrɪəli/)
   - "easyReadVi": cách đọc mô phỏng dễ hình dung cho người Việt (VD: "ría-lì", "gờ-lát(đ)")
   - "tipVi": mẹo đặt lưỡi, âm cuối, hoặc lỗi người Việt hay mắc
4. "linkingSounds": Áp dụng đúng 4 Quy tắc Nối âm tiếng Anh cho các chỗ THỰC SỰ CÓ trong câu:
   - Quy tắc 1 (Phụ âm + Nguyên âm, gồm cả lược /h/ trong he/him/his/her: tell him → /tɛl‿ɪm/)
   - Quy tắc 2 (Nguyên âm + Nguyên âm: dẹt môi /iː, ɪ, aɪ, eɪ, ɔɪ/ chèn /j/; tròn môi /uː, oʊ, aʊ/ chèn /w/)
   - Quy tắc 3 (Phụ âm + Phụ âm: gộp phụ âm trùng như "good day" hoặc đồng hóa như "sit down", "first time")
   - Quy tắc 4 (Nối với /j/: t+j→/tʃ/ "not yet", d+j→/dʒ/ "could you", s+j→/ʃ/ "miss you", z+j→/ʒ/ "who's your"; hoặc Flap T /t/→/d/ giữa 2 nguyên âm không nhấn / lược /t/ sau /n/ như "internet", "interview").
5. "silentOrReducedSounds": Phân tích chính xác **Âm câm** (B sau M/trước T, C sau S, D trong -dge/handsome, G trước N, H sau W/hour, K trước N, L trước F/M/K/D, P trước N/S/T, T trong listen/often, W trước R, Magic E cuối từ, U sau G, I trong business...) VÀ **Hiện tượng Nuốt âm (Elision)** thực sự có trong câu (nuốt /ə/ sau p/t/k như tonight/potato, nuốt /t, d/ giữa cụm phụ âm như friendship/next door/spend money, nuốt /v/ trong "of" trước phụ âm, nuốt /h/ trong him/her/he/his). Tuyệt đối không bịa chữ câm sai kiến thức!
6. "knowledgeNotes": 2–3 gạch đầu dòng **Kiến thức Ngữ pháp / Mẫu câu / Từ vựng** rút ra từ câu này (VD: cấu trúc "be glad to + V", thì đang dùng, phân biệt từ dễ nhầm, cách dùng giao tiếp tương tự) để học viên ôn tập lại kiến thức luôn.

Trả về DUY NHẤT 1 JSON hợp lệ:
{
  "passed": false,
  "score": 55,
  "heardText": "Nội dung tiếng Anh thực tế bạn nghe được từ file ghi âm",
  "missingOrWrongWords": ["từ đọc thiếu hoặc phát âm chưa rõ"],
  "pronunciationTipsVi": [
    "Góp ý trực tiếp 1 sửa lỗi vừa nghe thấy trong bản ghi âm",
    "Góp ý trực tiếp 2"
  ],
  "verdictVi": "Tóm tắt Đạt hoặc Chưa đạt kèm lời động viên ngắn.",
  "fullSentenceIpa": "/.../",
  "rhythmAndStressVi": "Nhấn mạnh: ... | Ngữ điệu: ...",
  "wordGuides": [
    { "word": "really", "ipa": "/ˈrɪə.li/", "easyReadVi": "ría-lì", "tipVi": "Uốn lưỡi nhẹ âm /r/, nhấn âm tiết đầu." }
  ],
  "linkingSounds": [
    { "phrase": "glad to", "linkedSound": "glæd‿tə", "explanationVi": "Chặn nhẹ âm /d/ ở cuối 'glad' rồi chuyển mượt sang 'to' đọc lướt /tə/." }
  ],
  "silentOrReducedSounds": [
    { "word": "there", "silentPart": "Chữ 'e' cuối câm", "explanationVi": "Chữ 'e' ở cuối không phát âm; đưa đầu lưỡi nhẹ ra giữa hai răng cho âm /ð/ và cong lưỡi âm /r/ cuối." }
  ],
  "knowledgeNotes": [
    { "item": "be glad to + V", "explanationVi": "Rất vui khi làm gì đó (VD: I'm glad to meet you / I'm glad to help)." }
  ]
}`;

  parts.push({ text: prompt });

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini không trả về kết quả chấm phát âm.');

  const parsed = JSON.parse(extractJsonObject(rawText)) as Partial<SentenceCheckResult>;
  const score = Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 0)));
  const passed = typeof parsed.passed === 'boolean' ? parsed.passed : score >= 75;

  return {
    passed,
    score,
    source: 'gemini_audio',
    heardText: String(parsed.heardText || params.transcript || '').trim(),
    missingOrWrongWords: Array.isArray(parsed.missingOrWrongWords)
      ? parsed.missingOrWrongWords.map(String).filter(Boolean)
      : [],
    pronunciationTipsVi: Array.isArray(parsed.pronunciationTipsVi)
      ? parsed.pronunciationTipsVi.map(String).filter(Boolean)
      : [],
    verdictVi:
      parsed.verdictVi ||
      (passed
        ? `Đạt (${score}/100) — Phát âm rõ ràng, dễ hiểu!`
        : `Chưa đạt (${score}/100) — Bạn hãy nghe lại mẫu và đọc rõ hơn nhé.`),
    fullSentenceIpa: parsed.fullSentenceIpa ? String(parsed.fullSentenceIpa).trim() : undefined,
    rhythmAndStressVi: parsed.rhythmAndStressVi
      ? String(parsed.rhythmAndStressVi).trim()
      : undefined,
    wordGuides: Array.isArray(parsed.wordGuides)
      ? parsed.wordGuides
          .filter((w) => w && w.word)
          .map((w) => ({
            word: String(w.word),
            ipa: String(w.ipa || ''),
            easyReadVi: String(w.easyReadVi || ''),
            tipVi: String(w.tipVi || ''),
          }))
      : [],
    linkingSounds: Array.isArray(parsed.linkingSounds)
      ? parsed.linkingSounds
          .filter((l) => l && l.phrase)
          .map((l) => ({
            phrase: String(l.phrase),
            linkedSound: String(l.linkedSound || ''),
            explanationVi: String(l.explanationVi || ''),
          }))
      : [],
    silentOrReducedSounds: Array.isArray(parsed.silentOrReducedSounds)
      ? parsed.silentOrReducedSounds
          .filter((s) => s && s.word)
          .map((s) => ({
            word: String(s.word),
            silentPart: String(s.silentPart || ''),
            explanationVi: String(s.explanationVi || ''),
          }))
      : [],
    knowledgeNotes: Array.isArray(parsed.knowledgeNotes)
      ? parsed.knowledgeNotes
          .filter((k) => k && k.item)
          .map((k) => ({
            item: String(k.item),
            explanationVi: String(k.explanationVi || ''),
          }))
      : [],
  };
}

export interface DailyChatAiReply {
  heardUserText: string;
  detectedName: string | null;
  replyEn: string;
  replyVi: string;
  suggestedReplies: Array<{ en: string; vi: string }>;
  gentleTipVi?: string;
}

/**
 * Powers the casual Daily AI Buddy Chat ("Trò chuyện AI mỗi ngày").
 * Supports direct audio input (if learner spoke via mic) as well as text,
 * remembers the learner's name, asks 1 natural follow-up question at a time,
 * and bundles Vietnamese translation + reply hints in a single cost-efficient call.
 */
export async function replyDailyChatWithGemini(params: {
  apiKey: string;
  model: string;
  userName: string;
  learnerLevel: string;
  history: Array<{ role: 'ai' | 'user'; text: string }>;
  latestUserText: string;
  audioBlob?: Blob | null;
  audioMimeType?: string | null;
  userTurnNumber: number;
  dailyGoalTurns: number;
}): Promise<DailyChatAiReply> {
  const parts: Array<Record<string, unknown>> = [];

  if (params.audioBlob && params.audioBlob.size > 0) {
    const base64Audio = await blobToBase64(params.audioBlob);
    const mimeType = (params.audioMimeType || params.audioBlob.type || 'audio/webm').split(';')[0];
    parts.push({
      inlineData: {
        mimeType,
        data: base64Audio,
      },
    });
  }

  const recentHistory = params.history
    .slice(-8)
    .map((m) => `${m.role === 'ai' ? 'Sam' : params.userName || 'Learner'}: ${m.text}`)
    .join('\n');

  const prompt = `You are Sam, a warm, friendly American English daily conversation buddy.
You are having a short, relaxed everyday check-in chat with a Vietnamese learner (Level: ${params.learnerLevel}).
Known learner name: ${params.userName ? `"${params.userName}"` : 'UNKNOWN (if they tell you their name, extract it into detectedName!)'}.
Current learner turn: ${params.userTurnNumber} / ${params.dailyGoalTurns}.

RECENT CHAT:
${recentHistory}

LATEST MESSAGE FROM LEARNER:
${params.latestUserText ? `Text/STT: "${params.latestUserText}"` : '(Listen directly to the attached audio recording to understand what the learner said.)'}

RULES:
1. Respond warmly and naturally in everyday American English (2–3 short sentences max, suitable for ${params.learnerLevel}).
2. Ask ONLY ONE easy, natural follow-up question about their day, mood, food, work/study, hobbies, or plans so they keep talking naturally.
3. If this is turn ${params.dailyGoalTurns}, warmly congratulate them for finishing today's daily chat goal while leaving an open door if they want to keep chatting.
4. Do NOT lecture or interrupt with harsh grammar corrections in replyEn. If they made a noticeable mistake, optionally put 1 super short, friendly tip in "gentleTipVi" (otherwise null).
5. Always provide a natural Vietnamese translation of your reply in "replyVi", and 2–3 natural casual English starter ideas in "suggestedReplies" so the learner never feels stuck.

Return ONLY valid JSON:
{
  "heardUserText": "Exact clean English text of what the learner said",
  "detectedName": null,
  "replyEn": "Your warm, natural American English response + 1 follow-up question",
  "replyVi": "Bản dịch tiếng Việt tự nhiên của replyEn",
  "suggestedReplies": [
    { "en": "Short natural way to reply 1", "vi": "Nghĩa tiếng Việt 1" },
    { "en": "Short natural way to reply 2", "vi": "Nghĩa tiếng Việt 2" }
  ],
  "gentleTipVi": null
}`;

  parts.push({ text: prompt });

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini không trả về phản hồi trò chuyện.');

  const parsed = JSON.parse(extractJsonObject(rawText)) as Partial<DailyChatAiReply>;
  return {
    heardUserText: String(parsed.heardUserText || params.latestUserText || '').trim(),
    detectedName: parsed.detectedName ? String(parsed.detectedName).trim() : null,
    replyEn:
      String(parsed.replyEn || '').trim() ||
      "That's awesome to hear! What else are you planning to do today?",
    replyVi:
      String(parsed.replyVi || '').trim() ||
      'Nghe tuyệt quá! Hôm nay bạn còn dự định làm gì nữa không?',
    suggestedReplies: Array.isArray(parsed.suggestedReplies)
      ? parsed.suggestedReplies
          .filter((s) => s && s.en)
          .slice(0, 3)
          .map((s) => ({ en: String(s.en), vi: String(s.vi || '') }))
      : [],
    gentleTipVi: parsed.gentleTipVi ? String(parsed.gentleTipVi).trim() : undefined,
  };
}
