import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Trophy, Volume2, XCircle } from 'lucide-react';
import { VocabWord } from '../data/vocabulary';
import { speakEnglish } from '../lib/speech';

type QuizMode = 'en_to_vi' | 'vi_to_en' | 'listen_to_en';

interface VocabQuizProps {
  words: VocabWord[];
  accent: 'en-US' | 'en-GB';
}

interface QuizItem {
  target: VocabWord;
  options: VocabWord[];
}

function buildQuiz(words: VocabWord[], count = 10): QuizItem[] {
  if (words.length < 4) return [];
  const shuffled = [...words].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, Math.min(count, words.length));
  return picked.map((target) => {
    const distractors = words
      .filter((w) => w.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, options };
  });
}

export const VocabQuiz: React.FC<VocabQuizProps> = ({ words, accent }) => {
  const [mode, setMode] = useState<QuizMode>('en_to_vi');
  const [seed, setSeed] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const quizItems = useMemo(() => buildQuiz(words, 10), [words, seed]);

  const restart = (nextMode?: QuizMode) => {
    if (nextMode) setMode(nextMode);
    setSeed((s) => s + 1);
    setCurrentIdx(0);
    setSelectedId(null);
    setScore(0);
    setFinished(false);
  };

  if (words.length < 4) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Cần ít nhất 4 từ vựng trong chủ đề này để tạo bài kiểm tra trắc nghiệm.
      </div>
    );
  }

  if (finished) {
    const pct = Math.round((score / quizItems.length) * 100);
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
          <Trophy className="h-8 w-8" />
        </div>
        <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
          Hoàn thành kiểm tra!
        </h3>
        <div className="mt-2 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
          {score}/{quizItems.length} ({pct}%)
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {pct >= 80
            ? 'Xuất sắc! Bạn đã nhớ rất chắc nhóm từ này.'
            : 'Khá tốt! Lật lại Flashcard và thử thêm một lượt nhé.'}
        </p>
        <button
          type="button"
          onClick={() => restart()}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
        >
          <RotateCcw className="h-4 w-4" />
          Làm lượt mới (10 câu ngẫu nhiên)
        </button>
      </div>
    );
  }

  const item = quizItems[currentIdx];

  const handleChoose = (optId: string) => {
    if (selectedId) return;
    setSelectedId(optId);
    if (optId === item.target.id) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= quizItems.length) {
      setFinished(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedId(null);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {/* Mode selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'en_to_vi', label: 'Anh → Việt' },
              { id: 'vi_to_en', label: 'Việt → Anh' },
              { id: 'listen_to_en', label: 'Nghe → Chọn từ' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => restart(m.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                mode === m.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-bold text-slate-500">
          Câu {currentIdx + 1}/{quizItems.length} • Điểm: {score}
        </span>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          {mode === 'en_to_vi' && (
            <>
              <div className="text-xs font-semibold uppercase text-slate-400">
                Chọn nghĩa tiếng Việt đúng
              </div>
              <div className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                {item.target.word}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="font-mono text-sm text-indigo-600 dark:text-indigo-400">
                  {item.target.ipa}
                </span>
                <button
                  type="button"
                  onClick={() => speakEnglish(item.target.word, accent)}
                  className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            </>
          )}

          {mode === 'vi_to_en' && (
            <>
              <div className="text-xs font-semibold uppercase text-slate-400">
                Chọn từ tiếng Anh tương ứng
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                {item.target.meaning}
              </div>
              <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800">
                Từ loại: {item.target.pos}
              </span>
            </>
          )}

          {mode === 'listen_to_en' && (
            <>
              <div className="text-xs font-semibold uppercase text-slate-400">
                Bấm loa nghe phát âm và chọn đúng từ
              </div>
              <button
                type="button"
                onClick={() => speakEnglish(item.target.word, accent)}
                className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700"
              >
                <Volume2 className="h-5 w-5" />
                Nghe phát âm ({accent === 'en-US' ? 'US' : 'UK'})
              </button>
            </>
          )}
        </div>

        {/* Options */}
        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {item.options.map((opt) => {
            const isChosen = selectedId === opt.id;
            const isCorrect = opt.id === item.target.id;
            let cls =
              'border-slate-200 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-800/50';
            if (selectedId) {
              if (isCorrect) {
                cls =
                  'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200';
              } else if (isChosen) {
                cls =
                  'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-500/20 dark:text-rose-200';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(selectedId)}
                onClick={() => handleChoose(opt.id)}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3.5 text-left text-sm font-semibold transition ${cls}`}
              >
                <span>{mode === 'en_to_vi' ? opt.meaning : opt.word}</span>
                {selectedId && isCorrect && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {selectedId && isChosen && !isCorrect && (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Feedback & Next */}
        {selectedId && (
          <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <strong>
                {item.target.word} {item.target.ipa}
              </strong>{' '}
              — {item.target.meaning}
              {item.target.exampleEn && (
                <div className="mt-0.5 text-slate-500">{item.target.exampleEn}</div>
              )}
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="shrink-0 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
            >
              {currentIdx + 1 >= quizItems.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
