import React, { useEffect, useMemo, useState } from 'react';
import {
  BrainCircuit,
  Calendar,
  CheckCircle2,
  Layers,
  Sparkles,
} from 'lucide-react';
import { VocabWord } from '../data/vocabulary';
import { DailyVocabLesson } from '../lib/vocabDaily';
import { VocabFlashcards } from './VocabFlashcards';
import { VocabQuiz } from './VocabQuiz';

type ReviewMode = 'quiz' | 'flashcards';

interface VocabDailyReviewProps {
  lessons: DailyVocabLesson[];
  allVocabWords: VocabWord[];
  masteredVocabIds: string[];
  accent: 'en-US' | 'en-GB';
  onToggleMasteredVocab: (wordId: string) => void;
  onStartDailyStudy: () => void;
}

export const VocabDailyReview: React.FC<VocabDailyReviewProps> = ({
  lessons,
  allVocabWords,
  masteredVocabIds,
  accent,
  onToggleMasteredVocab,
  onStartDailyStudy,
}) => {
  const learnedLessons = useMemo(
    () => lessons.filter((l) => l.isStarted),
    [lessons]
  );

  const [selectedDays, setSelectedDays] = useState<number[]>(() =>
    learnedLessons.map((l) => l.day)
  );
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [reviewMode, setReviewMode] = useState<ReviewMode>('quiz');

  const learnedDaysKey = useMemo(
    () => learnedLessons.map((l) => l.day).join(','),
    [learnedLessons]
  );

  // Tự động đồng bộ danh sách ngày chọn khi người dùng học thêm ngày mới
  useEffect(() => {
    const validSet = new Set(learnedLessons.map((l) => l.day));
    setSelectedDays((prev) => {
      const kept = prev.filter((d) => validSet.has(d));
      return kept.length > 0 ? kept : learnedLessons.map((l) => l.day);
    });
  }, [learnedDaysKey]);

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const selectAllLearned = () => setSelectedDays(learnedLessons.map((l) => l.day));
  const selectRecent = (n: number) =>
    setSelectedDays(learnedLessons.slice(-n).map((l) => l.day));

  const reviewWords = useMemo(() => {
    const daySet = new Set(selectedDays);
    const masteredSet = new Set(masteredVocabIds);
    const collected: VocabWord[] = [];
    for (const l of learnedLessons) {
      if (!daySet.has(l.day)) continue;
      for (const w of l.words) {
        if (onlyUnmastered && masteredSet.has(w.id)) continue;
        collected.push(w);
      }
    }
    return collected;
  }, [learnedLessons, selectedDays, onlyUnmastered, masteredVocabIds]);

  if (learnedLessons.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
          <Calendar className="h-7 w-7" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          Bạn chưa có ngày học nào để dò lại
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Hãy bắt đầu học <strong>Ngày 1 (30 từ đầu tiên)</strong> và đánh dấu các từ đã thuộc hoặc hoàn thành ngày học. Sau đó tất cả những ngày đã học sẽ xuất hiện tại đây để bạn dò bài bất cứ lúc nào!
        </p>
        <button
          type="button"
          onClick={onStartDailyStudy}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
        >
          <Sparkles className="h-4 w-4" />
          Bắt đầu học Ngày 1 (30 từ)
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Selector Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Dò Lại Từ Vựng Các Ngày Đã Học
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Chọn 1 ngày hoặc tích gộp nhiều ngày đã học để kiểm tra lại trí nhớ (hỗ trợ Anh → Việt, Việt → Anh, Nghe → Chọn từ và Flashcard).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={selectAllLearned}
              className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              Tất cả ({learnedLessons.length} ngày)
            </button>
            {learnedLessons.length > 3 && (
              <button
                type="button"
                onClick={() => selectRecent(3)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                3 ngày gần nhất
              </button>
            )}
            {learnedLessons.length > 7 && (
              <button
                type="button"
                onClick={() => selectRecent(7)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                7 ngày gần nhất
              </button>
            )}
          </div>
        </div>

        {/* Clickable Learned Days Chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          {learnedLessons.map((l) => {
            const active = selectedDays.includes(l.day);
            return (
              <button
                key={l.day}
                type="button"
                onClick={() => toggleDay(l.day)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {l.isCompleted && (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${active ? 'text-emerald-300' : 'text-emerald-500'}`}
                  />
                )}
                <span>Ngày {l.day}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-500 dark:bg-slate-900 dark:text-slate-400'
                  }`}
                >
                  {l.masteredCount}/{l.words.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Mode & Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setReviewMode('quiz')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                reviewMode === 'quiz'
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <BrainCircuit className="h-4 w-4" />
              Trắc nghiệm dò từ
            </button>
            <button
              type="button"
              onClick={() => setReviewMode('flashcards')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                reviewMode === 'flashcards'
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Layers className="h-4 w-4" />
              Flashcard dò nhanh
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyUnmastered}
                onChange={(e) => setOnlyUnmastered(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              Chỉ dò từ chưa thuộc
            </label>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Đang chọn: {selectedDays.length} ngày • {reviewWords.length} từ
            </span>
          </div>
        </div>
      </div>

      {/* Review Content */}
      {selectedDays.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Hãy bấm chọn ít nhất 1 ngày ở trên để bắt đầu dò từ vựng.
        </div>
      ) : reviewWords.length === 0 ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
            Bạn đã thuộc hết 100% từ trong các ngày đang chọn!
          </h3>
          <button
            type="button"
            onClick={() => setOnlyUnmastered(false)}
            className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
          >
            Dò lại toàn bộ các từ đã thuộc
          </button>
        </div>
      ) : reviewMode === 'quiz' ? (
        <VocabQuiz
          words={reviewWords}
          distractorPool={allVocabWords}
          accent={accent}
          defaultCount={Math.min(30, reviewWords.length)}
        />
      ) : (
        <VocabFlashcards
          words={reviewWords}
          masteredIds={masteredVocabIds}
          accent={accent}
          onToggleMastered={onToggleMasteredVocab}
        />
      )}
    </div>
  );
};
