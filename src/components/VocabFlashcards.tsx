import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import { VocabWord } from '../data/vocabulary';
import { speakEnglish } from '../lib/speech';

interface VocabFlashcardsProps {
  words: VocabWord[];
  masteredIds: string[];
  accent: 'en-US' | 'en-GB';
  onToggleMastered: (id: string) => void;
}

export const VocabFlashcards: React.FC<VocabFlashcardsProps> = ({
  words,
  masteredIds,
  accent,
  onToggleMastered,
}) => {
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [shuffled, setShuffled] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(() => {
    const base = onlyUnmastered ? words.filter((w) => !masteredIds.includes(w.id)) : words;
    if (!shuffled) return base;
    const copy = [...base];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [words, masteredIds, onlyUnmastered, shuffled]);

  useEffect(() => {
    setIndex(0);
    setFlipped(false);
  }, [onlyUnmastered, shuffled, words.length]);

  if (deck.length === 0) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/60 p-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
          Tuyệt vời! Bạn đã thuộc hết các từ trong bộ này!
        </h3>
        {onlyUnmastered && (
          <button
            type="button"
            onClick={() => setOnlyUnmastered(false)}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Ôn lại toàn bộ ({words.length} từ)
          </button>
        )}
      </div>
    );
  }

  const safeIdx = Math.min(index, deck.length - 1);
  const current = deck[safeIdx];
  const isMastered = masteredIds.includes(current.id);

  const goNext = () => {
    setFlipped(false);
    setIndex((prev) => (prev + 1) % deck.length);
  };

  const goPrev = () => {
    setFlipped(false);
    setIndex((prev) => (prev - 1 + deck.length) % deck.length);
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={onlyUnmastered}
            onChange={(e) => setOnlyUnmastered(e.target.checked)}
            className="rounded accent-indigo-600"
          />
          Chỉ ôn từ chưa thuộc
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShuffled((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              shuffled
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Xáo trộn
          </button>
          <span className="font-bold text-slate-500">
            {safeIdx + 1} / {deck.length}
          </span>
        </div>
      </div>

      {/* Interactive Card */}
      <div
        onClick={() => setFlipped((v) => !v)}
        className="flex min-h-[290px] cursor-pointer flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-md transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              {current.level}
            </span>
            <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {current.pos}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <RotateCw className="h-3.5 w-3.5" />
            {flipped ? 'Mặt sau (Nghĩa)' : 'Chạm để lật thẻ'}
          </span>
        </div>

        {!flipped ? (
          <div className="my-6 text-center">
            <div className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              {current.word}
            </div>
            <div className="mt-2 font-mono text-base text-indigo-600 dark:text-indigo-400">
              {current.ipa}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                speakEnglish(current.word, accent);
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/20 dark:text-indigo-300"
            >
              <Volume2 className="h-4 w-4" />
              Nghe phát âm ({accent === 'en-US' ? 'US' : 'UK'})
            </button>
          </div>
        ) : (
          <div className="my-4 space-y-4 text-center">
            <div>
              <div className="text-xs font-semibold uppercase text-slate-400">
                {current.word} {current.ipa}
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {current.meaning}
              </div>
            </div>
            {current.exampleEn && (
              <div className="rounded-2xl bg-slate-50 p-4 text-left dark:bg-slate-800/60">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {current.exampleEn}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {current.exampleVi}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakEnglish(current.exampleEn, accent);
                    }}
                    className="shrink-0 rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-100 dark:text-indigo-400 dark:hover:bg-slate-700"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMastered(current.id);
              if (!isMastered && deck.length > 1) {
                goNext();
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              isMastered
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-emerald-600 text-white hover:bg-emerald-700'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {isMastered ? 'Đã thuộc (Bỏ đánh dấu)' : 'Đánh dấu đã thuộc'}
          </button>
        </div>
      </div>

      {/* Navigation Arrows */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ChevronLeft className="h-4 w-4" />
          Thẻ trước
        </button>
        <button
          type="button"
          onClick={goNext}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Thẻ tiếp theo
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
