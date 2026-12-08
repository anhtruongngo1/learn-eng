import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Plus,
  Sparkles,
  Search,
  Trash2,
  Edit3,
  BookMarked,
  Clock,
  CheckCircle2,
  FileUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ExercisesPage: React.FC = () => {
  const { exerciseSets, attempts, deleteExerciseSet } = useApp();
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'ai' | 'manual'>('all');

  const filteredSets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exerciseSets.filter((set) => {
      if (sourceFilter !== 'all' && set.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        set.title.toLowerCase().includes(q) ||
        set.topic.toLowerCase().includes(q) ||
        set.description.toLowerCase().includes(q) ||
        set.level.toLowerCase().includes(q)
      );
    });
  }, [exerciseSets, query, sourceFilter]);

  const bestScoreBySet = useMemo(() => {
    const map = new Map<string, { score: number; total: number }>();
    for (const att of attempts) {
      const prev = map.get(att.exerciseSetId);
      const pct = att.total > 0 ? att.score / att.total : 0;
      const prevPct = prev && prev.total > 0 ? prev.score / prev.total : -1;
      if (pct > prevPct) {
        map.set(att.exerciseSetId, { score: att.score, total: att.total });
      }
    }
    return map;
  }, [attempts]);

  const handleDelete = async (id: string, title: string) => {
    if (window.confirm(`Bạn có chắc muốn xóa bộ bài tập "${title}" không?`)) {
      await deleteExerciseSet(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kho Bài Tập Của Bạn
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tất cả bộ bài tập bạn tự nhập hoặc tạo bằng Gemini AI — có thể làm lại ngay cả khi ngoại tuyến (PWA Offline).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/generate?mode=file"
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
          >
            <FileUp className="h-4 w-4" />
            Import file (.docx, .pdf)
          </Link>
          <Link
            to="/create"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Plus className="h-4 w-4" />
            Nhập thủ công
          </Link>
          <Link
            to="/generate"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Sparkles className="h-4 w-4" />
            Tạo bằng Gemini AI
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề, chủ đề, trình độ (A2, B1...)..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <div className="flex gap-1.5">
          {(
            [
              { id: 'all', label: `Tất cả (${exerciseSets.length})` },
              {
                id: 'ai',
                label: `Gemini AI (${exerciseSets.filter((s) => s.source === 'ai').length})`,
              },
              {
                id: 'manual',
                label: `Tự nhập (${exerciseSets.filter((s) => s.source === 'manual').length})`,
              },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setSourceFilter(f.id)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                sourceFilter === f.id
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of sets */}
      {filteredSets.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <BookMarked className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            Chưa có bộ bài tập nào phù hợp
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Hãy tạo nhanh một bộ đề mới bằng Gemini AI hoặc tự nhập câu hỏi của riêng bạn.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSets.map((set) => {
            const best = bestScoreBySet.get(set.id);
            return (
              <div
                key={set.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                          set.source === 'ai'
                            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {set.source === 'ai' && <Sparkles className="h-3 w-3" />}
                        {set.source === 'ai' ? 'Gemini AI' : 'Tự nhập'}
                      </span>
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                        {set.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link
                        to={`/create?edit=${set.id}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                        title="Chỉnh sửa"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(set.id, set.title)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        title="Xóa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {set.title}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {set.topic}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {set.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="mb-3 flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {set.questions.length} câu hỏi
                    </span>
                    {best && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cao nhất: {best.score}/{best.total}
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/practice/${set.id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Play className="h-4 w-4" />
                    Bắt đầu làm bài
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
