import { ExerciseSet, Question } from '../types';
import { PDF_TENSES_PART_1 } from './pdfTensesPackPart1';
import { PDF_TENSES_PART_2 } from './pdfTensesPackPart2';
import { PDF_TENSES_PART_3 } from './pdfTensesPackPart3';
import { PDF_TENSES_PART_4 } from './pdfTensesPackPart4';

export const PDF_TENSES_PACK_IDS = {
  PART_1: '22222222-2222-4222-8222-222222222212',
  PART_2: '22222222-2222-4222-8222-222222222213',
  PART_3: '22222222-2222-4222-8222-222222222214',
  PART_4: '22222222-2222-4222-8222-222222222215',
  PART_5: '22222222-2222-4222-8222-222222222216',
  PART_6: '22222222-2222-4222-8222-222222222217',
  PART_7: '22222222-2222-4222-8222-222222222218',
  PART_8: '22222222-2222-4222-8222-222222222219',
  PART_9: '22222222-2222-4222-8222-222222222220',
};

const ALL_PDF_QUESTIONS: Question[] = [
  ...PDF_TENSES_PART_1,
  ...PDF_TENSES_PART_2,
  ...PDF_TENSES_PART_3,
  ...PDF_TENSES_PART_4,
];

interface ChunkMeta {
  id: string;
  part: number;
  start: number;
  end: number;
  subtitle: string;
  description: string;
  level: ExerciseSet['level'];
}

const CHUNKS: ChunkMeta[] = [
  {
    id: PDF_TENSES_PACK_IDS.PART_1,
    part: 1,
    start: 0,
    end: 50,
    subtitle: 'Exercise 1–4 (Chia động từ cơ bản & tổng hợp)',
    description:
      '50 câu đầu tiên từ tài liệu 89 trang: Exercise 1 (HTĐ), Exercise 2 (HTTD), Exercise 3 (HTHT) và Exercise 4 (Câu 1–31 chia tổng hợp các thì).',
    level: 'A2',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_2,
    part: 2,
    start: 50,
    end: 100,
    subtitle: 'Exercise 4–5 & Sửa lỗi sai về thì',
    description:
      '50 câu tiếp theo: Exercise 4 (Câu 32–35), 10 câu Sửa lỗi sai về thì và Exercise 5 (Câu 1–36 trắc nghiệm tổng hợp).',
    level: 'B1',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_3,
    part: 3,
    start: 100,
    end: 150,
    subtitle: 'Exercise 5–8 (Tìm lỗi sai gạch chân & Câu đồng nghĩa)',
    description:
      '50 câu luyện chắc tay: Exercise 5 (Câu 37–40), trọn bộ 30 câu Exercise 6 tìm lỗi sai gạch chân, 10 câu Exercise 7 đồng nghĩa và Exercise 8 (Câu 1–6).',
    level: 'B1',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_4,
    part: 4,
    start: 150,
    end: 200,
    subtitle: 'Exercise 8–11 (Chia động từ & Trắc nghiệm thì)',
    description:
      '50 câu tiếp theo: Exercise 8 (Câu 7–22), trọn bộ 18 câu Exercise 9 trắc nghiệm, 15 câu Exercise 10 chia thì và Exercise 11 (Câu 1).',
    level: 'B1',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_5,
    part: 5,
    start: 200,
    end: 250,
    subtitle: 'Exercise 11–16 (Phân biệt QKĐ/QKTD & Trắc nghiệm)',
    description:
      '50 câu tiếp theo: Exercise 11 (Câu 2–20), Exercise 12 (10 câu), Exercise 13 QKĐ/QKTD (5 câu), Exercise 14 (5 câu), Exercise 15 (10 câu) và Exercise 16 (Câu 1).',
    level: 'B1',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_6,
    part: 6,
    start: 250,
    end: 300,
    subtitle: 'Exercise 16–21 (HTĐ/HTTD, QKĐ & HTHT)',
    description:
      '50 câu tiếp theo: Exercise 16 (Câu 2–10), Exercise 17–18 (HTĐ/HTTD), Exercise 19–20 (Quá khứ đơn/tiếp diễn) và Exercise 21 (Câu 1–6 HTHT).',
    level: 'B1',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_7,
    part: 7,
    start: 300,
    end: 350,
    subtitle: 'Exercise 21–26 (HTHT, Câu điều kiện & Tổng hợp)',
    description:
      '50 câu tiếp theo: Exercise 21 (Câu 7–10), Exercise 22 (10 câu), Exercise 23 câu điều kiện (10 câu), Exercise 24 (8 câu), Exercise 25 (10 câu) và Exercise 26 (Câu 1–8).',
    level: 'B2',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_8,
    part: 8,
    start: 350,
    end: 400,
    subtitle: 'Exercise 26–27, Viết lại câu HTHT & QKĐ vs HTHT',
    description:
      '50 câu tiếp theo: Exercise 26 (Câu 9–10), Exercise 27 QKĐ/QKTD (10 câu), trọn bộ 24 câu Viết lại câu Hiện tại hoàn thành và 14 câu phân biệt QKĐ & HTHT.',
    level: 'B1',
  },
  {
    id: PDF_TENSES_PACK_IDS.PART_9,
    part: 9,
    start: 400,
    end: ALL_PDF_QUESTIONS.length,
    subtitle: 'Phân biệt QKĐ & HTHT, Điền since/for/yet & Viết lại câu',
    description:
      '46 câu cuối hoàn tất trọn bộ 446 câu: Phân biệt QKĐ & HTHT (13 câu), Điền since/for/ago/already/yet/ever/never (10 câu), Tổng hợp 15 câu và 8 câu Rewrite.',
    level: 'B1',
  },
];

// Đặt thời gian lùi dần 1 giây mỗi phần để khi sắp xếp mới nhất trước vẫn giữ đúng thứ tự Phần 1 → Phần 9
const baseTime = new Date('2026-12-10T11:15:00.000Z').getTime();

export const PDF_TENSES_EXERCISE_SETS: ExerciseSet[] = CHUNKS.map((chunk) => {
  const slice = ALL_PDF_QUESTIONS.slice(chunk.start, chunk.end);
  const ts = new Date(baseTime - chunk.part * 1000).toISOString();
  return {
    id: chunk.id,
    title: `Tài liệu Tổng hợp Các Thì — Phần ${chunk.part}/9 (${slice.length} câu: ${chunk.subtitle})`,
    description: chunk.description,
    topic: 'Tổng hợp 13 Thì Tiếng Anh',
    level: chunk.level,
    source: 'manual',
    createdAt: ts,
    updatedAt: ts,
    questions: slice,
  };
});
