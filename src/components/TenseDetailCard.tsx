import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Lightbulb,
  Sparkles,
  Volume2,
  AlertTriangle,
  MessageSquare,
  Play,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { speakEnglish } from '../lib/speech';
import { TenseInfo } from '../types';

export const TENSE_GROUP_STYLES: Record<
  TenseInfo['group'],
  { label: string; badge: string; lgActive: string }
> = {
  present: {
    label: 'Hiện tại (Present)',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
    lgActive:
      'lg:border-emerald-200 lg:bg-emerald-50/70 lg:shadow-sm lg:ring-1 lg:ring-indigo-500/20 lg:dark:border-emerald-800/60 lg:dark:bg-emerald-950/30',
  },
  past: {
    label: 'Quá khứ (Past)',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    lgActive:
      'lg:border-amber-200 lg:bg-amber-50/70 lg:shadow-sm lg:ring-1 lg:ring-indigo-500/20 lg:dark:border-amber-800/60 lg:dark:bg-amber-950/30',
  },
  future: {
    label: 'Tương lai (Future)',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
    lgActive:
      'lg:border-sky-200 lg:bg-sky-50/70 lg:shadow-sm lg:ring-1 lg:ring-indigo-500/20 lg:dark:border-sky-800/60 lg:dark:bg-sky-950/30',
  },
};

interface TenseDetailCardProps {
  tense: TenseInfo;
}

