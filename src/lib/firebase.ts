import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAIL, type FirestoreErrorInfo, OperationType } from '../types';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isAdminEmail(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  return Boolean(email && emailVerified && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export function isOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code = typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'unavailable' ||
    message.includes('the client is offline') ||
    message.includes('could not reach cloud firestore backend') ||
    message.includes('backend didn\'t respond')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const message = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: message,
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getReadableErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed.error) {
      if (parsed.error.toLowerCase().includes('quota exceeded')) {
        return 'Daily database quota has been reached. Quota resets at midnight Pacific.';
      }
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Permission denied for this action. Please sign in with an authorized account.';
      }
      return parsed.error;
    }
  } catch {
    // Plain error message
  }
  if (raw.toLowerCase().includes('unauthorized-domain')) {
    const host =
      typeof window !== 'undefined' && window.location.hostname
        ? window.location.hostname
        : 'this domain';
    return `Domain "${host}" is not authorized for Google Sign-In. Add it in Firebase Console → Authentication → Settings → Authorized domains (project: ${firebaseConfig.projectId}).`;
  }
  if (raw.toLowerCase().includes('popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (raw.toLowerCase().includes('cancelled-popup-request')) {
    return 'Sign-in was cancelled. Please tap Continue with Google again.';
  }
  if (raw.toLowerCase().includes('popup-closed')) {
    return 'Sign-in window was closed before finishing.';
  }
  if (raw.toLowerCase().includes('quota exceeded')) {
    return 'Daily database quota has been reached. Quota resets at midnight Pacific.';
  }
  if (isOfflineError(error)) {
    return 'Unable to reach the database right now. Please check your internet connection and try again.';
  }
  return raw;
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        console.warn('Device is offline; Firestore will reconnect automatically when back online.');
      } else {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
}

void testConnection();
