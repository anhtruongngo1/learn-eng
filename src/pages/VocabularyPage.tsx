import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookA,
  Calendar,
  CheckCircle2,
  Circle,
  ChevronRight,
  Layers,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  BrainCircuit,
  AlertCircle,
} from 'lucide-react';
import { VOCAB_GOAL_TOTAL, VOCAB_TOPICS, VocabWord } from '../data/vocabulary';
import { useApp } from '../context/AppContext';
import { speakEnglish } from '../lib/speech';
import { generateVocabWithGemini } from '../lib/gemini';
import { buildDailyVocabLessons, DAILY_VOCAB_SIZE } from '../lib/vocabDaily';
import { CefrLevel } from '../types';
import { VocabFlashcards } from '../components/VocabFlashcards';
import { VocabQuiz } from '../components/VocabQuiz';
import { VocabDailyStudy } from '../components/VocabDailyStudy';
import { VocabDailyReview } from '../components/VocabDailyReview';

type StudyTab = 'list' | 'flashcards' | 'quiz';
type OverviewMode = 'topics' | 'daily' | 'review';

export const VocabularyPage: React.FC = () => {
  const { topicId } = useParams<{ topicId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    allVocabWords,
    masteredVocabIds,
    completedVocabDays,
    toggleMasteredVocab,
    markVocabWordsMastered,
    toggleCompletedVocabDay,
    addVocabWords,
    deleteCustomVocabWord,
    geminiSettings,
    activeGeminiModel,
    isOnline,
  } = useApp();

  const initialMode = searchParams.get('mode');
  const [overviewMode, setOverviewMode] = useState<OverviewMode>(
    initialMode === 'daily' || initialMode === 'review' ? initialMode : 'topics'
  );

  const changeOverviewMode = (next: OverviewMode) => {
    setOverviewMode(next);
    if (next === 'topics') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ mode: next }, { replace: true });
    }
  };

  const dailyLessons = useMemo(
    () => buildDailyVocabLessons(allVocabWords, masteredVocabIds, completedVocabDays, DAILY_VOCAB_SIZE),
    [allVocabWords, masteredVocabIds, completedVocabDays]
  );

  const completedDaysCount = useMemo(
    () => dailyLessons.filter((l) => l.isCompleted).length,
    [dailyLessons]
  );

  const learnedDaysCount = useMemo(
    () => dailyLessons.filter((l) => l.isStarted).length,
    [dailyLessons]
  );

  const nextDailyLessonNum = useMemo(() => {
    const firstIncomplete = dailyLessons.find((l) => !l.isCompleted);
    return firstIncomplete ? firstIncomplete.day : dailyLessons.length || 1;
  }, [dailyLessons]);

  const [accent, setAccent] = useState<'en-US' | 'en-GB'>('en-US');
  const [globalSearch, setGlobalSearch] = useState('');

  // Inside-topic state
  const [studyTab, setStudyTab] = useState<StudyTab>('list');
  const [levelFilter, setLevelFilter] = useState<'all' | CefrLevel>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unmastered' | 'mastered'>('all');
  const [topicSearch, setTopicSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(40);

  React.useEffect(() => {
    setVisibleLimit(40);
  }, [topicId, levelFilter, statusFilter, topicSearch]);

  // Gemini expansion state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Manual add modal
  const [showAddForm, setShowAddForm] = useState(false);
  const [newWord, setNewWord] = useState('');
  const [newIpa, setNewIpa] = useState('');
  const [newPos, setNewPos] = useState('n');
  const [newLevel, setNewLevel] = useState<CefrLevel>('B1');
  const [newMeaning, setNewMeaning] = useState('');
  const [newExEn, setNewExEn] = useState('');
  const [newExVi, setNewExVi] = useState('');

  const activeTopic = useMemo(
    () => (topicId ? VOCAB_TOPICS.find((t) => t.id === topicId) || null : null),
    [topicId]
  );

  const wordsByTopic = useMemo(() => {
    const map = new Map<string, VocabWord[]>();
    for (const t of VOCAB_TOPICS) map.set(t.id, []);
    for (const w of allVocabWords) {
      const list = map.get(w.topicId);
      if (list) list.push(w);
    }
    return map;
  }, [allVocabWords]);

  const activeTopicWords = useMemo(
    () => (activeTopic ? wordsByTopic.get(activeTopic.id) || [] : []),
    [activeTopic, wordsByTopic]
  );

  const filteredTopicWords = useMemo(() => {
    const q = topicSearch.trim().toLowerCase();
    return activeTopicWords.filter((w) => {
      if (levelFilter !== 'all' && w.level !== levelFilter) return false;
      const isMastered = masteredVocabIds.includes(w.id);
      if (statusFilter === 'mastered' && !isMastered) return false;
      if (statusFilter === 'unmastered' && isMastered) return false;
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.exampleEn.toLowerCase().includes(q)
      );
    });
  }, [activeTopicWords, levelFilter, statusFilter, topicSearch, masteredVocabIds]);

  const globalSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return allVocabWords
      .filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.meaning.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [allVocabWords, globalSearch]);

  const totalMastered = masteredVocabIds.length;
  const totalLoaded = allVocabWords.length;

  const handleExpandWithAi = async () => {
    if (!activeTopic) return;
    if (!isOnline) {
      setAiMessage({ ok: false, text: 'Cần kết nối mạng để nạp thêm từ bằng Gemini AI.' });
      return;
    }
    if (!geminiSettings.apiKey.trim()) {
      setAiMessage({
        ok: false,
        text: 'Bạn chưa nhập Gemini API Key. Hãy vào mục Cài đặt để thêm key trước.',
      });
      return;
    }

    setAiLoading(true);
    setAiMessage(null);
    try {
      const added = await generateVocabWithGemini({
        apiKey: geminiSettings.apiKey,
        model: activeGeminiModel,
        topicId: activeTopic.id,
        topicName: `${activeTopic.nameVi} (${activeTopic.nameEn})`,
        count: 20,
        level: 'mixed',
        existingWords: activeTopicWords.map((w) => w.word),
      });
      addVocabWords(added);
      setAiMessage({
        ok: true,
        text: `Đã nạp thành công +${added.length} từ mới chuẩn 3000 từ vào chủ đề "${activeTopic.nameVi}"!`,
      });
    } catch (err) {
      setAiMessage({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể tạo thêm từ vựng.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddManualWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTopic || !newWord.trim() || !newMeaning.trim()) return;
    addVocabWords([
      {
        id: `vocab-manual-${activeTopic.id}-${Date.now()}`,
        topicId: activeTopic.id,
        word: newWord.trim(),
        ipa: newIpa.trim() || `/${newWord.trim()}/`,
        pos: newPos,
        level: newLevel,
        meaning: newMeaning.trim(),
        exampleEn: newExEn.trim(),
        exampleVi: newExVi.trim(),
        source: 'manual',
      },
    ]);
    setNewWord('');
    setNewIpa('');
    setNewMeaning('');
    setNewExEn('');
    setNewExVi('');
    setShowAddForm(false);
  };

  const handlePracticeContextWithAi = () => {
    if (!activeTopic) return;
    const sample = activeTopicWords
      .slice(0, 12)
      .map((w) => w.word)
      .join(', ');
    navigate(
      `/generate?topic=${encodeURIComponent(
        `Từ vựng chủ đề ${activeTopic.nameVi} (${sample})`
      )}`
    );
  };

  // ===================== VIEW 1: OVERVIEW OF 15 TOPICS (3000 WORDS ROADMAP) =====================
  if (!activeTopic) {
    return (
      <div className="space-y-6">
        {/* Hero Progress Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-sky-600 p-6 text-white shadow-lg shadow-indigo-500/20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                <BookA className="h-3.5 w-3.5 text-amber-300" />
                Lộ trình 3.000 Từ Thông Dụng (15 Chủ Đề)
              </span>
              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight">
                Học Từ Vựng Theo Chủ Đề
              </h1>
              <p className="mt-1 text-sm text-indigo-100">
                Nạp sẵn {totalLoaded} từ cốt lõi (đầy đủ IPA, ví dụ song ngữ, phát âm US/UK) — học theo từng chủ đề hoặc theo lộ trình {DAILY_VOCAB_SIZE} từ/ngày cho đến khi chinh phục đủ {VOCAB_GOAL_TOTAL.toLocaleString('vi-VN')} từ.
              </p>
              <div className="mt-3.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => changeOverviewMode('daily')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-indigo-700 shadow-sm hover:bg-indigo-50"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Học Ngày {nextDailyLessonNum} ({DAILY_VOCAB_SIZE} từ)
                </button>
                <button
                  type="button"
                  onClick={() => changeOverviewMode('review')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur hover:bg-white/25"
                >
                  <BrainCircuit className="h-3.5 w-3.5 text-amber-300" />
                  Dò lại ngày đã học ({learnedDaysCount})
                </button>
              </div>
            </div>
            <div className="flex shrink-0 flex-col gap-2 rounded-2xl bg-white/15 p-4 text-xs backdrop-blur sm:min-w-[220px]">
              <div className="flex justify-between">
                <span className="text-indigo-100">Đã thuộc:</span>
                <strong className="text-base text-white">
                  {totalMastered} / {VOCAB_GOAL_TOTAL.toLocaleString('vi-VN')}
                </strong>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-emerald-300"
                  style={{
                    width: `${Math.min(100, Math.max(2, (totalMastered / VOCAB_GOAL_TOTAL) * 100))}%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-indigo-100">
                <span>Lộ trình ngày:</span>
                <strong>
                  {completedDaysCount}/{dailyLessons.length} ngày
                </strong>
              </div>
              <div className="text-[11px] text-indigo-100">
                Kho hiện có: <strong>{totalLoaded}</strong> từ (học offline PWA)
              </div>
            </div>
          </div>
        </div>

        {/* Mode Switcher Tabs + Accent Switch */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => changeOverviewMode('topics')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                overviewMode === 'topics'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <BookA className="h-4 w-4" />
              Theo 15 chủ đề
            </button>
            <button
              type="button"
              onClick={() => changeOverviewMode('daily')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                overviewMode === 'daily'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Calendar className="h-4 w-4" />
              Học mỗi ngày ({DAILY_VOCAB_SIZE} từ)
            </button>
            <button
              type="button"
              onClick={() => changeOverviewMode('review')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                overviewMode === 'review'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <BrainCircuit className="h-4 w-4" />
              Dò lại ngày đã học
              {learnedDaysCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    overviewMode === 'review'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                  }`}
                >
                  {learnedDaysCount}
                </span>
              )}
            </button>
          </div>

          <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setAccent('en-US')}
              className={`rounded-lg px-3 py-1.5 transition ${
                accent === 'en-US'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇺🇸 Giọng Mỹ (US)
            </button>
            <button
              type="button"
              onClick={() => setAccent('en-GB')}
              className={`rounded-lg px-3 py-1.5 transition ${
                accent === 'en-GB'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              🇬🇧 Giọng Anh (UK)
            </button>
          </div>
        </div>

        {/* MODE 2: DAILY STUDY (30 WORDS/DAY) */}
        {overviewMode === 'daily' && (
          <VocabDailyStudy
            lessons={dailyLessons}
            allVocabWords={allVocabWords}
            masteredVocabIds={masteredVocabIds}
            accent={accent}
            onToggleMasteredVocab={toggleMasteredVocab}
            onMarkWordsMastered={markVocabWordsMastered}
            onToggleCompletedDay={toggleCompletedVocabDay}
            onOpenReview={() => changeOverviewMode('review')}
          />
        )}

        {/* MODE 3: REVIEW LEARNED DAYS */}
        {overviewMode === 'review' && (
          <VocabDailyReview
            lessons={dailyLessons}
            allVocabWords={allVocabWords}
            masteredVocabIds={masteredVocabIds}
            accent={accent}
            onToggleMasteredVocab={toggleMasteredVocab}
            onStartDailyStudy={() => changeOverviewMode('daily')}
          />
        )}

        {/* MODE 1: EXISTING 15 TOPICS + GLOBAL SEARCH */}
        {overviewMode === 'topics' && (
          <>
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Tra nhanh từ vựng trong tất cả 15 chủ đề..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

        {/* Global Search Results */}
        {globalSearch.trim() ? (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-slate-500">
              Tìm thấy {globalSearchResults.length} từ phù hợp với &ldquo;{globalSearch}&rdquo;
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {globalSearchResults.map((w) => {
                const isMastered = masteredVocabIds.includes(w.id);
                const topicMeta = VOCAB_TOPICS.find((t) => t.id === w.topicId);
                return (
                  <div
                    key={w.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-bold text-slate-900 dark:text-white">
                            {w.word}
                          </span>
                          <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                            {w.ipa}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800">
                            {w.pos} • {w.level}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                          {w.meaning}
                        </div>
                        {topicMeta && (
                          <Link
                            to={`/vocabulary/${topicMeta.id}`}
                            className="mt-1 inline-block text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                          >
                            {topicMeta.emoji} {topicMeta.nameVi} →
                          </Link>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakEnglish(w.word, accent)}
                          className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMasteredVocab(w.id)}
                          className="rounded-lg p-1.5"
                          title="Đánh dấu đã thuộc"
                        >
                          {isMastered ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* 15 Topics Grid */
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {VOCAB_TOPICS.map((topic) => {
              const list = wordsByTopic.get(topic.id) || [];
              const masteredCount = list.filter((w) => masteredVocabIds.includes(w.id)).length;
              const pct = list.length > 0 ? Math.round((masteredCount / list.length) * 100) : 0;

              return (
                <Link
                  key={topic.id}
                  to={`/vocabulary/${topic.id}`}
                  className="group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-2xl dark:bg-slate-800">
                        {topic.emoji}
                      </span>
                      <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {list.length} / {topic.targetCount} từ
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                      {topic.nameVi}
                    </h3>
                    <div className="text-xs font-medium text-slate-400">{topic.nameEn}</div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {topic.description}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        Đã thuộc: {masteredCount}/{list.length}
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 dark:text-indigo-400">
                        Học ngay
                        <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
          </>
        )}
      </div>
    );
  }

  // ===================== VIEW 2: INSIDE A SPECIFIC TOPIC =====================
  const topicMasteredCount = activeTopicWords.filter((w) => masteredVocabIds.includes(w.id)).length;

  return (
    <div className="space-y-5">
      {/* Top Back Bar & Accent */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/vocabulary"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Tất cả 15 chủ đề
        </Link>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setAccent('en-US')}
            className={`rounded-lg px-2.5 py-1 ${
              accent === 'en-US' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            US
          </button>
          <button
            type="button"
            onClick={() => setAccent('en-GB')}
            className={`rounded-lg px-2.5 py-1 ${
              accent === 'en-GB' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            UK
          </button>
        </div>
      </div>

      {/* Topic Header Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-2xl dark:bg-indigo-500/15">
              {activeTopic.emoji}
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl dark:text-white">
                {activeTopic.nameVi}{' '}
                <span className="text-base font-medium text-indigo-600 dark:text-indigo-400">
                  ({activeTopic.nameEn})
                </span>
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Hiện có <strong>{activeTopicWords.length}</strong> / mục tiêu {activeTopic.targetCount} từ • Đã thuộc{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {topicMasteredCount}
                </strong>{' '}
                từ
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleExpandWithAi}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 disabled:opacity-60"
            >
              {aiLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {aiLoading ? 'Đang nạp +20 từ...' : 'Nạp thêm +20 từ bằng Gemini AI'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-4 w-4" />
              Tự thêm từ
            </button>
            <button
              type="button"
              onClick={handlePracticeContextWithAi}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <BrainCircuit className="h-4 w-4" />
              Tạo bài tập ngữ cảnh AI
            </button>
          </div>
        </div>

        {aiMessage && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-2xl p-3 text-xs font-medium ${
              aiMessage.ok
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
            }`}
          >
            {aiMessage.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{aiMessage.text}</span>
          </div>
        )}

        {/* Manual Add Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddManualWord}
            className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3 dark:border-slate-700 dark:bg-slate-800/50"
          >
            <input
              type="text"
              required
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Từ tiếng Anh *"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newIpa}
              onChange={(e) => setNewIpa(e.target.value)}
              placeholder="Phiên âm IPA (VD: /ˈhæb.ɪt/)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="flex gap-2">
              <select
                value={newPos}
                onChange={(e) => setNewPos(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="n">n (Danh từ)</option>
                <option value="v">v (Động từ)</option>
                <option value="adj">adj (Tính từ)</option>
                <option value="adv">adv (Trạng từ)</option>
                <option value="phr">phr (Cụm từ)</option>
              </select>
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as CefrLevel)}
                className="w-20 rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                {(['A1', 'A2', 'B1', 'B2', 'C1'] as CefrLevel[]).map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              value={newMeaning}
              onChange={(e) => setNewMeaning(e.target.value)}
              placeholder="Nghĩa tiếng Việt *"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 sm:col-span-3 dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newExEn}
              onChange={(e) => setNewExEn(e.target.value)}
              placeholder="Câu ví dụ tiếng Anh (tùy chọn)"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 sm:col-span-2 dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={newExVi}
              onChange={(e) => setNewExVi(e.target.value)}
              placeholder="Dịch câu ví dụ"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="flex justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Lưu từ vựng
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Study Mode Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'list', label: `Danh sách (${activeTopicWords.length})`, icon: BookA },
          { id: 'flashcards', label: 'Học Flashcard', icon: Layers },
          { id: 'quiz', label: 'Kiểm tra nhanh (Quiz)', icon: BrainCircuit },
        ].map((item) => {
          const Icon = item.icon;
          const active = studyTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStudyTab(item.id as StudyTab)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:flex-none sm:text-sm ${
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

      {/* MODE 1: WORD LIST */}
      {studyTab === 'list' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                placeholder="Lọc từ trong chủ đề..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(['all', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevelFilter(lv)}
                  className={`rounded-lg px-2.5 py-1.5 font-bold transition ${
                    levelFilter === lv
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {lv === 'all' ? 'Mọi level' : lv}
                </button>
              ))}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-600 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="unmastered">Chưa thuộc</option>
                <option value="mastered">Đã thuộc</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredTopicWords.slice(0, visibleLimit).map((w) => {
              const isMastered = masteredVocabIds.includes(w.id);
              return (
                <div
                  key={w.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-sm transition dark:bg-slate-900 ${
                    isMastered
                      ? 'border-emerald-200/90 dark:border-emerald-900/60'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                          {w.word}
                        </span>
                        <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">
                          {w.ipa}
                        </span>
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {w.pos}
                        </span>
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                          {w.level}
                        </span>
                        {w.source === 'ai' && (
                          <span className="rounded-md bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
                            AI
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        {w.meaning}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakEnglish(w.word, accent)}
                        title="Nghe phát âm từ"
                        className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-slate-800"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMasteredVocab(w.id)}
                        title={isMastered ? 'Bỏ đánh dấu đã thuộc' : 'Đánh dấu đã thuộc'}
                        className="rounded-lg p-1"
                      >
                        {isMastered ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300 hover:text-emerald-500 dark:text-slate-600" />
                        )}
                      </button>
                      {w.source && w.source !== 'builtin' && (
                        <button
                          type="button"
                          onClick={() => deleteCustomVocabWord(w.id)}
                          title="Xóa từ này"
                          className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {w.exampleEn && (
                    <div className="mt-3 flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/50">
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {w.exampleEn}
                        </p>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400">{w.exampleVi}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakEnglish(w.exampleEn, accent)}
                        title="Nghe câu ví dụ"
                        className="shrink-0 rounded-md p-1 text-slate-400 hover:text-indigo-600"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {filteredTopicWords.length > visibleLimit && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + 40)}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
              >
                Xem thêm 40 từ (đang hiện {visibleLimit}/{filteredTopicWords.length})
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredTopicWords.length)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Hiện tất cả ({filteredTopicWords.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: FLASHCARDS */}
      {studyTab === 'flashcards' && (
        <VocabFlashcards
          words={activeTopicWords}
          masteredIds={masteredVocabIds}
          accent={accent}
          onToggleMastered={toggleMasteredVocab}
        />
      )}

      {/* MODE 3: QUIZ */}
      {studyTab === 'quiz' && <VocabQuiz words={activeTopicWords} accent={accent} />}
    </div>
  );
};
