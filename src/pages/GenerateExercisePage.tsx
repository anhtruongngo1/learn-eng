import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  KeyRound,
  Loader2,
  CheckCircle2,
  Trash2,
  Play,
  Save,
  AlertCircle,
  SlidersHorizontal,
  FileUp,
  FileText,
  X,
  Wand2,
} from 'lucide-react';
import { CefrLevel, ExerciseSet, Question, QuestionType } from '../types';
import { useApp } from '../context/AppContext';
import {
  extractExercisesFromDocumentWithGemini,
  generateExercisesWithGemini,
  GEMINI_MODELS,
} from '../lib/gemini';
import { QUESTION_TYPE_LABELS } from '../lib/answerCheck';
import { TWELVE_TENSES } from '../data/tenses';
import { ParsedUploadFile, parseExerciseUploadFile } from '../lib/fileReader';

const QUICK_TOPICS = [
  '12 Thì Tiếng Anh (Tổng hợp)',
  'Hiện tại đơn & Hiện tại tiếp diễn',
  'Hiện tại hoàn thành & Quá khứ đơn',
  'Quá khứ đơn & Quá khứ tiếp diễn',
  'Tương lai đơn & Tương lai gần',
  'Câu bị động (Passive Voice)',
  'Câu điều kiện loại 1, 2, 3',
  'Mệnh đề quan hệ (Relative Clauses)',
  'Phát âm đuôi -s/-es và -ed',
  'Từ vựng giao tiếp công sở (Office English)',
  'Luyện đề TOEIC Part 5 & 6 (Ngữ pháp & Từ vựng thương mại)',
  'Luyện đề IELTS Academic (Từ vựng học thuật & Đọc hiểu)',
];

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];
const ALL_TYPES: QuestionType[] = [
  'multiple_choice',
  'fill_blank',
  'error_correction',
  'sentence_reorder',
];

type ModeTab = 'topic' | 'file';

