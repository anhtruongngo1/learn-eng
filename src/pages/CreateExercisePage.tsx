import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Save,
  Play,
  Shuffle,
  FileJson,
  FileUp,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { CefrLevel, ExerciseSet, Question, QuestionType } from '../types';
import { useApp } from '../context/AppContext';
import { QUESTION_TYPE_LABELS } from '../lib/answerCheck';
import { TWELVE_TENSES } from '../data/tenses';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

function createEmptyQuestion(type: QuestionType = 'multiple_choice'): Question {
  const id = crypto.randomUUID ? crypto.randomUUID() : `q-${Date.now()}-${Math.random()}`;
  if (type === 'multiple_choice') {
    return {
      id,
      type,
      prompt: '',
      options: ['', '', '', ''],
      correctAnswer: '',
      hint: '',
      explanation: '',
    };
  }
  return {
    id,
    type,
    prompt:
      type === 'sentence_reorder' ? 'Sắp xếp các từ sau thành câu hoàn chỉnh:' : '',
    options: [],
    correctAnswer: '',
    acceptableAnswers: [],
    hint: '',
    explanation: '',
  };
}

function shuffleWords(sentence: string): string[] {
  const words = sentence
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const copy = [...words];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.length > 1 && copy.join(' ') === words.join(' ')) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy;
}

