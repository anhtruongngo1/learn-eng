import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { ALL_TENSES } from '../data/tenses';
import { TenseDetailCard } from '../components/TenseDetailCard';

export const TenseDetailPage: React.FC = () => {
  const { tenseId } = useParams<{ tenseId: string }>();

  const currentIndex = ALL_TENSES.findIndex((t) => t.id === tenseId);
  const tense = currentIndex >= 0 ? ALL_TENSES[currentIndex] : null;
  const prevTense = currentIndex > 0 ? ALL_TENSES[currentIndex - 1] : null;
  const nextTense =
    currentIndex >= 0 && currentIndex < ALL_TENSES.length - 1 ? ALL_TENSES[currentIndex + 1] : null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [tenseId]);

  if (!tense) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold">Không tìm thấy thì này</h2>
        <p className="mt-1 text-sm text-slate-500">
          Đường dẫn không hợp lệ hoặc chủ điểm kiến thức không tồn tại.
        </p>
        <Link
          to="/knowledge"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại Kho Kiến Thức
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top back bar */}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/knowledge"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Danh sách các thì
        </Link>

        <span className="text-xs font-medium text-slate-400">
          {currentIndex + 1} / {ALL_TENSES.length}
        </span>
      </div>

      {/* Detail Content */}
      <TenseDetailCard tense={tense} />

      {/* Prev / Next Tense Navigation */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        {prevTense ? (
          <Link
            to={`/knowledge/tense/${prevTense.id}`}
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Thì trước</div>
              <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {prevTense.nameVi}
              </div>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextTense ? (
          <Link
            to={`/knowledge/tense/${nextTense.id}`}
            className="flex items-center justify-end gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-right transition hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Thì tiếp theo</div>
              <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {nextTense.nameVi}
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </Link>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
};