export const TenseDetailCard: React.FC<TenseDetailCardProps> = ({ tense }) => {
  const navigate = useNavigate();
  const { masteredTopics, toggleMasteredTopic, exerciseSets } = useApp();

  const linkedSets = useMemo(() => {
    if (!tense.linkedExerciseIds?.length) return [];
    return exerciseSets.filter((s) => tense.linkedExerciseIds?.includes(s.id));
  }, [tense, exerciseSets]);

  const handleGenerateForTopic = (topicName: string) => {
    navigate(`/generate?topic=${encodeURIComponent(topicName)}`);
  };

  return (
    <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      {/* Tense Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${
                TENSE_GROUP_STYLES[tense.group].badge
              }`}
            >
              {TENSE_GROUP_STYLES[tense.group].label}
            </span>
            {tense.isCore && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                <Star className="h-3 w-3 fill-current" />
                Thì trọng tâm
              </span>
            )}
          </div>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {tense.nameVi}{' '}
            <span className="font-medium text-indigo-600 dark:text-indigo-400">
              ({tense.nameEn})
            </span>
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {tense.definition || tense.shortDesc}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => toggleMasteredTopic(tense.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              masteredTopics.includes(tense.id)
                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {masteredTopics.includes(tense.id) ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
          </button>
          <button
            onClick={() => handleGenerateForTopic(`${tense.nameVi} (${tense.nameEn})`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:text-sm"
          >
            <Sparkles className="h-4 w-4" />
            Tạo đề AI thì này
          </button>
        </div>
      </div>

      {/* Linked ready-made practice sets */}
      {linkedSets.length > 0 && (
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/25">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Bài tập thực hành có sẵn cho thì này
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {linkedSets.map((s) => (
              <Link
                key={s.id}
                to={`/practice/${s.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-indigo-700 shadow-sm ring-1 ring-indigo-200 transition hover:bg-indigo-600 hover:text-white dark:bg-slate-900 dark:text-indigo-300 dark:ring-indigo-800"
              >
                <Play className="h-3.5 w-3.5" />
                {s.title} ({s.questions.length} câu)
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Section 1: Detailed 2-column Formulas (To be vs Verb) OR compact 3 cards */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          1. Cấu trúc &amp; Công thức chi tiết
        </h3>

        {tense.detailedFormulas && tense.detailedFormulas.length > 0 ? (
          <div className="mt-3 space-y-4">
            {tense.detailedFormulas.map((row, rIdx) => (
              <div
                key={rIdx}
                className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800"
              >
                <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                  {row.kind}
                </div>

                <div
                  className={`grid grid-cols-1 divide-y divide-slate-200 dark:divide-slate-800 ${
                    row.toBeFormula ? 'md:grid-cols-2 md:divide-x md:divide-y-0' : ''
                  }`}
                >
                  {row.toBeFormula && (
                    <div className="p-4">
                      <div className="text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                        Động từ &ldquo;to be&rdquo;
                      </div>
                      <div className="mt-1.5 rounded-xl bg-emerald-50/70 px-3 py-2 font-mono text-xs font-bold text-slate-900 dark:bg-emerald-950/30 dark:text-white">
                        {row.toBeFormula}
                      </div>
                      {row.toBeNotes && (
                        <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                          {row.toBeNotes.map((n, i) => (
                            <li key={i}>• {n}</li>
                          ))}
                        </ul>
                      )}
                      {row.toBeExamples && (
                        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                          {row.toBeExamples.map((ex, i) => (
                            <div key={i} className="flex items-start justify-between gap-2 text-xs">
                              <div>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {ex.en}
                                </span>
                                <span className="block text-slate-500">{ex.vi}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => speakEnglish(ex.en)}
                                className="shrink-0 rounded-lg p-1 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4">
                    <div className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                      {row.toBeFormula ? 'Động từ thường' : 'Công thức chuẩn'}
                    </div>
                    <div className="mt-1.5 rounded-xl bg-indigo-50/70 px-3 py-2 font-mono text-xs font-bold text-slate-900 dark:bg-indigo-950/30 dark:text-white">
                      {row.verbFormula}
                    </div>
                    {row.verbNotes && (
                      <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        {row.verbNotes.map((n, i) => (
                          <li key={i}>• {n}</li>
                        ))}
                      </ul>
                    )}
                    {row.verbExamples && (
                      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        {row.verbExamples.map((ex, i) => (
                          <div key={i} className="flex items-start justify-between gap-2 text-xs">
                            <div>
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {ex.en}
                              </span>
                              <span className="block text-slate-500">{ex.vi}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakEnglish(ex.en)}
                              className="shrink-0 rounded-lg p-1 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {row.warningNote && (
                  <div className="flex items-start gap-2 border-t border-rose-200/70 bg-rose-50/60 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span>{row.warningNote}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <div className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400">
                (+) Khẳng định
              </div>
              <div className="mt-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {tense.formulas.affirmative}
              </div>
            </div>
            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/50 p-4 dark:border-rose-900/50 dark:bg-rose-950/20">
              <div className="text-xs font-bold uppercase text-rose-600 dark:text-rose-400">
                (-) Phủ định
              </div>
              <div className="mt-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {tense.formulas.negative}
              </div>
            </div>
            <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <div className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                (?) Nghi vấn
              </div>
              <div className="mt-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-white">
                {tense.formulas.question}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Signal Words */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          2. Dấu hiệu nhận biết
        </h3>
        {tense.signalDetails ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {tense.signalDetails.map((sd, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{sd.word}</span>{' '}
                  {sd.ipa && <span className="font-mono text-slate-400">{sd.ipa}</span>}
                  <span className="ml-1.5 text-slate-600 dark:text-slate-300">— {sd.meaning}</span>
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(sd.word)}
                  className="rounded-md p-1 text-slate-400 hover:text-indigo-600"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {tense.signalWords.map((word, i) => (
            <span
              key={i}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {word}
            </span>
          ))}
        </div>
      </div>

      {/* Section 3: Analyzed Usages */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          3. Cách dùng &amp; Phân tích ví dụ
        </h3>
        {tense.analyzedUsages && tense.analyzedUsages.length > 0 ? (
          <div className="mt-3 space-y-3">
            {tense.analyzedUsages.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</div>
                <p className="mt-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300">
                  {item.exampleQuestion}
                </p>
                {item.options && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {item.options.map((opt, oi) => (
                      <span
                        key={oi}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          opt === item.correctAnswer
                            ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700'
                        }`}
                      >
                        {opt}
                      </span>
                    ))}
                  </div>
                )}
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <strong>Phân tích:</strong> {item.analysis}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
            {tense.usages.map((u, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{u}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Section 4: Dialogue */}
      {tense.dialogue && tense.dialogue.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-slate-400">
            <MessageSquare className="h-4 w-4" />
            4. Hội thoại / Tình huống thực tế
          </h3>
          <div className="mt-3 space-y-2">
            {tense.dialogue.map((line, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <span className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                    {line.speaker}
                  </span>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{line.en}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{line.vi}</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakEnglish(line.en)}
                  className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 p-2 text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 5: Examples */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          Ví dụ bổ sung (bấm loa để nghe phát âm)
        </h3>
        <div className="mt-3 space-y-2.5">
          {tense.examples.map((ex, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div>
                <p className="font-medium text-slate-900 dark:text-white">{ex.en}</p>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{ex.vi}</p>
              </div>
              <button
                onClick={() => speakEnglish(ex.en)}
                title="Nghe phát âm tiếng Anh"
                className="shrink-0 rounded-xl border border-slate-200 bg-white p-2 text-indigo-600 transition hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-400 dark:hover:bg-slate-800"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
        <div className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
          <Lightbulb className="h-4 w-4" />
          Mẹo ghi nhớ &amp; Lưu ý quan trọng
        </div>
        <ul className="mt-2 space-y-1.5 text-sm text-amber-900/90 dark:text-amber-200/90">
          {tense.tips.map((tip, i) => (
            <li key={i}>• {tip}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
