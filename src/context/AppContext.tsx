import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { ExerciseSet, GeminiSettings, PracticeAttempt } from '../types';
import { BUILTIN_VOCAB_WORDS, VocabWord } from '../data/vocabulary';
import { CompactVocabTuple } from '../data/vocabTopics';
import { syncDailyLSWithFirebase } from '../lib/dailyLSStorage';
import { syncDailyChatWithFirebase } from '../lib/dailyChatStorage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  deleteFirebaseCustomVocab,
  deleteFirebaseExerciseSet,
  fetchFirebaseCloudData,
  firebaseAuth,
  firebaseSignInEmail,
  firebaseSignInGoogle,
  firebaseSignOut,
  firebaseSignUpEmail,
  formatFirebaseError,
  isFirebaseConfigured,
  upsertFirebaseAttempt,
  upsertFirebaseCustomVocab,
  upsertFirebaseExerciseSet,
  upsertFirebaseProgress,
} from '../lib/firebase';
import {
  deleteCloudExerciseSet,
  fetchCloudData,
  insertCloudAttempt,
  loadCustomVocabWords,
  loadCompletedVocabDays,
  loadGeminiSettings,
  loadLocalAttempts,
  loadLocalExerciseSets,
  loadMasteredTopics,
  loadMasteredVocabIds,
  loadTheme,
  saveCustomVocabWords,
  saveCompletedVocabDays,
  saveGeminiSettings,
  saveLocalAttempts,
  saveLocalExerciseSets,
  saveMasteredTopics,
  saveMasteredVocabIds,
  saveTheme,
  upsertCloudExerciseSet,
  upsertCloudMastered,
} from '../lib/storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type CloudProvider = 'firebase' | 'supabase' | 'local';

export interface CloudUser {
  id: string;
  email: string;
  displayName?: string;
}

interface AppContextValue {
  user: CloudUser | null;
  authLoading: boolean;
  cloudProvider: CloudProvider;
  isCloudReady: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  syncMessage: string;
  isOnline: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // PWA install
  canInstallPwa: boolean;
  installPwa: () => Promise<void>;

  // Gemini Settings
  geminiSettings: GeminiSettings;
  updateGeminiSettings: (next: GeminiSettings) => void;
  activeGeminiModel: string;

  // Data
  exerciseSets: ExerciseSet[];
  attempts: PracticeAttempt[];
  masteredTopics: string[];
  allVocabWords: VocabWord[];
  masteredVocabIds: string[];
  completedVocabDays: number[];

  saveExerciseSet: (set: ExerciseSet) => Promise<void>;
  deleteExerciseSet: (id: string) => Promise<void>;
  recordAttempt: (attempt: PracticeAttempt) => Promise<void>;
  toggleMasteredTopic: (topicId: string) => Promise<void>;
  toggleMasteredVocab: (wordId: string) => void;
  markVocabWordsMastered: (wordIds: string[], mastered?: boolean) => void;
  toggleCompletedVocabDay: (day: number, completed?: boolean) => void;
  addVocabWords: (words: VocabWord[]) => void;
  deleteCustomVocabWord: (wordId: string) => void;
  syncNow: () => Promise<void>;

  // Auth
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const activeCloudProvider: CloudProvider = isFirebaseConfigured
  ? 'firebase'
  : isSupabaseConfigured
    ? 'supabase'
    : 'local';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CloudUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(activeCloudProvider !== 'local');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const [geminiSettings, setGeminiSettings] = useState<GeminiSettings>(loadGeminiSettings);
  const [exerciseSets, setExerciseSets] = useState<ExerciseSet[]>(loadLocalExerciseSets);
  const [attempts, setAttempts] = useState<PracticeAttempt[]>(loadLocalAttempts);
  const [masteredTopics, setMasteredTopics] = useState<string[]>(loadMasteredTopics);
  const [preloadedVocab, setPreloadedVocab] = useState<VocabWord[]>(BUILTIN_VOCAB_WORDS);
  const [customVocabWords, setCustomVocabWords] = useState<VocabWord[]>(loadCustomVocabWords);
  const [masteredVocabIds, setMasteredVocabIds] = useState<string[]>(loadMasteredVocabIds);
  const [completedVocabDays, setCompletedVocabDays] = useState<number[]>(loadCompletedVocabDays);

  const [syncStatus, setSyncStatus] = useState<AppContextValue['syncStatus']>('idle');
  const [syncMessage, setSyncMessage] = useState<string>('');

