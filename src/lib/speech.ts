import { ExamDialogueLine } from '../types/exam';

export function speakEnglish(
  text: string,
  accent: 'en-US' | 'en-GB' | 'en-AU' = 'en-US',
  rate = 0.92
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const matched = voices.find((v) => v.lang.toLowerCase().startsWith(accent.toLowerCase()));
  if (matched) {
    utterance.voice = matched;
  }
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}

export interface DialoguePlaybackCallbacks {
  onLineChange?: (lineIndex: number) => void;
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * Plays a multi-turn listening script sequentially with slight pitch differentiation
 * between speakers so TOEIC/IELTS dialogues feel natural.
 */
export function speakDialogue(
  lines: ExamDialogueLine[],
  accent: 'en-US' | 'en-GB' | 'en-AU' = 'en-US',
  rate = 0.95,
  callbacks?: DialoguePlaybackCallbacks
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || lines.length === 0) {
    callbacks?.onEnd?.();
    return () => {};
  }

  window.speechSynthesis.cancel();
  let cancelled = false;

  const voices = window.speechSynthesis.getVoices();
  const accentVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(accent.toLowerCase())
  );
  const fallbackVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const pool = accentVoices.length > 0 ? accentVoices : fallbackVoices;

  const playIndex = (idx: number) => {
    if (cancelled) return;
    if (idx >= lines.length) {
      callbacks?.onLineChange?.(-1);
      callbacks?.onEnd?.();
      return;
    }

    const line = lines[idx];
    callbacks?.onLineChange?.(idx);

    const utterance = new SpeechSynthesisUtterance(line.text);
    utterance.lang = accent;
    utterance.rate = rate;

    if (line.gender === 'female') {
      utterance.pitch = 1.08;
      if (pool.length > 1) utterance.voice = pool[1];
      else if (pool.length > 0) utterance.voice = pool[0];
    } else if (line.gender === 'male') {
      utterance.pitch = 0.9;
      if (pool.length > 0) utterance.voice = pool[0];
    } else if (pool.length > 0) {
      utterance.voice = pool[idx % pool.length];
    }

    utterance.onend = () => {
      if (!cancelled) {
        window.setTimeout(() => playIndex(idx + 1), 320);
      }
    };
    utterance.onerror = () => {
      if (!cancelled) {
        callbacks?.onLineChange?.(-1);
        callbacks?.onError?.();
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  playIndex(0);

  return () => {
    cancelled = true;
    window.speechSynthesis.cancel();
    callbacks?.onLineChange?.(-1);
  };
}
