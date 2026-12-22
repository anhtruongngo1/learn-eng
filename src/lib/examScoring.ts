import { ExamPaper, ExamQuestion } from '../types/exam';
import { normalizeAnswer } from './answerCheck';

export function isExamAnswerCorrect(question: ExamQuestion, userAnswer: string): boolean {
  if (!userAnswer || !userAnswer.trim()) return false;
  const normUser = normalizeAnswer(userAnswer);

  // Also handle matching answers where user selected "A. Heading" or just "A"
  const candidates = [question.correctAnswer, ...(question.acceptableAnswers || [])];
  for (const cand of candidates) {
    const normCand = normalizeAnswer(cand);
    if (normCand === normUser) return true;
  }
  return false;
}

/**
 * Estimate TOEIC Listening or Reading section score (5..495, step 5) from accuracy ratio
 */
export function estimateToeicSectionScore(correct: number, total: number): number {
  if (total <= 0) return 5;
  const ratio = Math.max(0, Math.min(1, correct / total));
  // Smooth realistic curve: 0% -> 5, 50% -> 245, 80% -> 405, 100% -> 495
  let raw = 5 + ratio * 490;
  if (ratio > 0.4 && ratio < 0.95) {
    raw += Math.sin(((ratio - 0.4) / 0.55) * Math.PI) * 12;
  }
  const rounded = Math.round(raw / 5) * 5;
  return Math.max(5, Math.min(495, rounded));
}

export function estimateToeicTotal(
  listeningCorrect: number,
  listeningTotal: number,
  readingCorrect: number,
  readingTotal: number
): { listening: number; reading: number; total: number; cefr: string } {
  const listening = estimateToeicSectionScore(listeningCorrect, listeningTotal);
  const reading = estimateToeicSectionScore(readingCorrect, readingTotal);
  const total = listening + reading;
  let cefr = 'A1';
  if (total >= 945) cefr = 'C1';
  else if (total >= 785) cefr = 'B2';
  else if (total >= 550) cefr = 'B1';
  else if (total >= 225) cefr = 'A2';
  return { listening, reading, total, cefr };
}

/**
 * Estimate IELTS Band score (0.0..9.0 in 0.5 increments) from accuracy ratio
 * Aligned with official IELTS 40-question conversion bands
 */
export function estimateIeltsBand(correct: number, total: number): number {
  if (total <= 0) return 0;
  const equiv40 = (correct / total) * 40;
  if (equiv40 >= 39) return 9.0;
  if (equiv40 >= 37) return 8.5;
  if (equiv40 >= 35) return 8.0;
  if (equiv40 >= 32) return 7.5;
  if (equiv40 >= 30) return 7.0;
  if (equiv40 >= 26) return 6.5;
  if (equiv40 >= 23) return 6.0;
  if (equiv40 >= 18) return 5.5;
  if (equiv40 >= 15) return 5.0;
  if (equiv40 >= 12) return 4.5;
  if (equiv40 >= 9) return 4.0;
  if (equiv40 >= 6) return 3.5;
  if (equiv40 >= 4) return 3.0;
  if (equiv40 >= 2) return 2.5;
  return equiv40 > 0 ? 2.0 : 0;
}

export function roundToHalfBand(val: number): number {
  return Math.round(val * 2) / 2;
}

export function estimateIeltsOverall(
  listeningCorrect: number,
  listeningTotal: number,
  readingCorrect: number,
  readingTotal: number
): { listening: number; reading: number; overall: number; cefr: string } {
  const listening = estimateIeltsBand(listeningCorrect, listeningTotal);
  const reading = estimateIeltsBand(readingCorrect, readingTotal);
  const overall =
    listeningTotal > 0 && readingTotal > 0
      ? roundToHalfBand((listening + reading) / 2)
      : listeningTotal > 0
        ? listening
        : reading;

  let cefr = 'A2';
  if (overall >= 8.5) cefr = 'C2';
  else if (overall >= 7.0) cefr = 'C1';
  else if (overall >= 5.5) cefr = 'B2';
  else if (overall >= 4.0) cefr = 'B1';

  return { listening, reading, overall, cefr };
}

export function gradeExamPaper(paper: ExamPaper, answers: Record<string, string>) {
  let total = 0;
  let score = 0;
  let listeningCorrect = 0;
  let listeningTotal = 0;
  let readingCorrect = 0;
  let readingTotal = 0;

  const sectionBreakdown = paper.sections.map((sec) => {
    let secCorrect = 0;
    for (const q of sec.questions) {
      total += 1;
      const correct = isExamAnswerCorrect(q, answers[q.id] || '');
      if (correct) {
        score += 1;
        secCorrect += 1;
      }
      if (sec.skill === 'listening') {
        listeningTotal += 1;
        if (correct) listeningCorrect += 1;
      } else {
        readingTotal += 1;
        if (correct) readingCorrect += 1;
      }
    }
    return {
      sectionId: sec.id,
      partLabel: sec.partLabel,
      skill: sec.skill,
      correct: secCorrect,
      total: sec.questions.length,
    };
  });

  if (paper.examType === 'toeic') {
    const toeic = estimateToeicTotal(listeningCorrect, listeningTotal, readingCorrect, readingTotal);
    return {
      score,
      total,
      listeningCorrect,
      listeningTotal,
      readingCorrect,
      readingTotal,
      estimatedScore: toeic.total,
      estimatedListening: toeic.listening,
      estimatedReading: toeic.reading,
      cefr: toeic.cefr,
      sectionBreakdown,
    };
  }

  const ielts = estimateIeltsOverall(
    listeningCorrect,
    listeningTotal,
    readingCorrect,
    readingTotal
  );
  return {
    score,
    total,
    listeningCorrect,
    listeningTotal,
    readingCorrect,
    readingTotal,
    estimatedScore: ielts.overall,
    estimatedListening: ielts.listening,
    estimatedReading: ielts.reading,
    cefr: ielts.cefr,
    sectionBreakdown,
  };
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatExamScoreBadge(examType: 'toeic' | 'ielts', score: number): string {
  if (examType === 'toeic') return `~${score}/990 TOEIC`;
  return `Band ${score.toFixed(1)}`;
}
