import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Lightbulb,
  Sparkles,
  Table2,
  Volume2,
  ListChecks,
  Layers,
  Play,
  Star,
  ChevronRight,
  AudioLines,
} from 'lucide-react';
import { ALL_TENSES, CORE_TENSES } from '../data/tenses';
import { GRAMMAR_TOPICS } from '../data/grammar';
import {
  ADD_ED_RULES,
  ADD_SES_RULES,
  FUTURE_COMPARISON,
  INDEFINITE_PRONOUNS,
  IRREGULAR_PLURAL_NOUNS,
  NOUN_GUIDE,
  PRONUNCIATION_ED,
  PRONUNCIATION_SES,
  SPECIAL_ED_PRONUNCIATIONS,
  SUBJECT_CONVERSION_RULES,
  TENSE_CONCEPTS,
  UNCHANGED_PLURAL_NOUNS,
} from '../data/foundations';
import { useApp } from '../context/AppContext';
import { speakEnglish } from '../lib/speech';
import { TenseDetailCard, TENSE_GROUP_STYLES } from '../components/TenseDetailCard';
import { IrregularVerbsSection } from '../components/IrregularVerbsSection';
import { PronunciationRulesSection } from '../components/PronunciationRulesSection';

type TabMode = 'tenses' | 'foundations' | 'pronunciation' | 'compare' | 'grammar' | 'irregular';
type TenseFilter = 'core' | 'all' | 'present' | 'past' | 'future';

