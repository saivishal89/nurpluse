import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { apiUrl, isNativeApp } from './api';

export interface AuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL?: string | null;
}

interface LocalAccountRecord {
  uid: string;
  name: string;
  email: string;
  passwordHash: string;
}

const LOCAL_ACCOUNTS_KEY = 'nutripulse_local_accounts';
const LOCAL_CURRENT_USER_KEY = 'nutripulse_local_session_user';
const AUTH_CHANGE_EVENT = 'nutripulse-auth-changed';

let firebaseApp: FirebaseApp | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.apiKey !== 'YOUR_FIREBASE_API_KEY' &&
      firebaseConfig.projectId &&
      firebaseConfig.projectId !== 'your-project-id'
  );
}

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!firebaseApp) {
    firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return firebaseApp;
}

async function hashPassword(password: string): Promise<string> {
  const bytes = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function getLocalSessionUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_CURRENT_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function setLocalSessionUser(user: AuthUser | null) {
  if (user) {
    localStorage.setItem(LOCAL_CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(LOCAL_CURRENT_USER_KEY);
  }
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export async function fetchAuthStatus(): Promise<{
  user: AuthUser | null;
  googleOAuthConfigured: boolean;
  serverNeedsRestart?: boolean;
}> {
  try {
    const res = await fetch(apiUrl('/api/auth/me'), { credentials: 'include' });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { user: null, googleOAuthConfigured: false, serverNeedsRestart: true };
    }
    if (res.ok) {
      const data = (await res.json()) as {
        authenticated?: boolean;
        googleOAuthConfigured?: boolean;
        user?: AuthUser | null;
      };
      return {
        user: data.authenticated && data.user ? data.user : null,
        googleOAuthConfigured: Boolean(data.googleOAuthConfigured)
      };
    }
  } catch {
    // Fall back if offline
  }
  return { user: null, googleOAuthConfigured: false };
}

export async function signInWithGoogle(): Promise<void> {
  if (isNativeApp()) {
    throw new Error(
      'Google Sign-In is blocked inside Android WebViews by Google security policy. Please Sign Up / Login with Email & Password (or Local Guest Mode) in the mobile app, or open http://localhost:3000 in Chrome on PC for Google Sign-In.'
    );
  }

  const status = await fetchAuthStatus();
  if (status.serverNeedsRestart) {
    throw new Error(
      "Server restart required: press Ctrl + C in PowerShell, run 'npm run dev' again, and hard-refresh (Ctrl+Shift+R)."
    );
  }
  if (status.googleOAuthConfigured) {
    window.location.href = apiUrl('/api/auth/google');
    return;
  }

  const app = getFirebaseApp();
  if (app) {
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    return;
  }

  throw new Error('Google OAuth is not configured on the server.');
}

export async function signInWithEmail(email: string, password: string): Promise<AuthUser> {
  const cleanEmail = email.trim().toLowerCase();
  const app = getFirebaseApp();
  if (app) {
    const auth = getAuth(app);
    const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return {
      uid: result.user.uid,
      displayName: result.user.displayName,
      email: result.user.email,
      photoURL: result.user.photoURL
    };
  }

  const accounts = readLocalAccounts();
  const hash = await hashPassword(password);
  const found = accounts.find((a) => a.email === cleanEmail);
  if (!found || found.passwordHash !== hash) {
    throw new Error('Invalid email or password.');
  }
  const user: AuthUser = {
    uid: found.uid,
    displayName: found.name,
    email: found.email
  };
  setLocalSessionUser(user);
  return user;
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<AuthUser> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || cleanEmail.split('@')[0];

  const app = getFirebaseApp();
  if (app) {
    const auth = getAuth(app);
    const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (cleanName) {
      await updateProfile(result.user, { displayName: cleanName });
    }
    return {
      uid: result.user.uid,
      displayName: cleanName,
      email: result.user.email,
      photoURL: result.user.photoURL
    };
  }

  const accounts = readLocalAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    throw new Error('An account with this email already exists. Please Sign In.');
  }

  const passwordHash = await hashPassword(password);
  const record: LocalAccountRecord = {
    uid: `local:${Date.now()}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash
  };
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify([...accounts, record]));

  const user: AuthUser = {
    uid: record.uid,
    displayName: record.name,
    email: record.email
  };
  setLocalSessionUser(user);
  return user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const app = getFirebaseApp();
  if (app) {
    const auth = getAuth(app);
    await sendPasswordResetEmail(auth, email.trim());
    return;
  }
  throw new Error('Local accounts do not have email recovery. Create a new local account or sign in with Google.');
}

export async function signOutAccount(): Promise<void> {
  await fetch(apiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' }).catch(() => {});
  setLocalSessionUser(null);

  const app = getFirebaseApp();
  if (app) {
    const auth = getAuth(app);
    await signOut(auth);
  }
}

export function subscribeAuthState(callback: (user: AuthUser | null) => void): () => void {
  let cancelled = false;
  let firebaseUnsub: (() => void) | null = null;

  const emitCombined = async () => {
    const serverStatus = await fetchAuthStatus();
    if (cancelled) return;
    if (serverStatus.user) {
      callback(serverStatus.user);
      return;
    }

    const app = getFirebaseApp();
    if (app) {
      if (!firebaseUnsub) {
        const auth = getAuth(app);
        firebaseUnsub = onAuthStateChanged(auth, (fbUser) => {
          if (cancelled) return;
          if (fbUser) {
            callback({
              uid: fbUser.uid,
              displayName: fbUser.displayName,
              email: fbUser.email,
              photoURL: fbUser.photoURL
            });
          } else {
            callback(getLocalSessionUser());
          }
        });
      }
      return;
    }

    callback(getLocalSessionUser());
  };

  emitCombined();

  const onLocalAuthChange = () => {
    emitCombined();
  };
  window.addEventListener(AUTH_CHANGE_EVENT, onLocalAuthChange);

  return () => {
    cancelled = true;
    window.removeEventListener(AUTH_CHANGE_EVENT, onLocalAuthChange);
    firebaseUnsub?.();
  };
}
