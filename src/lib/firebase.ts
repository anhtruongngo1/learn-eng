import { getApp, getApps, initializeApp, FirebaseApp } from 'firebase/app';
import {
  Auth,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { ExerciseSet, PracticeAttempt } from '../types';
import { VocabWord } from '../data/vocabTopics';

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() || '',
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() || '',
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() || '',
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() || '',
  messagingSenderId:
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() || '',
  appId: (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.includes('your-firebase') &&
    !firebaseConfig.projectId.includes('your-project')
);

let app: FirebaseApp | null = null;
export let firebaseAuth: Auth | null = null;
export let firestoreDb: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  firebaseAuth = getAuth(app);
  firestoreDb = getFirestore(app);
}

export function formatFirebaseError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản.';
    case 'auth/weak-password':
      return 'Mật khẩu quá yếu (cần tối thiểu 6 ký tự).';
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/popup-closed-by-user':
      return 'Bạn đã đóng cửa sổ đăng nhập Google.';
    case 'auth/operation-not-allowed':
      return 'Phương thức đăng nhập này chưa được bật trong Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return `Tên miền "${window.location.hostname}" chưa được cấp phép. Hãy thêm vào Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'permission-denied':
      return 'Không có quyền ghi Firestore. Hãy dán file firebase/firestore.rules vào Firebase Console → Firestore → Rules.';
    default:
      return err instanceof Error ? err.message : 'Lỗi kết nối Firebase.';
  }
}

// ---------- Firebase Auth ----------

export async function firebaseSignInEmail(email: string, password: string) {
  if (!firebaseAuth) throw new Error('Firebase chưa được cấu hình trong file .env');
  try {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
  } catch (err) {
    throw new Error(formatFirebaseError(err));
  }
}

export async function firebaseSignUpEmail(email: string, password: string) {
  if (!firebaseAuth) throw new Error('Firebase chưa được cấu hình trong file .env');
  try {
    await createUserWithEmailAndPassword(firebaseAuth, email, password);
  } catch (err) {
    throw new Error(formatFirebaseError(err));
  }
}

export async function firebaseSignInGoogle() {
  if (!firebaseAuth) throw new Error('Firebase chưa được cấu hình trong file .env');
  try {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(firebaseAuth, provider);
  } catch (err) {
    throw new Error(formatFirebaseError(err));
  }
}

export async function firebaseSignOut() {
  if (!firebaseAuth) return;
  await fbSignOut(firebaseAuth);
}

// ---------- Cloud Firestore Sync ----------

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function fetchFirebaseCloudData(uid: string) {
  if (!firestoreDb) return null;

  const [setsSnap, attemptsSnap, vocabSnap, progressSnap] = await Promise.all([
    getDocs(collection(firestoreDb, 'users', uid, 'exerciseSets')),
    getDocs(collection(firestoreDb, 'users', uid, 'practiceAttempts')),
    getDocs(collection(firestoreDb, 'users', uid, 'customVocab')),
    getDoc(doc(firestoreDb, 'users', uid, 'profile', 'progress')),
  ]);

  const sets: ExerciseSet[] = setsSnap.docs.map((d) => ({
    ...(d.data() as ExerciseSet),
    id: d.id,
    synced: true,
  }));

  const attempts: PracticeAttempt[] = attemptsSnap.docs.map((d) => ({
    ...(d.data() as PracticeAttempt),
    id: d.id,
    synced: true,
  }));

  const customVocab: VocabWord[] = vocabSnap.docs.map((d) => ({
    ...(d.data() as VocabWord),
    id: d.id,
  }));

  const progressData = progressSnap.exists() ? progressSnap.data() : {};
  const masteredTopics: string[] = Array.isArray(progressData.masteredTopics)
    ? progressData.masteredTopics
    : [];
  const masteredVocabIds: string[] = Array.isArray(progressData.masteredVocabIds)
    ? progressData.masteredVocabIds
    : [];
  const completedVocabDays: number[] = Array.isArray(progressData.completedVocabDays)
    ? progressData.completedVocabDays.filter((d: unknown): d is number => typeof d === 'number')
    : [];

  return {
    sets,
    attempts,
    customVocab,
    masteredTopics,
    masteredVocabIds,
    completedVocabDays,
  };
}

export async function upsertFirebaseExerciseSet(uid: string, set: ExerciseSet) {
  if (!firestoreDb) return;
  const ref = doc(firestoreDb, 'users', uid, 'exerciseSets', set.id);
  await setDoc(ref, stripUndefined({ ...set, synced: true }), { merge: true });
}

export async function deleteFirebaseExerciseSet(uid: string, setId: string) {
  if (!firestoreDb) return;
  await deleteDoc(doc(firestoreDb, 'users', uid, 'exerciseSets', setId));
}

export async function upsertFirebaseAttempt(uid: string, attempt: PracticeAttempt) {
  if (!firestoreDb) return;
  const ref = doc(firestoreDb, 'users', uid, 'practiceAttempts', attempt.id);
  await setDoc(ref, stripUndefined({ ...attempt, synced: true }), { merge: true });
}

export async function upsertFirebaseProgress(
  uid: string,
  payload: {
    masteredTopics: string[];
    masteredVocabIds: string[];
    completedVocabDays?: number[];
  }
) {
  if (!firestoreDb) return;
  const ref = doc(firestoreDb, 'users', uid, 'profile', 'progress');
  await setDoc(
    ref,
    {
      masteredTopics: payload.masteredTopics,
      masteredVocabIds: payload.masteredVocabIds,
      ...(payload.completedVocabDays ? { completedVocabDays: payload.completedVocabDays } : {}),
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function upsertFirebaseCustomVocab(uid: string, words: VocabWord[]) {
  if (!firestoreDb || words.length === 0) return;
  // Firestore batch tối đa 500 lệnh/lượt
  for (let i = 0; i < words.length; i += 400) {
    const chunk = words.slice(i, i + 400);
    const batch = writeBatch(firestoreDb);
    for (const w of chunk) {
      const ref = doc(firestoreDb, 'users', uid, 'customVocab', w.id);
      batch.set(ref, stripUndefined(w), { merge: true });
    }
    await batch.commit();
  }
}

export async function deleteFirebaseCustomVocab(uid: string, wordId: string) {
  if (!firestoreDb) return;
  await deleteDoc(doc(firestoreDb, 'users', uid, 'customVocab', wordId));
}
