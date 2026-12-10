import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import calendarFirebaseConfig from '../../firebase-calendar-config.json';

// Primary Firebase app for Firestore persistence and Admin RBAC Auth
const primaryApp = getApps().some((a) => a.name === '[DEFAULT]')
  ? getApp()
  : initializeApp(firebaseConfig);

export const db = getFirestore(primaryApp, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(primaryApp);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

// Secondary named Firebase app for Google Calendar Workspace OAuth (unique-moon-480823-e4)
const CALENDAR_APP_NAME = 'rht-calendar-oauth';
const calendarApp = getApps().some((a) => a.name === CALENDAR_APP_NAME)
  ? getApp(CALENDAR_APP_NAME)
  : initializeApp(calendarFirebaseConfig, CALENDAR_APP_NAME);

export const calendarAuth = getAuth(calendarApp);
export const calendarProvider = new GoogleAuthProvider();
export const CALENDAR_SCOPES = ['https://www.googleapis.com/auth/calendar.events'] as const;
for (const scope of CALENDAR_SCOPES) {
  calendarProvider.addScope(scope);
}

// Strict in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedCalendarAccessToken: string | null = null;
let cachedCalendarEmail: string | null = null;

onAuthStateChanged(calendarAuth, (user) => {
  if (!user) {
    cachedCalendarAccessToken = null;
    cachedCalendarEmail = null;
  }
});

export async function connectGoogleCalendar(): Promise<{ email: string | null; accessToken: string }> {
  const result = await signInWithPopup(calendarAuth, calendarProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Could not obtain Google Calendar access token.');
  }
  cachedCalendarAccessToken = credential.accessToken;
  cachedCalendarEmail = result.user.email;
  return { email: cachedCalendarEmail, accessToken: cachedCalendarAccessToken };
}

export function getCalendarAccessToken(): string | null {
  return cachedCalendarAccessToken;
}

export function getCalendarConnectedEmail(): string | null {
  return cachedCalendarEmail;
}

export async function disconnectGoogleCalendar(): Promise<void> {
  cachedCalendarAccessToken = null;
  cachedCalendarEmail = null;
  await signOut(calendarAuth);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleAuthProvider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
  cachedCalendarAccessToken = null;
  cachedCalendarEmail = null;
}

// Mandatory Firestore connection health probe
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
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
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
