import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookOpenCheck, Search, Volume2 } from 'lucide-react';
import {
  FULL_IRREGULAR_VERBS,
  IRREGULAR_GROUP_META,
  IrregularGroupId,
} from '../data/irregularVerbs';
import { speakEnglish } from '../lib/speech';

type MainGroupFilter = 'all' | '1' | '2' | '3' | '4' | '5' | '6';
type SubGroup2Filter = 'all' | '2.1' | '2.2' | '2.3' | '2.4' | '2.5' | '2.6';

const GROUP_BADGE_COLORS: Record<string, string> = {
  '1': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  '2': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  '3': 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  '4': 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  '5': 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  '6': 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
};

export const IrregularVerbsSection: React.FC = () => {
  const [mainGroup, setMainGroup] = useState<MainGroupFilter>('all');
  const [subGroup2, setSubGroup2] = useState<SubGroup2Filter>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: FULL_IRREGULAR_VERBS.length };
    for (const v of FULL_IRREGULAR_VERBS) {
      map[v.mainGroup] = (map[v.mainGroup] || 0) + 1;
      map[v.group] = (map[v.group] || 0) + 1;
    }
    return map;
  }, []);

  const filteredVerbs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FULL_IRREGULAR_VERBS.filter((v) => {
      if (mainGroup !== 'all') {
        if (mainGroup === '2') {
          if (subGroup2 === 'all' && v.mainGroup !== '2') return false;
          if (subGroup2 !== 'all' && v.group !== subGroup2) return false;
        } else if (v.mainGroup !== mainGroup) {
          return false;
        }
      }
      if (!q) return true;
      return (
        v.v1.toLowerCase().includes(q) ||
        v.v2.toLowerCase().includes(q) ||
        v.v3.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q)
      );
    });
  }, [mainGroup, subGroup2, query]);

  const activeMetaCards = useMemo(() => {
    if (mainGroup === 'all') return IRREGULAR_GROUP_META;
    if (mainGroup === '2') {
      return subGroup2 === 'all'
        ? IRREGULAR_GROUP_META.filter((m) => m.mainGroup === '2')
        : IRREGULAR_GROUP_META.filter((m) => m.id === subGroup2);
    }
    return IRREGULAR_GROUP_META.filter((m) => m.mainGroup === mainGroup);
  }, [mainGroup, subGroup2]);

  const handleSelectMetaCard = (groupId: IrregularGroupId) => {
    if (groupId.startsWith('2.')) {
      setMainGroup('2');
      setSubGroup2(groupId as SubGroup2Filter);
    } else {
      setMainGroup(groupId as MainGroupFilter);
      setSubGroup2('all');
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro: V1, V2, V3 definition */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <BookOpenCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          Động Từ Bất Quy Tắc &amp; Quá Khứ Phân Từ ({FULL_IRREGULAR_VERBS.length} từ)
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/25">
            <div className="font-mono text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
              V1 — Nguyên mẫu
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Động từ nguyên thể (dùng ở Hiện tại đơn, Tương lai, sau to/trợ động từ).
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200/70 bg-amber-50/50 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25">
            <div className="font-mono text-sm font-extrabold text-amber-700 dark:text-amber-300">
              V2 — Quá khứ đơn
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Động từ cột 2, dùng cho câu khẳng định thì Quá khứ đơn (Past Simple).
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/25">
            <div className="font-mono text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
              V3 — Quá khứ phân từ (P.P)
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Động từ cột 3, dùng trong các thì Hoàn thành (have/has/had + V3) &amp; Câu bị động.
            </p>
          </div>
        </div>
      </div>

      {/* Group filter pills */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `Tất cả (${counts.all})` },
              { id: '1', label: `Nhóm 1: V1=V2=V3 (${counts['1'] || 0})` },
              { id: '2', label: `Nhóm 2: V2=V3 (${counts['2'] || 0})` },
              { id: '3', label: `Nhóm 3: 1i-2a-3u (${counts['3'] || 0})` },
              { id: '4', label: `Nhóm 4: -ow/-ew/-own (${counts['4'] || 0})` },
              { id: '5', label: `Nhóm 5: -ear/-ore/-orn (${counts['5'] || 0})` },
              { id: '6', label: `Nhóm 6: Còn lại (${counts['6'] || 0})` },
            ] as const
          ).map((g) => (
            <button
              key={g.id}
              onClick={() => {
                setMainGroup(g.id);
                setSubGroup2('all');
              }}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                mainGroup === g.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Sub-group filter when Group 2 is active */}
        {mainGroup === '2' && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-2.5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
            <span className="px-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              6 nhóm nhỏ của Nhóm 2:
            </span>
            {(
              [
                { id: 'all', label: `Cả Nhóm 2 (${counts['2'] || 0})` },
                { id: '2.1', label: `2.1 -ought/-aught (${counts['2.1'] || 0})` },
                { id: '2.2', label: `2.2 -ay → -aid (${counts['2.2'] || 0})` },
                { id: '2.3', label: `2.3 ee/oo rút gọn (${counts['2.3'] || 0})` },
                { id: '2.4', label: `2.4 -d → -t (${counts['2.4'] || 0})` },
                { id: '2.5', label: `2.5 -m/-n + t (${counts['2.5'] || 0})` },
                { id: '2.6', label: `2.6 V2=V3 khác (${counts['2.6'] || 0})` },
              ] as const
            ).map((sg) => (
              <button
                key={sg.id}
                onClick={() => setSubGroup2(sg.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  subGroup2 === sg.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                }`}
              >
                {sg.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Group Rules Summary Cards */}
      <div
        className={`grid grid-cols-1 gap-4 ${
          activeMetaCards.length > 1 ? 'md:grid-cols-2' : ''
        }`}
      >
        {activeMetaCards.map((meta) => (
          <div
            key={meta.id}
            className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{meta.title}</h3>
                <button
                  type="button"
                  onClick={() => handleSelectMetaCard(meta.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-0.5 text-[11px] font-bold transition hover:opacity-80 ${
                    GROUP_BADGE_COLORS[meta.mainGroup]
                  }`}
                >
                  {counts[meta.id] || 0} từ
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {meta.rule}
              </p>

              {meta.subRules && (
                <ul className="mt-2 space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  {meta.subRules.map((sr, i) => (
                    <li key={i}>• {sr}</li>
                  ))}
                </ul>
              )}

              {meta.exception && (
                <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                  <span>{meta.exception}</span>
                </div>
              )}
            </div>

            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-500 dark:bg-slate-800/70">
                  <tr>
                    <th className="px-2.5 py-1.5">V1</th>
                    <th className="px-2.5 py-1.5">V2</th>
                    <th className="px-2.5 py-1.5">V3</th>
                    <th className="px-2.5 py-1.5">Nghĩa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {meta.sampleVerbs.map(([v1, v2, v3, m]) => (
                    <tr key={v1}>
                      <td className="px-2.5 py-1.5 font-bold text-indigo-600 dark:text-indigo-400">
                        {v1}
                      </td>
                      <td className="px-2.5 py-1.5 font-medium">{v2}</td>
                      <td className="px-2.5 py-1.5 font-medium">{v3}</td>
                      <td className="px-2.5 py-1.5 text-slate-500 dark:text-slate-400">{m}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Search & Full Table of 360 Verbs */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tra nhanh trong 360 động từ (VD: bring, bought, mang, ăn...)"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="text-xs font-semibold text-slate-500">
            Đang hiển thị <strong className="text-indigo-600 dark:text-indigo-400">{filteredVerbs.length}</strong> / {FULL_IRREGULAR_VERBS.length} động từ
          </div>
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="w-12 px-3 py-3 text-center">STT</th>
                  <th className="px-3 py-3">Nguyên thể (V1)</th>
                  <th className="px-3 py-3">Quá khứ (V2)</th>
                  <th className="px-3 py-3">Quá khứ phân từ (V3)</th>
                  <th className="px-3 py-3">Nghĩa tiếng Việt</th>
                  <th className="px-3 py-3">Nhóm</th>
                  <th className="px-3 py-3 text-right">Nghe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm dark:divide-slate-800">
                {filteredVerbs.map((v) => (
                  <tr
                    key={`${v.stt}-${v.v1}-${v.v2}`}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-3 py-2.5 text-center text-xs text-slate-400">{v.stt}</td>
                    <td className="px-3 py-2.5 font-bold text-indigo-600 dark:text-indigo-400">
                      {v.v1}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {v.v2}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {v.v3}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{v.meaning}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          GROUP_BADGE_COLORS[v.mainGroup]
                        }`}
                      >
                        Nhóm {v.group}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          speakEnglish(
                            `${v.v1.split(' ')[0]}, ${v.v2.split('/')[0]}, ${v.v3.split('/')[0]}`
                          )
                        }
                        className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                        title="Nghe V1 - V2 - V3"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredVerbs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                      Không tìm thấy động từ phù hợp với &ldquo;{query}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
