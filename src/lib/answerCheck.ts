import { Question } from '../types';

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\s+([?.!,;:])/g, '$1')
    .replace(/[.!?]+$/g, '');
}

export function isAnswerCorrect(question: Question, userAnswer: string): boolean {
  if (!userAnswer || !userAnswer.trim()) return false;
  const normalizedUser = normalizeAnswer(userAnswer);

  const candidates = [question.correctAnswer, ...(question.acceptableAnswers || [])];
  return candidates.some((candidate) => normalizeAnswer(candidate) === normalizedUser);
}

export const QUESTION_TYPE_LABELS: Record<Question['type'], string> = {
  multiple_choice: 'Trắc nghiệm',
  fill_blank: 'Điền từ',
  error_correction: 'Sửa lỗi sai',
  sentence_reorder: 'Sắp xếp câu',
};