  // Tải kho 3.000 từ thông dụng tĩnh (được PWA precache cho offline)
  useEffect(() => {
    let cancelled = false;
    fetch('/data/vocab-3000.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((rows: CompactVocabTuple[] | null) => {
        if (cancelled || !Array.isArray(rows) || rows.length === 0) return;
        const parsed: VocabWord[] = rows.map(
          ([topicId, word, ipa, pos, level, meaning, exampleEn, exampleVi], idx) => ({
            id: `v3k-${topicId}-${idx + 1}`,
            topicId,
            word,
            ipa,
            pos,
            level,
            meaning,
            exampleEn,
            exampleVi,
            source: 'builtin',
          })
        );
        setPreloadedVocab(parsed);
      })
      .catch(() => {
        // Fallback giữ nguyên BUILTIN_VOCAB_WORDS
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  // Network listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // PWA install prompt listener
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  // ---------- Unified Cloud Sync (Firebase or Supabase) ----------
  const syncWithCloud = useCallback(async (targetUser: CloudUser) => {
    if (activeCloudProvider === 'local' || !navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    const providerName = activeCloudProvider === 'firebase' ? 'Firebase Firestore' : 'Supabase';
    setSyncStatus('syncing');
    setSyncMessage(`Đang đồng bộ dữ liệu với ${providerName}...`);

    try {
      if (activeCloudProvider === 'firebase') {
        const cloud = await fetchFirebaseCloudData(targetUser.id);
        if (!cloud) return;

        // 1. Merge exercise sets
        const localSets = loadLocalExerciseSets();
        const mapSets = new Map<string, ExerciseSet>();
        for (const s of cloud.sets) mapSets.set(s.id, s);

        const setsToUpload: ExerciseSet[] = [];
        for (const local of localSets) {
          const remote = mapSets.get(local.id);
          if (
            !remote ||
            new Date(local.updatedAt).getTime() > new Date(remote.updatedAt).getTime()
          ) {
            mapSets.set(local.id, { ...local, synced: true });
            setsToUpload.push(local);
          }
        }
        const mergedSets = Array.from(mapSets.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setExerciseSets(mergedSets);
        saveLocalExerciseSets(mergedSets);
        await Promise.all(setsToUpload.map((s) => upsertFirebaseExerciseSet(targetUser.id, s)));

        // 2. Merge attempts
        const localAttempts = loadLocalAttempts();
        const mapAttempts = new Map<string, PracticeAttempt>();
        for (const a of cloud.attempts) mapAttempts.set(a.id, a);
        const attemptsToUpload: PracticeAttempt[] = [];
        for (const a of localAttempts) {
          if (!mapAttempts.has(a.id)) {
            mapAttempts.set(a.id, { ...a, synced: true });
            attemptsToUpload.push(a);
          }
        }
        const mergedAttempts = Array.from(mapAttempts.values()).sort(
          (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
        );
        setAttempts(mergedAttempts);
        saveLocalAttempts(mergedAttempts);
        await Promise.all(attemptsToUpload.map((a) => upsertFirebaseAttempt(targetUser.id, a)));

        // 3. Merge custom vocab
        const localCustomVocab = loadCustomVocabWords();
        const mapVocab = new Map<string, VocabWord>();
        for (const w of cloud.customVocab) mapVocab.set(w.id, w);
        const vocabToUpload: VocabWord[] = [];
        for (const w of localCustomVocab) {
          if (!mapVocab.has(w.id)) {
            mapVocab.set(w.id, w);
            vocabToUpload.push(w);
          }
        }
        const mergedCustomVocab = Array.from(mapVocab.values());
        setCustomVocabWords(mergedCustomVocab);
        saveCustomVocabWords(mergedCustomVocab);
        if (vocabToUpload.length > 0) {
          await upsertFirebaseCustomVocab(targetUser.id, vocabToUpload);
        }

        // 4. Merge mastered topics, mastered vocab IDs & completed daily vocab sessions
        const mergedMasteredTopics = Array.from(
          new Set([...cloud.masteredTopics, ...loadMasteredTopics()])
        );
        const mergedMasteredVocab = Array.from(
          new Set([...cloud.masteredVocabIds, ...loadMasteredVocabIds()])
        );
        const mergedCompletedDays = Array.from(
          new Set([...cloud.completedVocabDays, ...loadCompletedVocabDays()])
        ).sort((a, b) => a - b);
        setMasteredTopics(mergedMasteredTopics);
        saveMasteredTopics(mergedMasteredTopics);
        setMasteredVocabIds(mergedMasteredVocab);
        saveMasteredVocabIds(mergedMasteredVocab);
        setCompletedVocabDays(mergedCompletedDays);
        saveCompletedVocabDays(mergedCompletedDays);

        if (
          mergedMasteredTopics.length !== cloud.masteredTopics.length ||
          mergedMasteredVocab.length !== cloud.masteredVocabIds.length ||
          mergedCompletedDays.length !== cloud.completedVocabDays.length
        ) {
          await upsertFirebaseProgress(targetUser.id, {
            masteredTopics: mergedMasteredTopics,
            masteredVocabIds: mergedMasteredVocab,
            completedVocabDays: mergedCompletedDays,
          });
        }

        // 5. Sync Daily Listening & Speaking progress + SRS + Daily AI Chat
        await syncDailyLSWithFirebase(targetUser.id);
        await syncDailyChatWithFirebase(targetUser.id);

        setSyncStatus('synced');
        setSyncMessage('Đã đồng bộ đầy đủ lên Firebase Firestore');
        return;
      }

      // Supabase sync path
      if (activeCloudProvider === 'supabase' && supabase) {
        const cloud = await fetchCloudData(targetUser.id);
        if (!cloud) return;

        const localSets = loadLocalExerciseSets();
        const mapSets = new Map<string, ExerciseSet>();
        for (const s of cloud.sets) mapSets.set(s.id, s);

        const setsToUpload: ExerciseSet[] = [];
        for (const local of localSets) {
          const remote = mapSets.get(local.id);
          if (
            !remote ||
            new Date(local.updatedAt).getTime() > new Date(remote.updatedAt).getTime()
          ) {
            mapSets.set(local.id, { ...local, synced: true });
            setsToUpload.push(local);
          }
        }

        const mergedSets = Array.from(mapSets.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setExerciseSets(mergedSets);
        saveLocalExerciseSets(mergedSets);
        for (const s of setsToUpload) {
          await upsertCloudExerciseSet(targetUser.id, s);
        }

        const localAttempts = loadLocalAttempts();
        const mapAttempts = new Map<string, PracticeAttempt>();
        for (const a of cloud.attempts) mapAttempts.set(a.id, a);
        for (const a of localAttempts) {
          if (!mapAttempts.has(a.id)) {
            mapAttempts.set(a.id, { ...a, synced: true });
            await insertCloudAttempt(targetUser.id, a);
          }
        }
        const mergedAttempts = Array.from(mapAttempts.values()).sort(
          (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
        );
        setAttempts(mergedAttempts);
        saveLocalAttempts(mergedAttempts);

        const localMastered = loadMasteredTopics();
        const mergedMastered = Array.from(new Set([...cloud.mastered, ...localMastered]));
        setMasteredTopics(mergedMastered);
        saveMasteredTopics(mergedMastered);
        if (mergedMastered.length !== cloud.mastered.length) {
          await upsertCloudMastered(targetUser.id, mergedMastered);
        }

        setSyncStatus('synced');
        setSyncMessage('Đã đồng bộ lên Supabase Cloud');
      }
    } catch (err) {
      setSyncStatus('error');
      const msg =
        activeCloudProvider === 'firebase'
          ? formatFirebaseError(err)
          : err instanceof Error
            ? err.message
            : 'Chưa thể đồng bộ dữ liệu Cloud.';
      setSyncMessage(`Lỗi đồng bộ: ${msg}`);
    }
  }, []);

  // Auth listener (Firebase OR Supabase)
  useEffect(() => {
    if (activeCloudProvider === 'firebase' && firebaseAuth) {
      const unsubscribe = onAuthStateChanged(firebaseAuth, (fbUser) => {
        const mapped: CloudUser | null = fbUser
          ? {
              id: fbUser.uid,
              email: fbUser.email || 'Tài khoản Firebase',
              displayName: fbUser.displayName || undefined,
            }
          : null;
        setUser(mapped);
        setAuthLoading(false);
        if (mapped) {
          syncWithCloud(mapped);
        } else {
          setSyncStatus('idle');
          setSyncMessage('');
        }
      });
      return () => unsubscribe();
    }

    if (activeCloudProvider === 'supabase' && supabase) {
      supabase.auth.getSession().then(({ data }) => {
        const sbUser = data.session?.user;
        const mapped: CloudUser | null = sbUser
          ? { id: sbUser.id, email: sbUser.email || 'Tài khoản Supabase' }
          : null;
        setUser(mapped);
        setAuthLoading(false);
        if (mapped) syncWithCloud(mapped);
      });

      const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
        const sbUser = session?.user;
        const mapped: CloudUser | null = sbUser
          ? { id: sbUser.id, email: sbUser.email || 'Tài khoản Supabase' }
          : null;
        setUser(mapped);
        if (mapped) {
          syncWithCloud(mapped);
        } else {
          setSyncStatus('idle');
          setSyncMessage('');
        }
      });
      return () => subscription.subscription.unsubscribe();
    }

    setAuthLoading(false);
  }, [syncWithCloud]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const installPwa = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setDeferredPrompt(null);
  };

  const updateGeminiSettings = (next: GeminiSettings) => {
    setGeminiSettings(next);
    saveGeminiSettings(next);
  };

  const activeGeminiModel =
    geminiSettings.model === 'custom' && geminiSettings.customModel?.trim()
      ? geminiSettings.customModel.trim()
      : geminiSettings.model || 'gemini-3.5-flash-lite';

  const saveExerciseSet = async (set: ExerciseSet) => {
    const nextList = [set, ...exerciseSets.filter((item) => item.id !== set.id)];
    setExerciseSets(nextList);
    saveLocalExerciseSets(nextList);

    if (user && navigator.onLine) {
      try {
        if (activeCloudProvider === 'firebase') {
          await upsertFirebaseExerciseSet(user.id, set);
          setSyncStatus('synced');
        } else if (activeCloudProvider === 'supabase' && supabase) {
          await upsertCloudExerciseSet(user.id, set);
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus('error');
      }
    }
  };

  const deleteExerciseSet = async (id: string) => {
    const nextList = exerciseSets.filter((item) => item.id !== id);
    setExerciseSets(nextList);
    saveLocalExerciseSets(nextList);

    if (user && navigator.onLine) {
      try {
        if (activeCloudProvider === 'firebase') {
          await deleteFirebaseExerciseSet(user.id, id);
        } else if (activeCloudProvider === 'supabase' && supabase) {
          await deleteCloudExerciseSet(user.id, id);
        }
      } catch {
        setSyncStatus('error');
      }
    }
  };

  const recordAttempt = async (attempt: PracticeAttempt) => {
    const nextList = [attempt, ...attempts];
    setAttempts(nextList);
    saveLocalAttempts(nextList);

    if (user && navigator.onLine) {
      try {
        if (activeCloudProvider === 'firebase') {
          await upsertFirebaseAttempt(user.id, attempt);
          setSyncStatus('synced');
        } else if (activeCloudProvider === 'supabase' && supabase) {
          await insertCloudAttempt(user.id, attempt);
          setSyncStatus('synced');
        }
      } catch {
        setSyncStatus('error');
      }
    }
  };

  const toggleMasteredTopic = async (topicId: string) => {
    const exists = masteredTopics.includes(topicId);
    const next = exists
      ? masteredTopics.filter((id) => id !== topicId)
      : [...masteredTopics, topicId];
    setMasteredTopics(next);
    saveMasteredTopics(next);

    if (user && navigator.onLine) {
      try {
        if (activeCloudProvider === 'firebase') {
          await upsertFirebaseProgress(user.id, {
            masteredTopics: next,
            masteredVocabIds,
            completedVocabDays,
          });
        } else if (activeCloudProvider === 'supabase' && supabase) {
          await upsertCloudMastered(user.id, next);
        }
      } catch {
        setSyncStatus('error');
      }
    }
  };

  const allVocabWords = React.useMemo(
    () => [...customVocabWords, ...preloadedVocab],
    [customVocabWords, preloadedVocab]
  );

  const toggleMasteredVocab = (wordId: string) => {
    setMasteredVocabIds((prev) => {
      const next = prev.includes(wordId) ? prev.filter((id) => id !== wordId) : [...prev, wordId];
      saveMasteredVocabIds(next);
      if (user && navigator.onLine && activeCloudProvider === 'firebase') {
        upsertFirebaseProgress(user.id, {
          masteredTopics,
          masteredVocabIds: next,
          completedVocabDays,
        }).catch(() => setSyncStatus('error'));
      }
      return next;
    });
  };

  const markVocabWordsMastered = (wordIds: string[], mastered = true) => {
    if (!wordIds.length) return;
    setMasteredVocabIds((prev) => {
      const targetSet = new Set(wordIds);
      const next = mastered
        ? Array.from(new Set([...prev, ...wordIds]))
        : prev.filter((id) => !targetSet.has(id));
      saveMasteredVocabIds(next);
      if (user && navigator.onLine && activeCloudProvider === 'firebase') {
        upsertFirebaseProgress(user.id, {
          masteredTopics,
          masteredVocabIds: next,
          completedVocabDays,
        }).catch(() => setSyncStatus('error'));
      }
      return next;
    });
  };

  const toggleCompletedVocabDay = (day: number, completed?: boolean) => {
    setCompletedVocabDays((prev) => {
      const exists = prev.includes(day);
      const shouldAdd = completed === undefined ? !exists : completed;
      const next = shouldAdd
        ? Array.from(new Set([...prev, day])).sort((a, b) => a - b)
        : prev.filter((d) => d !== day);
      saveCompletedVocabDays(next);
      if (user && navigator.onLine && activeCloudProvider === 'firebase') {
        upsertFirebaseProgress(user.id, {
          masteredTopics,
          masteredVocabIds,
          completedVocabDays: next,
        }).catch(() => setSyncStatus('error'));
      }
      return next;
    });
  };

  const addVocabWords = (words: VocabWord[]) => {
    if (!words.length) return;
    setCustomVocabWords((prev) => {
      const existingLower = new Set(
        [...prev, ...preloadedVocab].map((w) => `${w.topicId}:${w.word.toLowerCase()}`)
      );
      const unique = words.filter(
        (w) => !existingLower.has(`${w.topicId}:${w.word.toLowerCase()}`)
      );
      const next = [...unique, ...prev];
      saveCustomVocabWords(next);
      if (user && navigator.onLine && activeCloudProvider === 'firebase' && unique.length > 0) {
        upsertFirebaseCustomVocab(user.id, unique).catch(() => setSyncStatus('error'));
      }
      return next;
    });
  };

  const deleteCustomVocabWord = (wordId: string) => {
    setCustomVocabWords((prev) => {
      const next = prev.filter((w) => w.id !== wordId);
      saveCustomVocabWords(next);
      if (user && navigator.onLine && activeCloudProvider === 'firebase') {
        deleteFirebaseCustomVocab(user.id, wordId).catch(() => setSyncStatus('error'));
      }
      return next;
    });
  };

  const syncNow = async () => {
    if (user) await syncWithCloud(user);
  };

  const signIn = async (email: string, password: string) => {
    if (activeCloudProvider === 'firebase') {
      await firebaseSignInEmail(email, password);
      return;
    }
    if (activeCloudProvider === 'supabase' && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return;
    }
    throw new Error('Chưa cấu hình Firebase hoặc Supabase trong file .env');
  };

  const signUp = async (email: string, password: string) => {
    if (activeCloudProvider === 'firebase') {
      await firebaseSignUpEmail(email, password);
      return { needsConfirmation: false };
    }
    if (activeCloudProvider === 'supabase' && supabase) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      return { needsConfirmation: !data.session };
    }
    throw new Error('Chưa cấu hình Firebase hoặc Supabase trong file .env');
  };

  const signInWithGoogle = async () => {
    if (activeCloudProvider === 'firebase') {
      await firebaseSignInGoogle();
      return;
    }
    throw new Error('Đăng nhập bằng Google chỉ khả dụng khi cấu hình Firebase.');
  };

  const signOut = async () => {
    if (activeCloudProvider === 'firebase') {
      await firebaseSignOut();
    } else if (activeCloudProvider === 'supabase' && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        cloudProvider: activeCloudProvider,
        isCloudReady: activeCloudProvider !== 'local',
        syncStatus,
        syncMessage,
        isOnline,
        theme,
        toggleTheme,
        canInstallPwa: Boolean(deferredPrompt),
        installPwa,
        geminiSettings,
        updateGeminiSettings,
        activeGeminiModel,
        exerciseSets,
        attempts,
        masteredTopics,
        allVocabWords,
        masteredVocabIds,
        completedVocabDays,
        saveExerciseSet,
        deleteExerciseSet,
        recordAttempt,
        toggleMasteredTopic,
        toggleMasteredVocab,
        markVocabWordsMastered,
        toggleCompletedVocabDay,
        addVocabWords,
        deleteCustomVocabWord,
        syncNow,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
