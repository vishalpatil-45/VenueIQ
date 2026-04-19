import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getDatabase, ref, onValue, off, set, push } from 'firebase/database';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  authDomain: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`,
  storageBucket: `${import.meta.env.VITE_FIREBASE_PROJECT_ID}.appspot.com`,
  messagingSenderId: '',
  appId: '',
};

let app;
let auth;
let database;

try {
  if (getApps().length === 0) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0];
  }
  auth = getAuth(app);
  database = getDatabase(app);
  console.log('[Firebase Client] Initialized');
} catch (err) {
  console.warn('[Firebase Client] Init failed (check VITE_ env vars):', err.message);
}

export { auth, database };

/**
 * Sign in anonymously for demo purposes.
 */
export async function signInAnon() {
  if (!auth) return null;
  try {
    const result = await signInAnonymously(auth);
    const token = await result.user.getIdToken();
    localStorage.setItem('venueiq_token', token);
    console.log('[Firebase] Signed in anonymously');
    return result.user;
  } catch (err) {
    console.warn('[Firebase] Anonymous auth failed:', err.message);
    return null;
  }
}

/**
 * Subscribe to a Firebase Realtime Database path.
 * @returns {function} unsubscribe function
 */
export function subscribeToPath(path, callback) {
  if (!database) return () => {};
  const dbRef = ref(database, path);
  onValue(dbRef, (snapshot) => {
    callback(snapshot.val());
  });
  return () => off(dbRef);
}

/**
 * Write data to a Firebase path.
 */
export async function writeToPath(path, data) {
  if (!database) throw new Error('Firebase not initialized');
  await set(ref(database, path), data);
}

/**
 * Push data to a Firebase list path.
 */
export async function pushToPath(path, data) {
  if (!database) throw new Error('Firebase not initialized');
  const result = await push(ref(database, path), data);
  return result.key;
}

export default app;
