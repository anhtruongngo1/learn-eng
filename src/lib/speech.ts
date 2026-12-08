export function speakEnglish(text: string, accent: 'en-US' | 'en-GB' = 'en-US', rate = 0.92) {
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