export const GenerateExercisePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTopic = searchParams.get('topic') || QUICK_TOPICS[0];

  const { geminiSettings, updateGeminiSettings, activeGeminiModel, saveExerciseSet, isOnline } =
    useApp();

  const initialMode: ModeTab = searchParams.get('mode') === 'file' ? 'file' : 'topic';
  const [modeTab, setModeTab] = useState<ModeTab>(initialMode);

  useEffect(() => {
    const m = searchParams.get('mode');
    if (m === 'file') setModeTab('file');
    else if (m === 'topic') setModeTab('topic');
  }, [searchParams]);

  // Topic generation state
  const [exerciseTitle, setExerciseTitle] = useState('');
  const [topic, setTopic] = useState(initialTopic);
  const [level, setLevel] = useState<CefrLevel>('B1');
  const [count, setCount] = useState(8);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'multiple_choice',
    'fill_blank',
    'error_correction',
    'sentence_reorder',
  ]);
  const [customNotes, setCustomNotes] = useState('');
  const [quickKey, setQuickKey] = useState(geminiSettings.apiKey);

  // File import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [readingFile, setReadingFile] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<ParsedUploadFile | null>(null);
  const [editableDocText, setEditableDocText] = useState('');
  const [showDocPreview, setShowDocPreview] = useState(false);
  const [fileTitle, setFileTitle] = useState('');
  const [fileMaxQuestions, setFileMaxQuestions] = useState<number>(0);
  const [fileInstructions, setFileInstructions] = useState('');
  const [extractProgress, setExtractProgress] = useState<string>('');

  // Shared result state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{
    title: string;
    description: string;
    topic: string;
    level: CefrLevel;
    questions: Question[];
  } | null>(null);

  const toggleType = (t: QuestionType) => {
    setSelectedTypes((prev) => {
      if (prev.includes(t)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== t);
      }
      return [...prev, t];
    });
  };

  const handleSaveQuickKey = () => {
    updateGeminiSettings({ ...geminiSettings, apiKey: quickKey.trim() });
    setError('');
  };

  const resolveApiKey = () => {
    if (!isOnline) {
      setError('Bạn đang ngoại tuyến (Offline). Cần kết nối mạng để gọi Gemini AI.');
      return null;
    }
    const apiKeyToUse = geminiSettings.apiKey.trim() || quickKey.trim();
    if (!apiKeyToUse) {
      setError('Vui lòng nhập Gemini API Key trước khi sử dụng tính năng AI.');
      return null;
    }
    if (!geminiSettings.apiKey && quickKey.trim()) {
      updateGeminiSettings({ ...geminiSettings, apiKey: quickKey.trim() });
    }
    return apiKeyToUse;
  };

  const handleGenerateByTopic = async () => {
    const apiKeyToUse = resolveApiKey();
    if (!apiKeyToUse) return;

    setLoading(true);
    setError('');
    setPreview(null);
    try {
      const result = await generateExercisesWithGemini({
        apiKey: apiKeyToUse,
        model: activeGeminiModel,
        topic: topic.trim() || '12 Thì Tiếng Anh',
        level,
        count,
        types: selectedTypes,
        customNotes,
      });
      setPreview({
        title: exerciseTitle.trim() || result.title,
        description: result.description,
        topic: topic.trim() || 'Tổng hợp',
        level,
        questions: result.questions,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi gọi Gemini AI.');
    } finally {
      setLoading(false);
    }
  };

  const handlePickFile = async (file: File | undefined) => {
    if (!file) return;
    setReadingFile(true);
    setError('');
    try {
      const parsed = await parseExerciseUploadFile(file);
      setUploadedFile(parsed);
      setEditableDocText(parsed.text || '');
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setFileTitle(baseName);
      setShowDocPreview(false);
    } catch (err) {
      setUploadedFile(null);
      setEditableDocText('');
      setError(err instanceof Error ? err.message : 'Không thể đọc file này.');
    } finally {
      setReadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExtractFromFile = async () => {
    if (!uploadedFile) {
      setError('Vui lòng chọn file bài tập (.docx, .pdf, .txt hoặc ảnh) trước.');
      return;
    }
    const apiKeyToUse = resolveApiKey();
    if (!apiKeyToUse) return;

    setLoading(true);
    setError('');
    setPreview(null);
    setExtractProgress('Đang chuẩn bị phân tích file...');
    try {
      const result = await extractExercisesFromDocumentWithGemini({
        apiKey: apiKeyToUse,
        model: activeGeminiModel,
        fileName: uploadedFile.fileName,
        extractedText: uploadedFile.kind === 'text' ? editableDocText : undefined,
        inlineFile:
          uploadedFile.kind === 'multimodal' && uploadedFile.mimeType && uploadedFile.base64
            ? { mimeType: uploadedFile.mimeType, base64: uploadedFile.base64 }
            : undefined,
        maxQuestions: fileMaxQuestions,
        preferredTitle: fileTitle.trim(),
        customInstructions: fileInstructions,
        onProgress: ({ chunkIndex, totalChunks, extractedCount }) => {
          if (totalChunks > 1) {
            setExtractProgress(
              `Đang trích xuất phần ${chunkIndex}/${totalChunks} • Đã lấy ${extractedCount} câu...`
            );
          } else {
            setExtractProgress('Gemini đang đọc toàn bộ file & trích xuất câu hỏi...');
          }
        },
      });

      setPreview({
        title: fileTitle.trim() || result.title,
        description: result.description,
        topic: result.detectedTopic,
        level: result.detectedLevel,
        questions: result.questions,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể trích xuất bài tập từ file.');
    } finally {
      setLoading(false);
      setExtractProgress('');
    }
  };

  const handlePersist = async (startNow: boolean) => {
    if (!preview || preview.questions.length === 0) return;
    const now = new Date().toISOString();
    const newSet: ExerciseSet = {
      id: crypto.randomUUID ? crypto.randomUUID() : `ai-${Date.now()}`,
      title: preview.title.trim() || exerciseTitle.trim() || fileTitle.trim() || 'Bộ bài tập AI',
      description: preview.description.trim(),
      topic: preview.topic || 'Tổng hợp',
      level: preview.level,
      source: 'ai',
      questions: preview.questions,
      createdAt: now,
      updatedAt: now,
    };
    await saveExerciseSet(newSet);
    if (startNow) {
      navigate(`/practice/${newSet.id}`);
    } else {
      navigate('/exercises');
    }
  };

  const removePreviewQuestion = (id: string) => {
    if (!preview) return;
    setPreview({
      ...preview,
      questions: preview.questions.filter((q) => q.id !== id),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Powered by {activeGeminiModel}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tạo &amp; Trích Xuất Bài Tập Bằng Gemini AI
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tạo đề mới theo chủ đề hoặc tải lên file bài tập (.docx, .pdf, .txt, ảnh chụp) để AI tự động tách câu hỏi &amp; giải chi tiết.
          </p>
        </div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <SlidersHorizontal className="h-4 w-4 text-indigo-500" />
          Đổi Model / API Key
        </Link>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => {
            setModeTab('topic');
            setError('');
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
            modeTab === 'topic'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Wand2 className="h-4 w-4" />
          Tạo đề mới theo chủ đề
        </button>
        <button
          type="button"
          onClick={() => {
            setModeTab('file');
            setError('');
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
            modeTab === 'file'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <FileUp className="h-4 w-4" />
          Import file (.docx, .pdf, .txt, ảnh)
        </button>
      </div>

      {/* Quick API Key prompt if missing */}
      {!geminiSettings.apiKey && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Nhập Gemini API Key để bắt đầu
              </h3>
              <p className="mt-1 text-xs text-amber-800/90 dark:text-amber-300/80">
                Key của bạn được lưu cục bộ ngay trên trình duyệt, không gửi qua server trung gian. Lấy key tại{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  Google AI Studio
                </a>
                .
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="password"
                  value={quickKey}
                  onChange={(e) => setQuickKey(e.target.value)}
                  placeholder="AQ.Ab8RN6... hoặc AIzaSy..."
                  className="flex-1 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-amber-800 dark:bg-slate-900"
                />
                <button
                  type="button"
                  onClick={handleSaveQuickKey}
                  className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Lưu Key ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 1: GENERATE BY TOPIC ==================== */}
      {modeTab === 'topic' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-5">
            {/* Exercise Title input */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Tên bộ bài tập (tùy chọn — bỏ trống để AI tự đặt)
              </label>
              <input
                type="text"
                value={exerciseTitle}
                onChange={(e) => setExerciseTitle(e.target.value)}
                placeholder="VD: Ôn tập Hiện tại đơn buổi 1, Đề luyện thi giữa kỳ..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {/* Topic input + quick chips */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Chủ đề muốn luyện tập
              </label>
              <input
                list="ai-topic-list"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="VD: Thì Hiện tại hoàn thành, Phân biệt since và for, IELTS Writing..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
              />
              <datalist id="ai-topic-list">
                {TWELVE_TENSES.map((t) => (
                  <option key={t.id} value={`${t.nameVi} (${t.nameEn})`} />
                ))}
              </datalist>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      topic === item
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Level & Count & Model */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  3. Trình độ (CEFR)
                </label>
                <div className="flex gap-1.5">
                  {LEVELS.map((lv) => (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => setLevel(lv)}
                      className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
                        level === lv
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {lv}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
                  <span>4. Số lượng câu</span>
                  <span className="text-indigo-600 dark:text-indigo-400">{count} câu</span>
                </label>
                <input
                  type="range"
                  min={3}
                  max={20}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="mt-2.5 w-full accent-indigo-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>3 câu</span>
                  <span>10 câu</span>
                  <span>20 câu</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  5. Model Gemini
                </label>
                <select
                  value={geminiSettings.model}
                  onChange={(e) =>
                    updateGeminiSettings({ ...geminiSettings, model: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-sm font-medium outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                  {geminiSettings.customModel && (
                    <option value="custom">Tùy chỉnh ({geminiSettings.customModel})</option>
                  )}
                </select>
              </div>
            </div>

            {/* Question types */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                6. Các dạng bài tập muốn tạo
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ALL_TYPES.map((t) => {
                  const active = selectedTypes.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleType(t)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 ${active ? 'opacity-100' : 'opacity-25'}`}
                      />
                      {QUESTION_TYPE_LABELS[t]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom prompt notes */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                7. Yêu cầu bổ sung / Từ vựng muốn lồng ghép (tùy chọn)
              </label>
              <textarea
                rows={2}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="VD: Tập trung vào các câu bẫy phân biệt since/for, bối cảnh du lịch hoặc công việc IT..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateByTopic}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Gemini đang biên soạn {count} câu hỏi cho bạn...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  Tạo bộ bài tập ngay với Gemini AI
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: IMPORT FROM DOCX / PDF / TXT / IMAGE ==================== */}
      {modeTab === 'file' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-5">
            {/* Drag & Drop zone */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Chọn hoặc kéo thả file bài tập (.docx, .pdf, .txt, .md, ảnh chụp đề)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept=".docx,.txt,.md,.pdf,.png,.jpg,.jpeg,.webp"
                onChange={(e) => handlePickFile(e.target.files?.[0])}
                className="hidden"
              />

              {!uploadedFile ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    handlePickFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                    dragging
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                      : 'border-slate-300 bg-slate-50/50 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-800/40'
                  }`}
                >
                  {readingFile ? (
                    <>
                      <Loader2 className="h-9 w-9 animate-spin text-indigo-600" />
                      <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Đang đọc nội dung file...
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400">
                        <FileUp className="h-6 w-6" />
                      </div>
                      <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                        Bấm để chọn file hoặc kéo thả vào đây
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Hỗ trợ: Word <code>.docx</code>, <code>.pdf</code>, <code>.txt</code>, <code>.md</code> và ảnh chụp đề (<code>.jpg</code>, <code>.png</code>) • Tối đa 15 MB
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/25">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {uploadedFile.fileName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {uploadedFile.sizeKb} KB •{' '}
                          {uploadedFile.kind === 'text'
                            ? `Đã trích xuất ${editableDocText.length.toLocaleString('vi-VN')} ký tự`
                            : 'Gửi trực tiếp định dạng PDF / Ảnh cho Gemini AI'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedFile(null);
                        setEditableDocText('');
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600 dark:hover:bg-slate-800"
                      title="Xóa file"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {uploadedFile.kind === 'text' && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => setShowDocPreview((v) => !v)}
                        className="text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                      >
                        {showDocPreview
                          ? 'Ẩn nội dung văn bản đã đọc'
                          : 'Xem / cắt bớt nội dung văn bản đã đọc từ file (nếu file quá dài)'}
                      </button>
                      {showDocPreview && (
                        <textarea
                          rows={7}
                          value={editableDocText}
                          onChange={(e) => setEditableDocText(e.target.value)}
                          className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* File Exercise Title */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Tên bộ bài tập
              </label>
              <input
                type="text"
                value={fileTitle}
                onChange={(e) => setFileTitle(e.target.value)}
                placeholder="VD: Bài tập Thì Quá Khứ Đơn (từ file Word của cô)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm font-medium outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {/* Max Questions & Model */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  3. Số lượng câu trích xuất
                </label>
                <select
                  value={fileMaxQuestions}
                  onChange={(e) => setFileMaxQuestions(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value={0}>Lấy toàn bộ câu hỏi trong file (Không giới hạn • Tự chia phần)</option>
                  <option value={15}>Giới hạn tối đa 15 câu</option>
                  <option value={30}>Giới hạn tối đa 30 câu</option>
                  <option value={50}>Giới hạn tối đa 50 câu</option>
                  <option value={100}>Giới hạn tối đa 100 câu</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  4. Model Gemini
                </label>
                <select
                  value={geminiSettings.model}
                  onChange={(e) =>
                    updateGeminiSettings({ ...geminiSettings, model: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                >
                  {GEMINI_MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                  {geminiSettings.customModel && (
                    <option value="custom">Tùy chỉnh ({geminiSettings.customModel})</option>
                  )}
                </select>
              </div>
            </div>

            {/* Custom extraction instructions */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                5. Ghi chú cho AI khi trích xuất (tùy chọn)
              </label>
              <textarea
                rows={2}
                value={fileInstructions}
                onChange={(e) => setFileInstructions(e.target.value)}
                placeholder="VD: Chỉ lấy Exercise 2 và 3; bỏ qua phần lý thuyết; chuyển toàn bộ thành trắc nghiệm 4 đáp án..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              disabled={loading || !uploadedFile}
              onClick={handleExtractFromFile}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {extractProgress || 'Gemini đang đọc file & trích xuất bài tập...'}
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  AI phân tích &amp; trích xuất bài tập từ file
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ==================== SHARED PREVIEW SECTION ==================== */}
      {preview && (
        <div className="space-y-4 rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm dark:border-emerald-900/50 dark:bg-slate-900">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã tạo {preview.questions.length} câu hỏi
                </span>
                <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {preview.topic} • {preview.level}
                </span>
              </div>
              <input
                type="text"
                value={preview.title}
                onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                className="mt-2 w-full rounded-lg border border-transparent bg-transparent text-lg font-bold text-slate-900 outline-none focus:border-indigo-400 focus:bg-slate-50 focus:px-2 dark:text-white dark:focus:bg-slate-800"
              />
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {preview.description}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handlePersist(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Save className="h-4 w-4" />
                Lưu lại
              </button>
              <button
                type="button"
                onClick={() => handlePersist(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                <Play className="h-4 w-4" />
                Lưu &amp; Làm bài ngay
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {preview.questions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                      Câu {idx + 1}
                    </span>
                    <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                      {QUESTION_TYPE_LABELS[q.type]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removePreviewQuestion(q.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                    title="Bỏ câu này"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white">
                  {q.prompt}
                </p>
                {q.options && q.options.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {q.options.map((opt, i) => (
                      <span
                        key={i}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      >
                        {q.type === 'multiple_choice' ? `${String.fromCharCode(65 + i)}. ` : ''}
                        {opt}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-2.5 text-xs text-emerald-700 dark:text-emerald-400">
                  <strong>Đáp án:</strong> {q.correctAnswer}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  <strong>Giải thích:</strong> {q.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
