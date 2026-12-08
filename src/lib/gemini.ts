import { CefrLevel, Question, QuestionType } from '../types';
import { VocabWord } from '../data/vocabTopics';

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
  maxQuestions: number; // 0 = lấy tối đa hợp lý (tối đa 30 câu/lượt)
  preferredTitle?: string;
  customInstructions?: string;
}

export async function extractExercisesFromDocumentWithGemini(
  params: ExtractFromDocumentParams
): Promise<GeneratedExerciseResult & { detectedTopic: string; detectedLevel: CefrLevel }> {
  if (!params.apiKey.trim()) {
    throw new Error('Chưa nhập Gemini API Key. Vui lòng vào Cài đặt để thêm key.');
  }

  const limitText =
    params.maxQuestions > 0
      ? `Trích xuất tối đa ${params.maxQuestions} câu hỏi bài tập tiêu biểu nhất từ tài liệu.`
      : 'Trích xuất đầy đủ các câu hỏi bài tập có trong tài liệu (tối đa 30 câu cho mỗi bộ để đảm bảo chất lượng JSON ổn định).';

  const typeRules = (Object.keys(TYPE_DESCRIPTIONS) as QuestionType[])
    .map((t) => `- ${TYPE_DESCRIPTIONS[t]}`)
    .join('\n');

  const instructionText = `Bạn là giáo viên tiếng Anh chuyên nghiệp người Việt Nam.
Nhiệm vụ của bạn: Đọc tài liệu bài tập tiếng Anh được cung cấp (tên file: "${params.fileName}") và CHUYỂN ĐỔI các bài tập trong tài liệu thành bộ câu hỏi tương tác chuẩn JSON.

YÊU CẦU QUAN TRỌNG:
1. Chỉ trích xuất CÁC CÂU HỎI BÀI TẬP thực sự có trong tài liệu (bỏ qua phần lý thuyết/giảng bài thuần túy nếu có). Giữ nguyên nội dung câu hỏi tiếng Anh gốc trong tài liệu càng sát càng tốt.
2. ${limitText}
3. Tự động chọn dạng câu hỏi phù hợp nhất cho từng câu trong 4 dạng sau:
${typeRules}
4. Nếu tài liệu gốc CHƯA có đáp án hoặc lời giải, BẠN TỰ GIẢI chính xác tuyệt đối và điền đầy đủ "correctAnswer", "acceptableAnswers" (nếu có dạng viết tắt/đầy đủ) và "explanation" giải thích chi tiết bằng tiếng Việt.
5. Nếu câu trong tài liệu là dạng khoanh tròn 2-4 phương án (VD: "(am / is / are)" hoặc "will / is going to"), hãy chuyển thành dạng "multiple_choice" với "options" chứa các phương án đó.
6. Nếu câu là dạng chia động từ trong ngoặc (VD: "She (go) _____ to school"), hãy chuyển thành dạng "fill_blank" (chỉ điền phần cần chia vào "correctAnswer", VD: "goes").
7. Nếu câu là dạng sắp xếp từ hoặc viết lại câu từ từ gợi ý, hãy chọn "sentence_reorder" (nếu cho các từ xáo trộn) hoặc "fill_blank" (nếu viết câu hoàn chỉnh).
${params.customInstructions?.trim() ? `8. Yêu cầu bổ sung từ người dùng: ${params.customInstructions.trim()}` : ''}

TRẢ VỀ DUY NHẤT 1 ĐỐI TƯỢNG JSON HỢP LỆ theo schema:
{
  "title": "Tên bộ bài tập ngắn gọn",
  "description": "Mô tả ngắn 1-2 câu về nội dung trích xuất từ file",
  "detectedTopic": "Chủ đề ngữ pháp/từ vựng chính của tài liệu (VD: Thì Quá khứ đơn)",
  "detectedLevel": "A1 | A2 | B1 | B2 | C1",
  "questions": [
    {
      "type": "multiple_choice | fill_blank | error_correction | sentence_reorder",
      "prompt": "Nội dung câu hỏi",
      "options": ["..."],
      "hint": "Gợi ý ngắn (nếu hữu ích)",
      "correctAnswer": "Đáp án chuẩn",
      "acceptableAnswers": ["Biến thể đáp án khác nếu có"],
      "explanation": "Giải thích chi tiết bằng tiếng Việt"
    }
  ]
}`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: instructionText }];

  if (params.inlineFile) {
    parts.push({
      inlineData: {
        mimeType: params.inlineFile.mimeType,
        data: params.inlineFile.base64,
      },
    });
  } else if (params.extractedText) {
    // Giới hạn an toàn ~45,000 ký tự để tránh quá tải token output/input
    const trimmedDoc = params.extractedText.slice(0, 45000);
    parts.push({
      text: `--- NỘI DUNG TÀI LIỆU (${params.fileName}) ---\n${trimmedDoc}`,
    });
  } else {
    throw new Error('Chưa có nội dung file để trích xuất.');
  }

  const data = (await callGeminiGenerate(params.apiKey, params.model, {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.3,
      responseMimeType: 'application/json',
    },
  })) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini không trả về dữ liệu trích xuất. Vui lòng thử lại.');
  }

  let parsed: {
    title?: string;
    description?: string;
    detectedTopic?: string;
    detectedLevel?: CefrLevel;
    questions?: Array<Partial<Question>>;
  };

  try {
    parsed = JSON.parse(extractJsonObject(rawText));
  } catch {
    throw new Error(
      'Không thể đọc JSON từ Gemini (file có thể quá dài). Hãy thử giới hạn số câu (VD: 15 câu) hoặc cắt bớt nội dung văn bản.'
    );
  }

  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error(
      'AI không tìm thấy câu hỏi bài tập nào trong file này. Hãy kiểm tra lại nội dung file hoặc ghi rõ yêu cầu.'
    );
  }

  const validTypes: QuestionType[] = [
    'multiple_choice',
    'fill_blank',
    'error_correction',
    'sentence_reorder',
  ];
  const validLevels: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

  const questions: Question[] = parsed.questions.map((q, idx) => {
    const type: QuestionType = validTypes.includes(q.type as QuestionType)
      ? (q.type as QuestionType)
      : 'multiple_choice';

    return {
      id: crypto.randomUUID ? crypto.randomUUID() : `doc-q-${Date.now()}-${idx}`,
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

  const cleanFileTitle = params.fileName.replace(/\.[^.]+$/, '');
  const detectedLevel: CefrLevel = validLevels.includes(parsed.detectedLevel as CefrLevel)
    ? (parsed.detectedLevel as CefrLevel)
    : 'B1';

  return {
    title: params.preferredTitle?.trim() || parsed.title?.trim() || `Bài tập từ ${cleanFileTitle}`,
    description:
      parsed.description?.trim() ||
      `Trích xuất ${questions.length} câu hỏi từ file "${params.fileName}" bằng Gemini AI.`,
    detectedTopic: parsed.detectedTopic?.trim() || cleanFileTitle,
    detectedLevel,
    questions,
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