export const KnowledgePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { masteredTopics } = useApp();

  const initialTab = searchParams.get('tab');
  const [tab, setTab] = useState<TabMode>(
    initialTab === 'pronunciation' ||
      initialTab === 'foundations' ||
      initialTab === 'compare' ||
      initialTab === 'grammar' ||
      initialTab === 'irregular'
      ? initialTab
      : 'tenses'
  );

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (
      qTab === 'pronunciation' ||
      qTab === 'foundations' ||
      qTab === 'compare' ||
      qTab === 'grammar' ||
      qTab === 'irregular' ||
      qTab === 'tenses'
    ) {
      setTab(qTab);
    }
  }, [searchParams]);
  const [groupFilter, setGroupFilter] = useState<TenseFilter>('core');
  const [selectedTenseId, setSelectedTenseId] = useState<string>(CORE_TENSES[0].id);

  const filteredTenses = useMemo(() => {
    if (groupFilter === 'core') return CORE_TENSES;
    if (groupFilter === 'all') return ALL_TENSES;
    return ALL_TENSES.filter((t) => t.group === groupFilter);
  }, [groupFilter]);

  const activeTense = useMemo(
    () => ALL_TENSES.find((t) => t.id === selectedTenseId) || CORE_TENSES[0],
    [selectedTenseId]
  );

  const handleSelectTense = (tenseId: string) => {
    // Trên mobile (< 1024px) điều hướng thẳng sang trang chi tiết thì; desktop giữ split-view
    if (window.matchMedia('(max-width: 1023px)').matches) {
      navigate(`/knowledge/tense/${tenseId}`);
    } else {
      setSelectedTenseId(tenseId);
    }
  };

  const masteredCoreCount = CORE_TENSES.filter((t) => masteredTopics.includes(t.id)).length;
  const masteredAllCount = ALL_TENSES.filter((t) => masteredTopics.includes(t.id)).length;

  const handleGenerateForTopic = (topicName: string) => {
    navigate(`/generate?topic=${encodeURIComponent(topicName)}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kho Kiến Thức Ngữ Pháp
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Trọn bộ 6 thì trọng tâm siêu chi tiết (Hiện tại đơn, Quá khứ đơn, Tương lai đơn, Tương lai gần, Hiện tại tiếp diễn, Hiện tại hoàn thành) + mở rộng 13 thì, Nền tảng &amp; Phát âm -s/-es.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-500/10 dark:text-indigo-300">
          <CheckCircle2 className="h-4 w-4" />
          Trọng tâm: {masteredCoreCount}/{CORE_TENSES.length} • Tổng: {masteredAllCount}/{ALL_TENSES.length}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'tenses', label: 'Các Thì Tiếng Anh', icon: BookOpen },
          { id: 'pronunciation', label: 'Trọng âm, Nối âm, Âm câm & Nuốt âm', icon: AudioLines },
          { id: 'irregular', label: 'Động Từ BQT & V3 (360 từ)', icon: ListChecks },
          { id: 'foundations', label: 'Nền Tảng & Phát Âm -s/-es, -ed', icon: Layers },
          { id: 'compare', label: 'Bảng So Sánh Nhanh', icon: Table2 },
          { id: 'grammar', label: 'Ngữ Pháp Mở Rộng', icon: Lightbulb },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as TabMode)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Tenses Interactive Explorer */}
      {tab === 'tenses' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column: Tense selector list */}
          <div className="space-y-3 lg:col-span-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'core', label: `6 Thì Trọng Tâm` },
                  { id: 'all', label: `Tất cả (${ALL_TENSES.length})` },
                  { id: 'present', label: 'Hiện tại' },
                  { id: 'past', label: 'Quá khứ' },
                  { id: 'future', label: 'Tương lai' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    setGroupFilter(f.id);
                    const nextList =
                      f.id === 'core'
                        ? CORE_TENSES
                        : f.id === 'all'
                          ? ALL_TENSES
                          : ALL_TENSES.filter((t) => t.group === f.id);
                    if (nextList.length && !nextList.some((t) => t.id === selectedTenseId)) {
                      setSelectedTenseId(nextList[0].id);
                    }
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    groupFilter === f.id
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredTenses.map((tense) => {
                const isSelected = tense.id === activeTense.id;
                const isMastered = masteredTopics.includes(tense.id);
                const style = TENSE_GROUP_STYLES[tense.group];
                return (
                  <button
                    key={tense.id}
                    onClick={() => handleSelectTense(tense.id)}
                    className={`w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 ${
                      isSelected ? style.lgActive : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${style.badge}`}
                          >
                            {tense.nameEn}
                          </span>
                          {tense.isCore && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                              <Star className="h-2.5 w-2.5 fill-current" />
                              Trọng tâm
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-semibold text-slate-900 dark:text-white">
                          {tense.nameVi}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isMastered ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 shrink-0 text-slate-300 dark:text-slate-700" />
                        )}
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 lg:hidden" />
                      </div>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {tense.shortDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column: Detailed card (chỉ hiện song song trên Desktop; Mobile mở trang chi tiết riêng) */}
          <div className="hidden lg:col-span-8 lg:block">
            <TenseDetailCard tense={activeTense} />
          </div>
        </div>
      )}

      {/* TAB 2: Foundations, Nouns, Indefinite Pronouns, s/es Rules & Pronunciation, Will vs Going to */}
      {tab === 'foundations' && (
        <div className="space-y-6">
          {/* 1. Thì vs Mốc thời gian & Ký hiệu từ loại */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              1. Khái niệm Thì vs Mốc thời gian &amp; Ký hiệu cơ bản
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                <div className="text-xs font-bold uppercase text-indigo-700 dark:text-indigo-300">
                  4 Thể (Thì)
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TENSE_CONCEPTS.aspects.map((a) => (
                    <span
                      key={a}
                      className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-200"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-sky-200/70 bg-sky-50/50 p-4 dark:border-sky-900/50 dark:bg-sky-950/20">
                <div className="text-xs font-bold uppercase text-sky-700 dark:text-sky-300">
                  3 Mốc thời gian
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TENSE_CONCEPTS.timelines.map((tl) => (
                    <span
                      key={tl}
                      className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-200"
                    >
                      {tl}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {TENSE_CONCEPTS.symbols.map((sym) => (
                <div
                  key={sym.code}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="font-mono text-base font-extrabold text-indigo-600 dark:text-indigo-400">
                    {sym.code}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-white">
                    {sym.name}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{sym.example}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TENSE_CONCEPTS.sentenceOrderNotes.map((n, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200 p-3.5 text-xs dark:border-slate-800"
                >
                  <div className="font-bold text-slate-900 dark:text-white">{n.label}</div>
                  <div className="mt-1 text-rose-600 line-through dark:text-rose-400">
                    ✗ {n.wrong}
                  </div>
                  <div className="mt-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    ✓ {n.right}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Đại từ bất định & Danh từ (Đếm được / Không đếm được) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                2. Các loại Đại từ bất định thông dụng
              </h2>
              <div className="mt-4 space-y-3">
                {INDEFINITE_PRONOUNS.map((g) => (
                  <div
                    key={g.group}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                      {g.group}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {g.words.map((w) => (
                        <span
                          key={w}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{g.note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                3. Danh từ (Noun): Đếm được &amp; Không đếm được
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {NOUN_GUIDE.definition}
              </p>

              <div className="mt-3 rounded-2xl bg-emerald-50/60 p-3.5 text-xs dark:bg-emerald-950/20">
                <div className="font-bold text-emerald-800 dark:text-emerald-300">
                  A. Danh từ đếm được (Countable Nouns)
                </div>
                <p className="mt-1 text-slate-700 dark:text-slate-300">• {NOUN_GUIDE.countable.singular}</p>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">• {NOUN_GUIDE.countable.plural}</p>
              </div>

              <div className="mt-3 rounded-2xl bg-amber-50/60 p-3.5 text-xs dark:bg-amber-950/20">
                <div className="font-bold text-amber-800 dark:text-amber-300">
                  B. Danh từ không đếm được (Uncountable Nouns)
                </div>
                <div className="mt-2 space-y-1.5 text-slate-700 dark:text-slate-300">
                  {NOUN_GUIDE.uncountableCategories.map((c) => (
                    <div key={c.title}>
                      <strong>{c.title}:</strong> {c.items}
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-amber-200/70 pt-2.5 dark:border-amber-900/50">
                  <div className="font-bold text-amber-900 dark:text-amber-200">
                    Cách định lượng (thêm đơn vị đo lường phía trước):
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {NOUN_GUIDE.quantifiers.map((q) => (
                      <span
                        key={q.en}
                        className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm dark:bg-slate-900 dark:text-slate-200"
                      >
                        <strong>{q.en}</strong> ({q.vi})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Quy tắc thêm -s/-es & Danh từ số nhiều bất quy tắc */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              4. Quy tắc thêm -s / -es (Danh từ số nhiều &amp; Chia động từ ngôi 3 số ít)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ghi nhớ: <strong>Nguyên âm</strong> gồm 5 chữ <code>a, e, i, o, u</code> •{' '}
              <strong>Phụ âm</strong> là các chữ cái còn lại. (Thêm s/es vào danh từ → số nhiều; thêm s/es vào động từ → đi với chủ ngữ số ít: <em>The boy plays sport / The boys play sport</em>).
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {ADD_SES_RULES.map((r) => (
                <div
                  key={r.title}
                  className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{r.title}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.examples.map((ex) => (
                      <span
                        key={ex}
                        className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-700"
                      >
                        {ex}
                      </span>
                    ))}
                  </div>
                  {r.note && (
                    <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                      💡 {r.note}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {/* Irregular & Unchanged plural nouns */}
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-slate-200 lg:col-span-7 dark:border-slate-800">
                <div className="bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  Danh từ số nhiều bất quy tắc
                </div>
                <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
                  {IRREGULAR_PLURAL_NOUNS.map((item) => (
                    <div
                      key={item.singular}
                      className="rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.singular} →{' '}
                        <span className="text-indigo-600 dark:text-indigo-400">{item.plural}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">{item.meaning}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 lg:col-span-5 dark:border-slate-800">
                <div className="bg-slate-50 px-4 py-2.5 text-xs font-bold uppercase text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  Danh từ số ít = số nhiều (không đổi)
                </div>
                <div className="divide-y divide-slate-100 p-2 dark:divide-slate-800">
                  {UNCHANGED_PLURAL_NOUNS.map((item) => (
                    <div
                      key={item.singular}
                      className="flex items-center justify-between px-2.5 py-2 text-xs"
                    >
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.singular} → {item.plural}
                      </span>
                      <span className="text-slate-500">{item.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 5. 3 Cách phát âm đuôi -s / -es */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  5. 3 Cách phát âm đuôi -s / -es chuẩn IPA
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Bấm biểu tượng loa cạnh từng từ để nghe phát âm trực tiếp.
                </p>
              </div>
              <Link
                to="/practice/22222222-2222-4222-8222-222222222202"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Play className="h-3.5 w-3.5" />
                Làm 30 câu trắc nghiệm phát âm -s/-es
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {PRONUNCIATION_SES.map((group) => (
                <div
                  key={group.sound}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl bg-indigo-600 px-3 py-1 font-mono text-base font-extrabold text-white">
                      {group.sound}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {group.rule}
                  </p>
                  <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    💡 {group.mnemonic}
                  </p>
                  <div className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                    {group.words.map((w) => (
                      <div
                        key={w.word}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-sm dark:bg-slate-900"
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white">{w.word}</span>{' '}
                          <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400">
                            {w.ipa}
                          </span>
                          <div className="text-[11px] text-slate-500">{w.meaning}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakEnglish(w.word)}
                          className="shrink-0 rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Quy tắc đổi chủ ngữ & 7. Phân biệt Tương lai đơn vs Tương lai gần */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                6. Đổi chủ ngữ từ Câu hỏi → Câu trả lời
              </h2>
              <div className="mt-3 space-y-2">
                {SUBJECT_CONVERSION_RULES.map((r, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {r.questionSubject}{' '}
                      <span className="text-indigo-600 dark:text-indigo-400">
                        → {r.answerSubject}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{r.example}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  7. Phân biệt Tương lai đơn (will) &amp; Tương lai gần (be going to)
                </h2>
                <Link
                  to="/practice/22222222-2222-4222-8222-222222222205"
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  <Play className="h-3 w-3" />
                  Làm bài tập phân biệt
                </Link>
              </div>
              <p className="mt-2 rounded-xl bg-sky-50/70 px-3 py-2 text-xs text-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
                <strong>Giống nhau:</strong> {FUTURE_COMPARISON.similarity}
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-2 pr-3">Tiêu chí</th>
                      <th className="px-3 py-2 text-indigo-600 dark:text-indigo-400">
                        Tương lai đơn (will)
                      </th>
                      <th className="pl-3 py-2 text-emerald-600 dark:text-emerald-400">
                        Tương lai gần (be going to)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {FUTURE_COMPARISON.rows.map((row) => (
                      <tr key={row.aspect}>
                        <td className="py-3 pr-3 font-bold text-slate-900 dark:text-white">
                          {row.aspect}
                        </td>
                        <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{row.will}</td>
                        <td className="pl-3 py-3 text-slate-600 dark:text-slate-300">
                          {row.goingTo}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 8. Quy tắc thêm -ed & 9. 3 Cách phát âm đuôi -ed + 20 Trường hợp đặc biệt */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              8. Quy tắc thêm đuôi -ed (Động từ có quy tắc V2 / V3)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ghi nhớ: <strong>Nguyên âm</strong> gồm 5 chữ <code>a, e, i, o, u</code> • <strong>Phụ âm</strong> là các chữ còn lại.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {ADD_ED_RULES.map((r) => (
                <div
                  key={r.title}
                  className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{r.title}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.examples.map((ex) => (
                      <span
                        key={ex}
                        className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-700"
                      >
                        {ex}
                      </span>
                    ))}
                  </div>
                  {r.note && (
                    <p className="mt-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                      💡 {r.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  9. 3 Cách phát âm đuôi -ed &amp; 20 Trường hợp đặc biệt
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Bấm vào từng từ để nghe phát âm chuẩn tiếng Anh.
                </p>
              </div>
              <Link
                to="/practice/22222222-2222-4222-8222-222222222206"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Play className="h-3.5 w-3.5" />
                Làm bài tập phát âm -ed (40 câu)
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {PRONUNCIATION_ED.map((group) => (
                <div
                  key={group.sound}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <span className="inline-block rounded-xl bg-indigo-600 px-3 py-1 font-mono text-base font-extrabold text-white">
                    {group.sound}
                  </span>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {group.rule}
                  </p>
                  <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    💡 {group.mnemonic}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {group.examples.map((word) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => speakEnglish(word)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700"
                      >
                        {word}
                        <Volume2 className="h-3 w-3 text-indigo-500" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* 20 Special -ed Pronunciations */}
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Các trường hợp ĐẶC BIỆT khi phát âm đuôi -ed (hay ra đề thi!)
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {SPECIAL_ED_PRONUNCIATIONS.map((item) => (
                  <div
                    key={`${item.word}-${item.ipa}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{item.word}</div>
                      <div className="font-mono text-[11px] text-rose-600 dark:text-rose-400">
                        {item.ipa}
                      </div>
                      <div className="text-[11px] text-slate-500">{item.meaning}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakEnglish(item.word.split(' ')[0])}
                      className="shrink-0 rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Quick Comparison Table */}
      {tab === 'compare' && (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Thì</th>
                  <th className="px-4 py-3.5">Công thức khẳng định</th>
                  <th className="px-4 py-3.5">Dấu hiệu tiêu biểu</th>
                  <th className="px-4 py-3.5">Ví dụ nhanh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ALL_TENSES.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                        {t.isCore && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                        {t.nameVi}
                      </div>
                      <div className="text-xs text-slate-500">{t.nameEn}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {t.formulas.affirmative}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {t.signalWords.slice(0, 4).join(', ')}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                      {t.examples[0]?.en}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Extra Core Grammar */}
      {tab === 'grammar' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {GRAMMAR_TOPICS.map((topic) => (
            <div
              key={topic.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {topic.category}
                    </span>
                    <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                      {topic.titleVi}{' '}
                      <span className="text-base font-normal text-slate-500">
                        ({topic.titleEn})
                      </span>
                    </h2>
                  </div>
                  <button
                    onClick={() => handleGenerateForTopic(`${topic.titleVi} (${topic.titleEn})`)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Luyện AI
                  </button>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{topic.summary}</p>

                <div className="mt-4 space-y-3">
                  {topic.rules.map((r, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {r.heading}
                      </div>
                      <div className="mt-1 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {r.formula}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{r.usage}</p>
                      <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/60 pt-2 dark:border-slate-700/60">
                        <div className="text-xs">
                          <span className="font-medium text-slate-900 dark:text-white">
                            {r.exampleEn}
                          </span>
                          <span className="block text-slate-500">{r.exampleVi}</span>
                        </div>
                        <button
                          onClick={() => speakEnglish(r.exampleEn)}
                          className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-100/70 dark:text-indigo-400 dark:hover:bg-slate-700"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-amber-50/70 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                {topic.tips.map((t, i) => (
                  <p key={i}>💡 {t}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: Irregular Verbs (6 nhóm + 360 từ đầy đủ) */}
      {tab === 'irregular' && <IrregularVerbsSection />}

      {/* TAB 6: Pronunciation Handbook (Trọng âm câu, 4 Quy tắc Nối âm, Âm câm, Nuốt âm) */}
      {tab === 'pronunciation' && <PronunciationRulesSection />}
    </div>
  );
};
