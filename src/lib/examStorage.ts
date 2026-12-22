import { ExamAttempt, ExamMeta, ExamPaper } from '../types/exam';

const EXAM_ATTEMPTS_KEY = 'engmaster_exam_attempts_v1';

let cachedIndex: ExamMeta[] | null = null;
const cachedDataFiles = new Map<string, ExamPaper[]>();

export function loadExamAttempts(): ExamAttempt[] {
  try {
    const raw = localStorage.getItem(EXAM_ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExamAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveExamAttempt(attempt: ExamAttempt): ExamAttempt[] {
  const existing = loadExamAttempts();
  const next = [attempt, ...existing].slice(0, 300);
  localStorage.setItem(EXAM_ATTEMPTS_KEY, JSON.stringify(next));
  return next;
}

export async function fetchExamIndex(): Promise<ExamMeta[]> {
  if (cachedIndex) return cachedIndex;
  const res = await fetch('/data/exams/index.json');
  if (!res.ok) {
    throw new Error('Không thể tải danh sách đề thi TOEIC & IELTS.');
  }
  const data = (await res.json()) as ExamMeta[];
  cachedIndex = Array.isArray(data) ? data : [];
  return cachedIndex;
}

export async function fetchExamPaperById(examId: string): Promise<ExamPaper | null> {
  const index = await fetchExamIndex();
  const meta = index.find((item) => item.id === examId);
  if (!meta) return null;

  let group = cachedDataFiles.get(meta.dataFile);
  if (!group) {
    const res = await fetch(meta.dataFile);
    if (!res.ok) {
      throw new Error(`Không thể tải nội dung đề thi (${meta.code}).`);
    }
    const parsed = (await res.json()) as ExamPaper[];
    group = Array.isArray(parsed) ? parsed : [];
    cachedDataFiles.set(meta.dataFile, group);
  }

  return group.find((paper) => paper.id === examId) || null;
}
