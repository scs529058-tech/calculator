import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  signInAnonymously,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { HistoryItem } from '../types/math';

export interface UserProfile {
  uid: string;
  name: string;
  age: number | null;
  email: string;
  photoURL?: string;
  mathGoal?: string;
  theme?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Initialize Firestore with specific databaseId if configured
export const db = firebaseConfig.firestoreDatabaseId
  ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

/**
 * Sign in using Google popup
 */
export async function signInWithGoogle(): Promise<FirebaseUser> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

/**
 * Fallback guest sign in if popup is blocked in an iframe
 */
export async function signInAsGuest(): Promise<FirebaseUser> {
  const result = await signInAnonymously(auth);
  return result.user;
}

/**
 * Sign out
 */
export async function signOutUser(): Promise<void> {
  await fbSignOut(auth);
}

/**
 * Fetch user profile from Firestore
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (err) {
    console.error('Error fetching user profile:', err);
    return null;
  }
}

/**
 * Save / update user profile in Firestore
 */
export async function saveUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<void> {
  const userDocRef = doc(db, 'users', uid);
  await setDoc(
    userDocRef,
    {
      ...data,
      uid,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Subscribe to user history items from Firestore in real time
 */
export function subscribeUserHistory(
  uid: string,
  onUpdate: (items: HistoryItem[]) => void,
  onError?: (error: Error) => void
): () => void {
  const historyColRef = collection(db, 'users', uid, 'history');
  const q = query(historyColRef, orderBy('timestamp', 'desc'), limit(100));

  return onSnapshot(
    q,
    snapshot => {
      const items: HistoryItem[] = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          timestamp: data.timestamp || Date.now(),
          expression: data.expression || '',
          result: data.result || '',
          latex: data.latex,
          category: data.category || 'calc',
          steps: data.steps,
        };
      });
      onUpdate(items);
    },
    err => {
      console.warn('Firestore history subscription warning:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Add a new history calculation item to Firestore
 */
export async function addHistoryItemToFirestore(
  uid: string,
  item: Omit<HistoryItem, 'id' | 'timestamp'> & { timestamp?: number }
): Promise<string> {
  const historyColRef = collection(db, 'users', uid, 'history');
  const newDocRef = doc(historyColRef);
  const docId = newDocRef.id;

  const payload = {
    userId: uid,
    expression: item.expression,
    result: item.result,
    latex: item.latex || '',
    category: item.category || 'calc',
    timestamp: item.timestamp || Date.now(),
    steps: item.steps || [],
    createdAt: serverTimestamp(),
  };

  await setDoc(newDocRef, payload);
  return docId;
}

/**
 * Delete a single history item from Firestore
 */
export async function deleteHistoryItemFromFirestore(
  uid: string,
  itemId: string
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'history', itemId);
  await deleteDoc(docRef);
}

/**
 * Clear all history items for a user in Firestore
 */
export async function clearHistoryFromFirestore(
  uid: string,
  items: HistoryItem[]
): Promise<void> {
  const batch = writeBatch(db);
  items.forEach(item => {
    const docRef = doc(db, 'users', uid, 'history', item.id);
    batch.delete(docRef);
  });
  await batch.commit();
}

/**
 * Migrate local history to Firestore on first login
 */
export async function migrateLocalHistory(
  uid: string,
  localItems: HistoryItem[]
): Promise<void> {
  if (!localItems || localItems.length === 0) return;
  const batch = writeBatch(db);
  localItems.slice(0, 30).forEach(item => {
    const historyDocRef = doc(db, 'users', uid, 'history', item.id);
    batch.set(historyDocRef, {
      userId: uid,
      expression: item.expression,
      result: item.result,
      latex: item.latex || '',
      category: item.category || 'calc',
      timestamp: item.timestamp,
      steps: item.steps || [],
    });
  });
  try {
    await batch.commit();
  } catch (e) {
    console.warn('History migration skipped/failed:', e);
  }
}
