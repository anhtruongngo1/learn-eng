import { ExerciseSet } from '../types';
import { PDF_TENSES_PART_1 } from './pdfTensesPackPart1';
import { PDF_TENSES_PART_2 } from './pdfTensesPackPart2';
import { PDF_TENSES_PART_3 } from './pdfTensesPackPart3';
import { PDF_TENSES_PART_4 } from './pdfTensesPackPart4';

export const PDF_TENSES_PACK_ID = '22222222-2222-4222-8222-222222222212';

const now = new Date().toISOString();

export const PDF_TENSES_EXERCISE_SET: ExerciseSet = {
  id: PDF_TENSES_PACK_ID,
  title: 'Tổng hợp Toàn bộ Bài tập Các Thì Tiếng Anh (Tài liệu 89 trang — 446 câu)',
  description:
    'Trọn bộ 446 câu bài tập từ tài liệu tổng hợp các thì (Exercise 1 → Exercise 27, sửa lỗi sai, câu đồng nghĩa, viết lại câu HTHT, phân biệt QKĐ & HTHT, điền từ dấu hiệu) kèm đáp án chuẩn và giải thích chi tiết.',
  topic: 'Tổng hợp 13 Thì Tiếng Anh',
  level: 'B1',
  source: 'manual',
  createdAt: now,
  updatedAt: now,
  questions: [
    ...PDF_TENSES_PART_1,
    ...PDF_TENSES_PART_2,
    ...PDF_TENSES_PART_3,
    ...PDF_TENSES_PART_4,
  ],
};
