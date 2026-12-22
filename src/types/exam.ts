export type ExamType = 'toeic' | 'ielts';
export type IeltsTrack = 'academic' | 'general';
export type ExamQuestionType = 'multiple_choice' | 'true_false_ng' | 'fill_blank' | 'matching';

export interface ExamDialogueLine {
  speaker: string;
  gender?: 'male' | 'female';
  text: string;
}

export interface ExamQuestion {
  id: string;
  number: number;
  type: ExamQuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  acceptableAnswers?: string[];
  explanation: string;
  hint?: string;
}

export interface ExamSection {
  id: string;
  skill: 'listening' | 'reading';
  partLabel: string;
  title: string;
  instructions: string;
  accent?: 'en-US' | 'en-GB' | 'en-AU';
  audioScript?: ExamDialogueLine[];
  passageTitle?: string;
  passageType?: string;
  passage?: string;
  questions: ExamQuestion[];
}

export interface IeltsWritingTask {
  taskType: 'Task 1' | 'Task 2';
  prompt: string;
  minWords: number;
  suggestedTimeMinutes: number;
  band8Outline: string[];
  keyVocabulary: { term: string; meaning: string }[];
  sampleParagraph: string;
}

export interface ExamMeta {
  id: string;
  examType: ExamType;
  track?: IeltsTrack;
  year: number;
  testNumber: number;
  code: string;
  title: string;
  subtitle: string;
  theme: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  targetScore: string;
  durationMinutes: number;
  totalQuestions: number;
  listeningCount: number;
  readingCount: number;
  hasWritingTask?: boolean;
  tags: string[];
  dataFile: string;
}

export interface ExamPaper extends ExamMeta {
  sections: ExamSection[];
  writingTask?: IeltsWritingTask;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  examType: ExamType;
  year: number;
  examTitle: string;
  mode: 'exam' | 'practice';
  score: number;
  total: number;
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
  /** TOEIC scaled score (10..990) or IELTS band (0..9) */
  estimatedScore: number;
  estimatedListening: number;
  estimatedReading: number;
  durationSeconds: number;
  answers: Record<string, string>;
  writingResponse?: string;
  completedAt: string;
}
