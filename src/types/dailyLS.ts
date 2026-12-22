export type DailyLSLevel =
  | 'Beginner'
  | 'Beginner to Elementary'
  | 'Elementary'
  | 'Pre-Intermediate'
  | 'Intermediate'
  | 'Intermediate Target';

export interface MonthRoadmapInfo {
  month: number; // 1..7
  title: string;
  titleVi: string;
  level: DailyLSLevel;
  dayStart: number;
  dayEnd: number;
  topics: string[];
  listeningFocus: string;
  speakingFocus: string;
  targetSpeakingDuration: string;
  baseSpeed: number;
  dataFile: string;
}

export interface DailyDialogueLine {
  speaker: string;
  gender: 'male' | 'female';
  text: string;
  vi: string;
  highlights?: string[];
}

export interface DailyVocabExpression {
  term: string;
  ipa: string;
  meaning: string;
  example: string;
}

export interface DailyListeningQuestion {
  id: string;
  type: 'multiple_choice' | 'short_answer';
  prompt: string;
  options?: string[];
  correctAnswer: string;
  acceptableAnswers?: string[];
  explanationVi: string;
}

export interface DailyWarmUpQuestion {
  en: string;
  vi: string;
  starterHint: string;
}

export interface DailyPronunciationSentence {
  text: string;
  vi: string;
  focusTip: string;
}

export interface DailySpeakingChallengeQuestion {
  en: string;
  vi: string;
  guidedStarter: string;
}

export interface DailyLesson {
  day: number; // 1..210
  month: number; // 1..7
  level: DailyLSLevel;
  topic: string;
  title: string;
  objectiveVi: string;
  recommendedSpeed: number;
  speakingTargetLabel: string;
  listening: {
    title: string;
    contextVi: string;
    durationLabel: string;
    mainIdeaOptions: string[];
    mainIdeaAnswer: string;
    dialogue: DailyDialogueLine[];
    keyExpressions: DailyVocabExpression[];
    questions: DailyListeningQuestion[];
  };
  speaking: {
    warmUpQuestions: DailyWarmUpQuestion[];
    pronunciationSentences: DailyPronunciationSentence[];
    challengeTopic: string;
    challengePromptVi: string;
    challengeQuestions: DailySpeakingChallengeQuestion[];
    modelNaturalResponse: string;
  };
}

export interface SpeechDeliveryMetrics {
  durationSeconds: number;
  wordCount: number;
  wordsPerMinute: number;
  avgConfidence: number | null; // 0..1 from SpeechRecognition if supported
  expectedMatchRatio?: number; // 0..1 when comparing against target sentence
}

export interface SentenceCheckWordGuide {
  word: string;
  ipa: string;
  easyReadVi: string;
  tipVi: string;
}

export interface SentenceLinkingRule {
  phrase: string;
  linkedSound: string;
  explanationVi: string;
}

export interface SentenceSilentSound {
  word: string;
  silentPart: string;
  explanationVi: string;
}

export interface SentenceGrammarVocabNote {
  item: string;
  explanationVi: string;
}

export interface SentenceCheckResult {
  passed: boolean;
  score: number; // 0..100
  source: 'gemini_audio' | 'offline';
  heardText: string;
  missingOrWrongWords: string[];
  pronunciationTipsVi: string[];
  verdictVi: string;
  fullSentenceIpa?: string;
  rhythmAndStressVi?: string;
  wordGuides?: SentenceCheckWordGuide[];
  linkingSounds?: SentenceLinkingRule[];
  silentOrReducedSounds?: SentenceSilentSound[];
  knowledgeNotes?: SentenceGrammarVocabNote[];
}

export interface SpeakingFeedbackResult {
  source: 'gemini' | 'offline_heuristic';
  overallScore: number; // 0..100
  /** Explicit separation: STT-estimated delivery clarity vs linguistic skills */
  deliveryClarityNote: string;
  scores: {
    pronunciationEstimate: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
    sentenceStructure: number;
    relevance: number;
  };
  strengthsVi: string[];
  improvementsVi: string[];
  grammarMistakes: Array<{
    original: string;
    corrected: string;
    explanationVi: string;
  }>;
  naturalExpressions: Array<{
    expression: string;
    meaningVi: string;
  }>;
  suggestedAnswer: string;
}

export interface SpeakingAttemptSnapshot {
  transcript: string;
  metrics: SpeechDeliveryMetrics;
  feedback?: SpeakingFeedbackResult;
  recordedAt: string;
}

export interface DayCompletionRecord {
  day: number;
  month: number;
  listeningScore?: number;
  listeningTotal?: number;
  listeningAccuracy?: number; // 0..100
  listeningCompletedAt?: string;
  speakingScore?: number; // 0..100
  speakingCompletedAt?: string;
  speakingAttempt1?: SpeakingAttemptSnapshot;
  speakingAttempt2?: SpeakingAttemptSnapshot;
  timeSpentSeconds: number;
  updatedAt: string;
}

export type AdaptiveDifficultyMode = 'easier' | 'standard' | 'challenging';

export interface AdaptiveDifficultyState {
  mode: AdaptiveDifficultyMode;
  speedDelta: number; // e.g., -0.10, 0, +0.06
  guidedSpeakingEnabled: boolean;
  consecutiveHighScores: number;
  recentListeningAccuracies: number[];
  recentSpeakingFluency: number[];
  reasonVi: string;
}

export interface DailyLSProgressState {
  currentDay: number; // 1..210
  streakDays: number;
  lastPracticeDate: string | null; // YYYY-MM-DD
  totalTimeSeconds: number;
  records: Record<number, DayCompletionRecord>;
  adaptation: AdaptiveDifficultyState;
  updatedAt: string;
}

export type SRSReviewCategory =
  | 'listening_sentence'
  | 'vocab_expression'
  | 'pronunciation'
  | 'speaking_expression'
  | 'grammar_mistake';

/** Spaced Repetition intervals in days: 1 -> 3 -> 7 -> 14 */
export const SRS_INTERVAL_DAYS = [1, 3, 7, 14] as const;

export interface SRSReviewItem {
  id: string;
  day: number;
  category: SRSReviewCategory;
  en: string;
  vi: string;
  note?: string;
  correctForm?: string;
  intervalStep: number; // 0..3 -> 1, 3, 7, 14 days
  nextReviewAt: string; // ISO string
  reviewCount: number;
  lapseCount: number;
  createdAt: string;
  lastReviewedAt?: string;
}

export type ConversationScenarioId =
  | 'colleague'
  | 'new_friend'
  | 'ordering_food'
  | 'traveling_abroad'
  | 'job_interview'
  | 'hobbies'
  | 'small_talk';

export interface ConversationScenario {
  id: ConversationScenarioId;
  title: string;
  titleVi: string;
  partnerName: string;
  partnerRole: string;
  descriptionVi: string;
  openingLine: string;
  suggestedTopics: string[];
}

export interface ConversationMessage {
  id: string;
  role: 'ai' | 'user';
  text: string;
  viTranslation?: string;
  timestamp: string;
}
