import React, { useEffect, useMemo, useState } from 'react';
import {
  BookA,
  BrainCircuit,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Grid,
  Layers,
  Volume2,
} from 'lucide-react';
import { VocabWord, VOCAB_TOPICS } from '../data/vocabulary';
import { DAILY_VOCAB_SIZE, DailyVocabLesson } from '../lib/vocabDaily';
import { speakEnglish } from '../lib/speech';
import { VocabFlashcards } from './VocabFlashcards';
import { VocabReviewSession } from './VocabReviewSession';

type DailyStudyTab = 'list' | 'flashcards' | 'quiz';

interface VocabDailyStudyProps {
  lessons: DailyVocabLesson[];
  allVocabWords: VocabWord[];
  masteredVocabIds: string[];
  accent: 'en-US' | 'en-GB';
  onToggleMasteredVocab: (wordId: string) => void;
  onMarkWordsMastered: (wordIds: string[], mastered?: boolean) => void;
  onToggleCompletedDay: (day: number, completed?: boolean) => void;
  onOpenReview: () => void;
}

export const VocabDailyStudy: React.FC<VocabDailyStudyProps> = ({
  lessons,
  masteredVocabIds,
  accent,
  onToggleMasteredVocab,
  onMarkWordsMastered,
  onToggleCompletedDay,
  onOpenReview,
}) => {
  const nextRecommendedDay = useMemo(() => {
    const firstIncomplete = lessons.find((l) => !l.isCompleted);
    return firstIncomplete ? firstIncomplete.day : lessons.length || 1;
  }, [lessons]);

  const [selectedDay, setSelectedDay] = useState<number>(nextRecommendedDay);
  const [hasPickedDay, setHasPickedDay] = useState(false);
  const [studyTab, setStudyTab] = useState<DailyStudyTab>('list');
  const [showDayGrid, setShowDayGrid] = useState(false);

  const pickDay = (day: number) => {
    setHasPickedDay(true);
    setSelectedDay(day);
  };

  // Tự nhảy đúng ngày kế tiếp sau khi vocab-3000.json tải xong (nếu người dùng chưa tự chọn ngày)
  useEffect(() => {
    if (!hasPickedDay) {
      setSelectedDay(nextRecommendedDay);
    } else if (lessons.length > 0 && selectedDay > lessons.length) {
      setSelectedDay(lessons.length);
    }
  }, [lessons.length, nextRecommendedDay, hasPickedDay, selectedDay]);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.day === selectedDay) || lessons[0] || null,
    [lessons, selectedDay]
  );

  const completedCount = useMemo(
    () => lessons.filter((l) => l.isCompleted).length,
    [lessons]
  );

  const learnedCount = useMemo(
    () => lessons.filter((l) => l.isStarted).length,
    [lessons]
  );

  const topicMap = useMemo(
    () => new Map(VOCAB_TOPICS.map((t) => [t.id, t])),
    []
  );

  if (!activeLesson) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Đang nạp kho 3.000 từ vựng...
      </div>
    );
  }

  const dayPct = Math.round(
    (activeLesson.masteredCount / Math.max(activeLesson.words.length, 1)) * 100
  );

  const handleCompleteDayWithAllWords = () => {
    onMarkWordsMastered(
      activeLesson.words.map((w) => w.id),
      true
    );
    onToggleCompletedDay(activeLesson.day, true);
  };

  return (
    <div className="space-y-5">
      {/* Top Daily Roadmap Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Calendar className="h-3.5 w-3.5" />
                Lộ trình {DAILY_VOCAB_SIZE} từ / ngày • Tổng {lessons.length} ngày
              </span>
              {activeLesson.isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã hoàn thành Ngày {activeLesson.day}
                </span>
              )}
            </div>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">
              Ngày {activeLesson.day} / {lessons.length}{' '}
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                (Từ số {activeLesson.startNumber} – {activeLesson.endNumber})
              </span>
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500">Chủ đề hôm nay:</span>
              {activeLesson.topics.map((t) => (
                <span
                  key={t.id}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {t.emoji} {t.nameVi}
                </span>
              ))}
            </div>
          </div>

          {/* Day Navigation Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={activeLesson.day <= 1}
              onClick={() => pickDay(Math.max(1, activeLesson.day - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              Ngày trước
            </button>

            <select
              value={activeLesson.day}
              onChange={(e) => pickDay(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {lessons.map((l) => (
                <option key={l.day} value={l.day}>
                  Ngày {l.day} ({l.startNumber}–{l.endNumber}) {l.isCompleted ? '✓ Xong' : l.masteredCount > 0 ? `(${l.masteredCount}/${l.words.length})` : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={activeLesson.day >= lessons.length}
              onClick={() => pickDay(Math.min(lessons.length, activeLesson.day + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Ngày sau
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowDayGrid((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                showDayGrid
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              Bảng {lessons.length} ngày
            </button>
          </div>
        </div>

        {/* Progress + Completion Actions */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 sm:items-center dark:border-slate-800">
          <div>
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">
                Tiến độ Ngày {activeLesson.day}:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {activeLesson.masteredCount}/{activeLesson.words.length} từ đã thuộc ({dayPct}%)
                </strong>
              </span>
              <span className="text-slate-500">
                Xong {completedCount}/{lessons.length} ngày
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${dayPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {activeLesson.day !== nextRecommendedDay && (
              <button
                type="button"
                onClick={() => pickDay(nextRecommendedDay)}
                className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
              >
                Tới Ngày {nextRecommendedDay} (chưa học)
              </button>
            )}

            {!activeLesson.isCompleted ? (
              <button
                type="button"
                onClick={handleCompleteDayWithAllWords}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
              >
                <CheckCheck className="h-4 w-4" />
                Hoàn thành Ngày {activeLesson.day} (Thuộc cả {activeLesson.words.length} từ)
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onToggleCompletedDay(activeLesson.day, false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-4 w-4" />
                Đã xong Ngày {activeLesson.day}
              </button>
            )}

            {learnedCount > 0 && (
              <button
                type="button"
                onClick={onOpenReview}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600"
              >
                <BrainCircuit className="h-4 w-4" />
                Dò lại {learnedCount} ngày đã học
              </button>
            )}
          </div>
        </div>

        {/* Collapsible 100-Day Roadmap Grid */}
        {showDayGrid && (
          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Chọn nhanh bất kỳ ngày nào trong lộ trình 3.000 từ:</span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Đã xong
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Đang học
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Đang xem
                </span>
              </div>
            </div>
            <div className="grid max-h-60 grid-cols-5 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-10">
              {lessons.map((l) => {
                const isSelected = l.day === activeLesson.day;
                let cls =
                  'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
                if (isSelected) {
                  cls = 'border-indigo-600 bg-indigo-600 text-white shadow-sm';
                } else if (l.isCompleted) {
                  cls =
                    'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300';
                } else if (l.masteredCount > 0) {
                  cls =
                    'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-500/20 dark:text-sky-300';
                }
                return (
                  <button
                    key={l.day}
                    type="button"
                    onClick={() => {
                      pickDay(l.day);
                      setShowDayGrid(false);
                    }}
                    className={`rounded-lg border py-1.5 text-center text-xs font-bold transition ${cls}`}
                    title={`Ngày ${l.day}: ${l.topics.map((t) => t.nameVi).join(', ')} (${l.masteredCount}/${l.words.length})`}
                  >
                    N{l.day}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3 Sub-tabs inside the selected Day */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'list', label: `Danh sách (${activeLesson.words.length} từ)`, icon: BookA },
            { id: 'flashcards', label: 'Flashcard (30 từ)', icon: Layers },
            { id: 'quiz', label: `Dò bài Ngày ${activeLesson.day}`, icon: BrainCircuit },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = studyTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStudyTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DAILY 30-WORD LIST */}
      {studyTab === 'list' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {activeLesson.words.map((w, idx) => {
            const isMastered = masteredVocabIds.includes(w.id);
            const topicMeta = topicMap.get(w.topicId);
            return (
              <div
                key={w.id}
                className={`rounded-2xl border p-4 shadow-sm transition ${
                  isMastered
                    ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/15'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                        #{activeLesson.startNumber + idx}
                      </span>
                      <span className="text-base font-extrabold text-slate-900 dark:text-white">
                        {w.word}
                      </span>
                      <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                        {w.ipa}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {w.pos}
                      </span>
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                        {w.level}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      {w.meaning}
                    </div>
                    {topicMeta && (
                      <div className="mt-1 text-[11px] font-medium text-slate-400">
                        {topicMeta.emoji} {topicMeta.nameVi}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speakEnglish(w.word, accent)}
                      title={`Nghe phát âm (${accent === 'en-US' ? 'US' : 'UK'})`}
                      className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleMasteredVocab(w.id)}
                      title={isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                      className="rounded-lg p-1.5"
                    >
                      {isMastered ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 hover:text-indigo-500 dark:text-slate-600" />
                      )}
                    </button>
                  </div>
                </div>

                {w.exampleEn && (
                  <div className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {w.exampleEn}
                      </span>
                      <button
                        type="button"
                        onClick={() => speakEnglish(w.exampleEn, accent)}
                        className="shrink-0 text-slate-400 hover:text-indigo-600"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {w.exampleVi && (
                      <div className="mt-0.5 text-slate-500 dark:text-slate-400">{w.exampleVi}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: DAILY FLASHCARDS */}
      {studyTab === 'flashcards' && (
        <VocabFlashcards
          words={activeLesson.words}
          masteredIds={masteredVocabIds}
          accent={accent}
          onToggleMastered={onToggleMasteredVocab}
        />
      )}

      {/* TAB 3: DAILY TYPING REVIEW (RANDOM 3 MODES, NO MULTIPLE CHOICE) */}
      {studyTab === 'quiz' && (
        <VocabReviewSession
          key={activeLesson.day}
          words={activeLesson.words}
          format="mixed_random"
          useAiCloze={true}
          accent={accent}
          scopeLabel={`Ngày ${activeLesson.day}`}
          onBackToSetup={() => setStudyTab('list')}
        />
      )}
    </div>
  );
};
