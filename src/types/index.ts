export type QuestionType =
  | 'multiple_choice'
  | 'fill_blank'
  | 'error_correction'
  | 'sentence_reorder';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  /** Dùng cho trắc nghiệm (4 đáp án) hoặc các từ xáo trộn cho sắp xếp câu */
  options?: string[];
  /** Gợi ý ngắn (VD: động từ nguyên mẫu trong ngoặc hoặc phần lỗi sai) */
  hint?: string;
  /** Đáp án chuẩn */
  correctAnswer: string;
  /** Các biến thể đáp án chấp nhận thêm (VD: didn't / did not) */
  acceptableAnswers?: string[];
  /** Giải thích bằng tiếng Việt */
  explanation: string;
}

export interface ExerciseSet {
  id: string;
  title: string;
  description: string;
  topic: string;
  level: CefrLevel;
  source: 'manual' | 'ai';
  questions: Question[];
  createdAt: string;
  updatedAt: string;
  synced?: boolean;
}

export interface PracticeAttempt {
  id: string;
  exerciseSetId: string;
  exerciseSetTitle: string;
  score: number;
  total: number;
  answers: Record<string, string>;
  completedAt: string;
  synced?: boolean;
}

export interface GeminiSettings {
  apiKey: string;
  model: string;
  customModel?: string;
}

export interface TenseExample {
  en: string;
  vi: string;
  highlight?: string;
}

export interface DetailedFormulaRow {
  kind: 'Khẳng định (+)' | 'Phủ định (-)' | 'Nghi vấn Yes/No (?)' | 'Nghi vấn Wh- (?)';
  toBeFormula?: string;
  toBeNotes?: string[];
  toBeExamples?: TenseExample[];
  verbFormula: string;
  verbNotes?: string[];
  verbExamples?: TenseExample[];
  warningNote?: string;
}

export interface AnalyzedUsage {
  title: string;
  exampleQuestion: string;
  options?: string[];
  correctAnswer?: string;
  analysis: string;
}

export interface DialogueLine {
  speaker: string;
  en: string;
  vi: string;
}

export interface TenseInfo {
  id: string;
  group: 'present' | 'past' | 'future';
  /** Đánh dấu 6 thì trọng tâm hiển thị ưu tiên */
  isCore?: boolean;
  nameEn: string;
  nameVi: string;
  shortDesc: string;
  definition?: string;
  formulas: {
    affirmative: string;
    negative: string;
    question: string;
    toBeNote?: string;
  };
  /** Bảng cấu trúc 2 cột chi tiết (To be vs Động từ thường) */
  detailedFormulas?: DetailedFormulaRow[];
  usages: string[];
  /** Các trường hợp dùng kèm ví dụ trắc nghiệm & phân tích */
  analyzedUsages?: AnalyzedUsage[];
  signalWords: string[];
  /** Dấu hiệu nhận biết kèm phiên âm & nghĩa (tùy chọn) */
  signalDetails?: { word: string; ipa?: string; meaning: string }[];
  examples: TenseExample[];
  dialogue?: DialogueLine[];
  tips: string[];
  /** ID bộ bài tập gợi ý luyện trực tiếp cho thì này */
  linkedExerciseIds?: string[];
}

export interface GrammarTopic {
  id: string;
  titleVi: string;
  titleEn: string;
  category: string;
  summary: string;
  rules: {
    heading: string;
    formula: string;
    usage: string;
    exampleEn: string;
    exampleVi: string;
  }[];
  tips: string[];
}

export interface IrregularVerb {
  v1: string;
  v2: string;
  v3: string;
  meaning: string;
  example: string;
}