export const CreateExercisePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { exerciseSets, saveExerciseSet } = useApp();

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Hiện tại đơn (Present Simple)');
  const [level, setLevel] = useState<CefrLevel>('B1');
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<Question[]>([createEmptyQuestion('multiple_choice')]);

  const [showJsonModal, setShowJsonModal] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Load existing set when editing
  useEffect(() => {
    if (!editId) return;
    const found = exerciseSets.find((s) => s.id === editId);
    if (found) {
      setTitle(found.title);
      setTopic(found.topic);
      setLevel(found.level);
      setDescription(found.description);
      setQuestions(found.questions.length ? found.questions : [createEmptyQuestion()]);
    }
  }, [editId, exerciseSets]);

  const updateQuestion = (index: number, patch: Partial<Question>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q))
    );
  };

  const changeQuestionType = (index: number, newType: QuestionType) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        return {
          ...q,
          type: newType,
          options: newType === 'multiple_choice' ? ['', '', '', ''] : [],
          prompt:
            newType === 'sentence_reorder' && !q.prompt
              ? 'Sắp xếp các từ sau thành câu hoàn chỉnh:'
              : q.prompt,
          correctAnswer: '',
        };
      })
    );
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAutoShuffle = (index: number) => {
    const q = questions[index];
    if (!q.correctAnswer.trim()) {
      setError('Hãy nhập "Câu hoàn chỉnh chuẩn" trước khi tự động tách & xáo trộn từ.');
      return;
    }
    setError('');
    updateQuestion(index, { options: shuffleWords(q.correctAnswer) });
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      const arr = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error('JSON phải là mảng câu hỏi hoặc đối tượng có trường "questions".');
      }
      if (!Array.isArray(parsed) && parsed.title) setTitle(parsed.title);
      if (!Array.isArray(parsed) && parsed.description) setDescription(parsed.description);

      const imported: Question[] = arr.map((item: Partial<Question>, idx: number) => ({
        id: crypto.randomUUID ? crypto.randomUUID() : `imp-${Date.now()}-${idx}`,
        type: item.type || 'multiple_choice',
        prompt: String(item.prompt || ''),
        options: Array.isArray(item.options) ? item.options.map(String) : [],
        hint: item.hint ? String(item.hint) : '',
        correctAnswer: String(item.correctAnswer || ''),
        acceptableAnswers: Array.isArray(item.acceptableAnswers)
          ? item.acceptableAnswers.map(String)
          : [],
        explanation: String(item.explanation || ''),
      }));
      setQuestions(imported);
      setShowJsonModal(false);
      setJsonInput('');
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'JSON không hợp lệ.');
    }
  };

  const validateAndSave = async (startPractice: boolean) => {
    setError('');
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề bộ bài tập.');
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        setError(`Câu ${i + 1}: Vui lòng nhập nội dung câu hỏi.`);
        return;
      }
      if (!q.correctAnswer.trim()) {
        setError(`Câu ${i + 1}: Vui lòng nhập hoặc chọn đáp án đúng.`);
        return;
      }
      if (q.type === 'multiple_choice') {
        const filled = (q.options || []).filter((o) => o.trim());
        if (filled.length < 2) {
          setError(`Câu ${i + 1}: Trắc nghiệm cần ít nhất 2 lựa chọn.`);
          return;
        }
        if (!filled.includes(q.correctAnswer.trim())) {
          setError(`Câu ${i + 1}: Hãy chọn 1 đáp án đúng khớp với các lựa chọn.`);
          return;
        }
      }
      if (q.type === 'sentence_reorder' && (!q.options || q.options.length < 2)) {
        q.options = shuffleWords(q.correctAnswer);
      }
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const existing = editId ? exerciseSets.find((s) => s.id === editId) : undefined;
      const newSet: ExerciseSet = {
        id: existing?.id || (crypto.randomUUID ? crypto.randomUUID() : `set-${Date.now()}`),
        title: title.trim(),
        description: description.trim() || `Bộ ${questions.length} câu hỏi tự biên soạn về ${topic}.`,
        topic: topic.trim() || 'Tổng hợp',
        level,
        source: existing?.source || 'manual',
        questions: questions.map((q) => ({
          ...q,
          prompt: q.prompt.trim(),
          correctAnswer: q.correctAnswer.trim(),
          options: (q.options || []).map((o) => o.trim()).filter(Boolean),
          explanation: q.explanation.trim() || 'Chưa có lời giải thích.',
        })),
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      await saveExerciseSet(newSet);
      if (startPractice) {
        navigate(`/practice/${newSet.id}`);
      } else {
        navigate('/exercises');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {editId ? 'Chỉnh Sửa Bộ Bài Tập' : 'Nhập Bài Tập Thủ Công'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tự tạo bộ đề theo ý muốn với 4 dạng câu hỏi: Trắc nghiệm, Điền từ, Sửa lỗi sai &amp; Sắp xếp câu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/generate?mode=file"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <FileUp className="h-4 w-4" />
            Import file (.docx, .pdf, ảnh)
          </Link>
          <button
            type="button"
            onClick={() => setShowJsonModal((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <FileJson className="h-4 w-4 text-indigo-500" />
            Nhập nhanh bằng JSON
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showJsonModal && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <p className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
            Dán mảng JSON câu hỏi (hoặc object chứa <code>questions</code>) vào đây:
          </p>
          <textarea
            rows={5}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={`[{"type":"multiple_choice","prompt":"He ___ to school.","options":["go","goes","going","went"],"correctAnswer":"goes","explanation":"Chủ ngữ số ít"}]`}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
          />
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowJsonModal(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleImportJson}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Áp dụng JSON
            </button>
          </div>
        </div>
      )}

      {/* Set metadata */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Thông tin chung</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tiêu đề bộ bài tập *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Ôn tập thì Quá khứ đơn - Tuần 1"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chủ đề ngữ pháp
            </label>
            <input
              list="topic-suggestions"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
            <datalist id="topic-suggestions">
              {TWELVE_TENSES.map((t) => (
                <option key={t.id} value={`${t.nameVi} (${t.nameEn})`} />
              ))}
              <option value="Câu bị động (Passive Voice)" />
              <option value="Câu điều kiện (Conditionals)" />
              <option value="Mệnh đề quan hệ (Relative Clauses)" />
              <option value="Từ vựng & Giao tiếp" />
            </datalist>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Trình độ (CEFR)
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

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Mô tả ngắn (tùy chọn)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ghi chú mục tiêu hoặc nguồn bài tập..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>
      </div>

      {/* Questions list */}
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {idx + 1}
                </span>
                <select
                  value={q.type}
                  onChange={(e) => changeQuestionType(idx, e.target.value as QuestionType)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((typeKey) => (
                    <option key={typeKey} value={typeKey}>
                      {QUESTION_TYPE_LABELS[typeKey]}
                    </option>
                  ))}
                </select>
              </div>
              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeQuestion(idx)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  title="Xóa câu hỏi"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Đề bài / Câu hỏi *
                </label>
                <textarea
                  rows={2}
                  value={q.prompt}
                  onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                  placeholder={
                    q.type === 'fill_blank'
                      ? 'VD: She _____ (go) to work every morning.'
                      : q.type === 'error_correction'
                        ? 'VD: Tìm và viết lại câu đúng: "He don\'t like coffee."'
                        : 'Nhập nội dung câu hỏi...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-3 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              {/* Type-specific fields */}
              {q.type === 'multiple_choice' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Các lựa chọn (bấm biểu tượng tròn bên trái để chọn đáp án đúng) *
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[0, 1, 2, 3].map((optIdx) => {
                      const val = q.options?.[optIdx] || '';
                      const isCorrect = Boolean(val.trim()) && q.correctAnswer === val;
                      return (
                        <div key={optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => val.trim() && updateQuestion(idx, { correctAnswer: val })}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition ${
                              isCorrect
                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                : 'border-slate-200 bg-white text-slate-500 hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-800'
                            }`}
                            title="Chọn làm đáp án đúng"
                          >
                            {isCorrect ? <CheckCircle2 className="h-4 w-4" /> : String.fromCharCode(65 + optIdx)}
                          </button>
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              const nextOpts = [...(q.options || ['', '', '', ''])];
                              const wasCorrect = q.correctAnswer === nextOpts[optIdx] && nextOpts[optIdx] !== '';
                              nextOpts[optIdx] = nextVal;
                              updateQuestion(idx, {
                                options: nextOpts,
                                ...(wasCorrect ? { correctAnswer: nextVal } : {}),
                              });
                            }}
                            placeholder={`Đáp án ${String.fromCharCode(65 + optIdx)}`}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(q.type === 'fill_blank' || q.type === 'error_correction') && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {q.type === 'error_correction' ? 'Câu đã sửa đúng hoàn chỉnh *' : 'Đáp án đúng *'}
                    </label>
                    <input
                      type="text"
                      value={q.correctAnswer}
                      onChange={(e) => updateQuestion(idx, { correctAnswer: e.target.value })}
                      placeholder={
                        q.type === 'error_correction'
                          ? "VD: He doesn't like coffee."
                          : "VD: goes / didn't finish"
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Đáp án thay thế khác (phân cách bằng dấu phẩy)
                    </label>
                    <input
                      type="text"
                      value={(q.acceptableAnswers || []).join(', ')}
                      onChange={(e) =>
                        updateQuestion(idx, {
                          acceptableAnswers: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="VD: did not finish, He does not like coffee."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>
              )}

              {q.type === 'sentence_reorder' && (
                <div className="space-y-2.5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1">
                      <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Câu hoàn chỉnh chuẩn *
                      </label>
                      <input
                        type="text"
                        value={q.correctAnswer}
                        onChange={(e) => updateQuestion(idx, { correctAnswer: e.target.value })}
                        placeholder="VD: She has lived in Da Nang for three years."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAutoShuffle(idx)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Tách &amp; Xáo trộn từ
                    </button>
                  </div>
                  {q.options && q.options.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                      <span className="mr-1 text-xs text-slate-500">Các mảnh từ:</span>
                      {q.options.map((w, wi) => (
                        <span
                          key={wi}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Hint & Explanation */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Gợi ý (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={q.hint || ''}
                    onChange={(e) => updateQuestion(idx, { hint: e.target.value })}
                    placeholder="VD: Chú ý dấu hiệu 'yesterday'"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Giải thích đáp án (tiếng Việt)
                  </label>
                  <input
                    type="text"
                    value={q.explanation}
                    onChange={(e) => updateQuestion(idx, { explanation: e.target.value })}
                    placeholder="Giải thích ngắn gọn lý do chọn đáp án..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/40 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add question buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion(t)])}
            className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm {QUESTION_TYPE_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Bottom Save Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
        <button
          type="button"
          disabled={saving}
          onClick={() => validateAndSave(false)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Save className="h-4 w-4" />
          Lưu vào kho bài tập
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => validateAndSave(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          Lưu &amp; Làm bài ngay
        </button>
      </div>
    </div>
  );
};
