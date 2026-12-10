import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Trophy, Volume2, XCircle } from 'lucide-react';
import { VocabWord } from '../data/vocabulary';
import { speakEnglish } from '../lib/speech';

type QuizMode = 'en_to_vi' | 'vi_to_en' | 'listen_to_en';

interface VocabQuizProps {
  words: VocabWord[];
  accent: 'en-US' | 'en-GB';
  /** Kho từ bổ sung để lấy phương án nhiễu khi tập từ dò < 4 từ */
  distractorPool?: VocabWord[];
  /** Số câu mặc định (0 = tất cả) */
  defaultCount?: number;
}

interface QuizItem {
  target: VocabWord;
  options: VocabWord[];
}

function buildQuiz(
  words: VocabWord[],
  distractorPool: VocabWord[],
  count: number
): QuizItem[] {
  const pool = distractorPool.length >= 4 ? distractorPool : words;
  if (words.length === 0 || pool.length < 4) return [];

  const shuffled = [...words].sort(() => Math.random() - 0.5);
  const limit = count <= 0 ? shuffled.length : Math.min(count, shuffled.length);
  const picked = shuffled.slice(0, limit);

  return picked.map((target) => {
    const distractors = pool
      .filter((w) => w.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors].sort(() => Math.random() - 0.5);
    return { target, options };
  });
}

export const VocabQuiz: React.FC<VocabQuizProps> = ({
  words,
  accent,
  distractorPool,
  defaultCount = 10,
}) => {
  const [mode, setMode] = useState<QuizMode>('en_to_vi');
  const [questionCount, setQuestionCount] = useState<number>(defaultCount);
  const [activeWords, setActiveWords] = useState<VocabWord[]>(words);
  const [seed, setSeed] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabWord[]>([]);
  const [finished, setFinished] = useState(false);

  const wordsSignature = useMemo(() => words.map((w) => w.id).join(','), [words]);

  useEffect(() => {
    setActiveWords(words);
    setSeed((s) => s + 1);
    setCurrentIdx(0);
    setSelectedId(null);
    setScore(0);
    setWrongWords([]);
    setFinished(false);
  }, [wordsSignature]);

  const effectivePool = distractorPool && distractorPool.length >= 4 ? distractorPool : words;

  const quizItems = useMemo(
    () => buildQuiz(activeWords, effectivePool, questionCount),
    [activeWords, effectivePool, questionCount, seed]
  );

  const restart = (opts?: {
    nextMode?: QuizMode;
    nextCount?: number;
    nextWords?: VocabWord[];
  }) => {
    if (opts?.nextMode) setMode(opts.nextMode);
    if (opts?.nextCount !== undefined) setQuestionCount(opts.nextCount);
    if (opts?.nextWords) setActiveWords(opts.nextWords);
    setSeed((s) => s + 1);
    setCurrentIdx(0);
    setSelectedId(null);
    setScore(0);
    setWrongWords([]);
    setFinished(false);
  };

  if (words.length === 0 || effectivePool.length < 4) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Cần ít nhất 4 từ vựng để tạo bài kiểm tra trắc nghiệm.
      </div>
    );
  }

  if (finished) {
    const pct = quizItems.length > 0 ? Math.round((score / quizItems.length) * 100) : 0;
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
            <Trophy className="h-8 w-8" />
          </div>
          <h3 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
            Hoàn thành dò từ vựng!
          </h3>
          <div className="mt-2 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {score}/{quizItems.length} ({pct}%)
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {pct === 100
              ? 'Hoàn hảo 100%! Bạn đã thuộc làu toàn bộ nhóm từ này.'
              : pct >= 80
                ? 'Xuất sắc! Bạn đã nhớ rất chắc nhóm từ này.'
                : 'Khá tốt! Hãy dò lại các từ làm sai bên dưới để nhớ lâu hơn nhé.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {wrongWords.length > 0 && (
              <button
                type="button"
                onClick={() => restart({ nextWords: wrongWords, nextCount: 0 })}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700"
              >
                <RotateCcw className="h-4 w-4" />
                Dò lại {wrongWords.length} từ làm sai
              </button>
            )}
            <button
              type="button"
              onClick={() => restart({ nextWords: words })}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              <RotateCcw className="h-4 w-4" />
              Làm lượt mới ({questionCount <= 0 ? `Tất cả ${words.length}` : Math.min(questionCount, words.length)} câu)
            </button>
          </div>
        </div>

        {/* Review wrong words */}
        {wrongWords.length > 0 && (
          <div className="rounded-3xl border border-rose-200 bg-white p-5 shadow-sm dark:border-rose-900/50 dark:bg-slate-900">
            <h4 className="text-sm font-bold text-rose-700 dark:text-rose-400">
              Danh sách {wrongWords.length} từ cần ôn lại:
            </h4>
            <div className="mt-3 space-y-2">
              {wrongWords.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between gap-2 rounded-2xl bg-rose-50/70 px-3.5 py-2.5 text-xs dark:bg-rose-950/30"
                >
                  <div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {w.word}
                    </span>{' '}
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">{w.ipa}</span>
                    <div className="mt-0.5 font-medium text-emerald-700 dark:text-emerald-400">
                      {w.meaning}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakEnglish(w.word, accent)}
                    className="rounded-lg p-2 text-indigo-600 hover:bg-white dark:text-indigo-400 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const item = quizItems[currentIdx];
  if (!item) return null;

  const handleChoose = (optId: string) => {
    if (selectedId) return;
    setSelectedId(optId);
    if (optId === item.target.id) {
      setScore((s) => s + 1);
    } else {
      setWrongWords((prev) =>
        prev.some((w) => w.id === item.target.id) ? prev : [...prev, item.target]
      );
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

  const countOptions = [
    { value: 10, label: '10 câu' },
    { value: 20, label: '20 câu' },
    { value: 30, label: '30 câu' },
    { value: 0, label: `Tất cả (${words.length})` },
  ].filter((opt) => opt.value === 0 || opt.value < words.length);

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {/* Mode & count selector */}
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
              onClick={() => restart({ nextMode: m.id })}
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

        <div className="flex items-center gap-2">
          {countOptions.length > 1 && (
            <select
              value={questionCount}
              onChange={(e) => restart({ nextCount: Number(e.target.value), nextWords: words })}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {countOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
          <span className="text-xs font-bold text-slate-500">
            Câu {currentIdx + 1}/{quizItems.length} • Điểm: {score}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all"
          style={{ width: `${((currentIdx + (selectedId ? 1 : 0)) / quizItems.length) * 100}%` }}
        />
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
