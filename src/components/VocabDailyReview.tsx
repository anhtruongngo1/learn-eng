import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BrainCircuit,
  Calendar,
  CheckCircle2,
  FileText,
  Keyboard,
  Layers,
  Play,
  Sparkles,
} from 'lucide-react';
import { VocabWord } from '../data/vocabulary';
import { DailyVocabLesson } from '../lib/vocabDaily';
import { useApp } from '../context/AppContext';
import { VocabFlashcards } from './VocabFlashcards';
import {
  REVIEW_CHUNK_SIZE,
  ReviewTestFormat,
  VocabReviewSession,
} from './VocabReviewSession';

type ReviewModeChoice = ReviewTestFormat | 'flashcards';
type DayScopeType = 'single_or_pick' | 'all_learned';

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
  const { geminiSettings, isOnline } = useApp();

  const learnedLessons = useMemo(
    () => lessons.filter((l) => l.isStarted),
    [lessons]
  );

  // Bước 1: Chọn hình thức dò bài
  const [selectedFormat, setSelectedFormat] = useState<ReviewModeChoice>('multiple_choice');
  const [useAiCloze, setUseAiCloze] = useState<boolean>(true);

  // Bước 2: Chọn phạm vi ngày (từng ngày hoặc tổng tất cả các ngày)
  const [scopeType, setScopeType] = useState<DayScopeType>('all_learned');
  const [selectedDays, setSelectedDays] = useState<number[]>(() =>
    learnedLessons.map((l) => l.day)
  );
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);

  // Chuyển giữa màn hình Thiết lập (setup) và Đang dò bài (active)
  const [sessionActive, setSessionActive] = useState(false);

  const learnedDaysKey = useMemo(
    () => learnedLessons.map((l) => l.day).join(','),
    [learnedLessons]
  );

  // Đồng bộ danh sách ngày chọn khi người dùng học thêm ngày mới
  useEffect(() => {
    const allIds = learnedLessons.map((l) => l.day);
    if (scopeType === 'all_learned') {
      setSelectedDays(allIds);
      return;
    }
    const validSet = new Set(allIds);
    setSelectedDays((prev) => {
      const kept = prev.filter((d) => validSet.has(d));
      if (kept.length > 0) return kept;
      return allIds.length > 0 ? [allIds[allIds.length - 1]] : [];
    });
  }, [learnedDaysKey, scopeType]);

  const handleSelectScopeType = (nextScope: DayScopeType) => {
    setScopeType(nextScope);
    if (nextScope === 'all_learned') {
      setSelectedDays(learnedLessons.map((l) => l.day));
    } else if (learnedLessons.length > 0 && selectedDays.length === learnedLessons.length) {
      // Mặc định chọn ngày gần nhất khi chuyển sang "Kiểm tra từng ngày"
      setSelectedDays([learnedLessons[learnedLessons.length - 1].day]);
    }
  };

  const toggleDay = (day: number) => {
    setScopeType('single_or_pick');
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const selectRecent = (n: number) => {
    setScopeType('single_or_pick');
    setSelectedDays(learnedLessons.slice(-n).map((l) => l.day));
  };

  const effectiveDays = useMemo(
    () => (scopeType === 'all_learned' ? learnedLessons.map((l) => l.day) : selectedDays),
    [scopeType, learnedLessons, selectedDays]
  );

  const reviewWords = useMemo(() => {
    const daySet = new Set(effectiveDays);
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
  }, [learnedLessons, effectiveDays, onlyUnmastered, masteredVocabIds]);

  const partCount = Math.ceil(reviewWords.length / REVIEW_CHUNK_SIZE);

  const scopeLabel = useMemo(() => {
    if (scopeType === 'all_learned') {
      return `Tổng ${learnedLessons.length} ngày đã học`;
    }
    if (effectiveDays.length === 1) {
      return `Ngày ${effectiveDays[0]}`;
    }
    if (effectiveDays.length <= 4) {
      return `Ngày ${effectiveDays.join(', ')}`;
    }
    return `${effectiveDays.length} ngày đã chọn`;
  }, [scopeType, learnedLessons.length, effectiveDays]);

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
          Hãy bắt đầu học <strong>Ngày 1 (30 từ đầu tiên)</strong> và đánh dấu các từ đã thuộc hoặc hoàn thành ngày học. Sau đó tất cả những ngày đã học sẽ xuất hiện tại đây để bạn dò bài!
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

  // ===================== VIEW B: ĐANG LÀM BÀI DÒ =====================
  if (sessionActive) {
    if (selectedFormat === 'flashcards') {
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setSessionActive(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Đổi hình thức / Chọn lại ngày
            </button>
            <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              Flashcard dò nhanh • {scopeLabel} ({reviewWords.length} từ)
            </span>
          </div>
          <VocabFlashcards
            words={reviewWords}
            masteredIds={masteredVocabIds}
            accent={accent}
            onToggleMastered={onToggleMasteredVocab}
          />
        </div>
      );
    }

    return (
      <VocabReviewSession
        words={reviewWords}
        allVocabWords={allVocabWords}
        format={selectedFormat}
        useAiCloze={useAiCloze}
        accent={accent}
        scopeLabel={scopeLabel}
        onBackToSetup={() => setSessionActive(false)}
      />
    );
  }

  // ===================== VIEW A: THIẾT LẬP 2 BƯỚC DÒ BÀI =====================
  const formatCards: Array<{
    id: ReviewModeChoice;
    title: string;
    subtitle: string;
    badge?: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'multiple_choice',
      title: 'Trắc nghiệm 4 đáp án',
      subtitle: 'Hỗ trợ Anh → Việt, Việt → Anh và Nghe → Chọn từ.',
      icon: BrainCircuit,
    },
    {
      id: 'type_word',
      title: 'Điền từ (Việt → Anh)',
      subtitle: 'Hiển thị nghĩa tiếng Việt, bạn tự gõ từ vựng tiếng Anh tương ứng.',
      icon: Keyboard,
    },
    {
      id: 'context_cloze',
      title: 'Nâng cao: Điền từ vào câu tiếng Anh',
      subtitle:
        'Đọc câu tiếng Anh có ô trống _____, điền từ đúng ngữ cảnh. Tự sinh câu mới mỗi lượt, tránh trùng lặp.',
      badge: 'Nâng cao • Không trùng lặp',
      icon: FileText,
    },
    {
      id: 'flashcards',
      title: 'Flashcard dò nhanh',
      subtitle: 'Lật thẻ nhớ nghĩa, nghe phát âm và tự đánh dấu từ đã thuộc.',
      icon: Layers,
    },
  ];

  const hasAiKey = Boolean(geminiSettings.apiKey.trim());

  return (
    <div className="space-y-5">
      {/* STEP 1: CHỌN HÌNH THỨC DÒ BÀI */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-extrabold text-white">
            1
          </span>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
              Chọn hình thức dò bài
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chọn cách kiểm tra phù hợp với mục tiêu ôn tập của bạn.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {formatCards.map((card) => {
            const Icon = card.icon;
            const active = selectedFormat === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedFormat(card.id)}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-500/15'
                    : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800/40'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {card.title}
                    </span>
                    {card.badge && (
                      <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:bg-purple-500/25 dark:text-purple-200">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {card.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tùy chọn AI cho chế độ Nâng cao */}
        {selectedFormat === 'context_cloze' && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-purple-200 bg-purple-50/60 px-4 py-3 text-xs dark:border-purple-900/50 dark:bg-purple-950/25">
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-purple-900 dark:text-purple-200">
              <input
                type="checkbox"
                checked={useAiCloze}
                onChange={(e) => setUseAiCloze(e.target.checked)}
                className="rounded accent-purple-600"
              />
              <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-300" />
              Dùng Gemini AI đặt câu tiếng Anh mới hoàn toàn cho từng phần (tránh lặp câu cũ)
            </label>
            <span className="text-[11px] text-purple-700 dark:text-purple-300">
              {useAiCloze && hasAiKey && isOnline
                ? 'Sẵn sàng dùng Gemini AI'
                : 'Đang bật chế độ sinh đa mẫu Offline (tự tránh trùng)'}
            </span>
          </div>
        )}
      </div>

      {/* STEP 2: CHỌN NGÀY DÒ HOẶC TỔNG TẤT CẢ NGÀY ĐÃ HỌC */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-extrabold text-white">
              2
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                Chọn ngày muốn dò
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kiểm tra riêng từng ngày hoặc dò tổng hợp toàn bộ các ngày đã học.
              </p>
            </div>
          </div>

          {/* 2 nút chính: Kiểm tra từng ngày vs Tổng tất cả các ngày */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-bold dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleSelectScopeType('single_or_pick')}
              className={`rounded-lg px-3.5 py-2 transition ${
                scopeType === 'single_or_pick'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Kiểm tra từng ngày
            </button>
            <button
              type="button"
              onClick={() => handleSelectScopeType('all_learned')}
              className={`rounded-lg px-3.5 py-2 transition ${
                scopeType === 'all_learned'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              Tổng tất cả ({learnedLessons.length} ngày)
            </button>
          </div>
        </div>

        {/* Chọn nhanh + danh sách các ngày đã học */}
        <div className="mt-4 space-y-3">
          {scopeType === 'single_or_pick' && learnedLessons.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500">Chọn nhanh:</span>
              {learnedLessons.length >= 3 && (
                <button
                  type="button"
                  onClick={() => selectRecent(3)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  3 ngày gần nhất
                </button>
              )}
              {learnedLessons.length >= 7 && (
                <button
                  type="button"
                  onClick={() => selectRecent(7)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  7 ngày gần nhất
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedDays([])}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
              >
                Bỏ chọn hết
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {learnedLessons.map((l) => {
              const active = effectiveDays.includes(l.day);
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
        </div>

        {/* Bộ lọc phụ + Tóm tắt số câu / số phần 50 câu & Nút Bắt đầu */}
        <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="space-y-1.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={onlyUnmastered}
                onChange={(e) => setOnlyUnmastered(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              Chỉ dò các từ chưa thuộc trong những ngày đã chọn
            </label>

            <div className="text-xs text-slate-600 dark:text-slate-300">
              Tổng số từ sẽ dò:{' '}
              <strong className="text-sm text-indigo-600 dark:text-indigo-400">
                {reviewWords.length} từ
              </strong>
              {selectedFormat !== 'flashcards' && reviewWords.length > 0 && (
                <span>
                  {' '}
                  •{' '}
                  {partCount > 1 ? (
                    <>
                      Tự chia thành{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {partCount} phần ({REVIEW_CHUNK_SIZE} câu/phần)
                      </strong>
                    </>
                  ) : (
                    <>
                      <strong>1 phần ({reviewWords.length} câu)</strong>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={reviewWords.length === 0}
            onClick={() => setSessionActive(true)}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-current" />
            {reviewWords.length === 0
              ? 'Hãy chọn ngày có từ để dò'
              : selectedFormat === 'flashcards'
                ? `Mở Flashcard (${reviewWords.length} từ)`
                : partCount > 1
                  ? `Bắt đầu dò (${reviewWords.length} câu • ${partCount} phần)`
                  : `Bắt đầu dò (${reviewWords.length} câu)`}
          </button>
        </div>
      </div>
    </div>
  );
};
