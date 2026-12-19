import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  TwitterAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const twitterProvider = new TwitterAuthProvider();
export const facebookProvider = new FacebookAuthProvider();

export { serverTimestamp };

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
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<{ ok: boolean; offline: boolean }> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true, offline: false };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      return { ok: false, offline: true };
    }
    return { ok: true, offline: false };
  }
}

// Client-side progressive auth rate-limiting guard against brute-force bursts
const AUTH_THROTTLE_KEY = 'zero_auth_throttle_v1';

interface ThrottleState {
  failures: number;
  lockedUntilMs: number;
}

function readThrottle(): ThrottleState {
  try {
    const raw = localStorage.getItem(AUTH_THROTTLE_KEY);
    if (!raw) return { failures: 0, lockedUntilMs: 0 };
    const parsed = JSON.parse(raw) as Partial<ThrottleState>;
    return {
      failures: typeof parsed.failures === 'number' ? parsed.failures : 0,
      lockedUntilMs: typeof parsed.lockedUntilMs === 'number' ? parsed.lockedUntilMs : 0,
    };
  } catch {
    return { failures: 0, lockedUntilMs: 0 };
  }
}

function writeThrottle(state: ThrottleState): void {
  try {
    localStorage.setItem(AUTH_THROTTLE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function getAuthCooldownSeconds(): number {
  const st = readThrottle();
  const remaining = st.lockedUntilMs - Date.now();
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
}

function recordAuthFailure(): void {
  const st = readThrottle();
  const failures = st.failures + 1;
  let lockMs = 0;
  if (failures >= 8) lockMs = 60_000;
  else if (failures >= 5) lockMs = 30_000;
  else if (failures >= 3) lockMs = 10_000;
  writeThrottle({
    failures,
    lockedUntilMs: lockMs > 0 ? Date.now() + lockMs : 0,
  });
}

function clearAuthFailures(): void {
  writeThrottle({ failures: 0, lockedUntilMs: 0 });
}

function assertNotThrottled(isAr: boolean): void {
  const secs = getAuthCooldownSeconds();
  if (secs > 0) {
    const err = new Error(
      isAr
        ? `تم تقييد محاولات الدخول مؤقتاً للحماية. حاول بعد ${secs} ثانية.`
        : `Too many failed attempts. Please wait ${secs}s before trying again.`
    ) as Error & { code?: string };
    err.code = 'auth/client-throttled';
    throw err;
  }
}

export function validatePasswordComplexity(password: string, isAr: boolean): string | null {
  if (password.length < 8) {
    return isAr
      ? 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'
      : 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return isAr
      ? 'يجب أن تحتوي كلمة المرور على حرف كبير وحرف صغير ورقم.'
      : 'Password must include uppercase, lowercase, and at least one number.';
  }
  return null;
}

export function isEmailPasswordAccount(user: User | null): boolean {
  if (!user) return false;
  return user.providerData.some((p) => p.providerId === 'password');
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  clearAuthFailures();
  return result.user;
}

export async function signInWithTwitterPopup(): Promise<User> {
  const result = await signInWithPopup(auth, twitterProvider);
  clearAuthFailures();
  return result.user;
}

export async function signInWithFacebookPopup(): Promise<User> {
  const result = await signInWithPopup(auth, facebookProvider);
  clearAuthFailures();
  return result.user;
}

export async function signInWithEmail(email: string, password: string, isAr = false): Promise<User> {
  assertNotThrottled(isAr);
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), password);
    clearAuthFailures();
    return result.user;
  } catch (err) {
    recordAuthFailure();
    throw err;
  }
}

export async function signUpWithEmail(email: string, password: string, isAr = false): Promise<User> {
  assertNotThrottled(isAr);
  const weakMsg = validatePasswordComplexity(password, isAr);
  if (weakMsg) {
    const err = new Error(weakMsg) as Error & { code?: string };
    err.code = 'auth/weak-password';
    throw err;
  }
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  clearAuthFailures();
  await sendEmailVerification(result.user);
  return result.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('No signed-in user');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  return auth.currentUser;
}

export async function resetEmailPassword(email: string, isAr = false): Promise<void> {
  assertNotThrottled(isAr);
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    // Prevent email enumeration on password reset requests
    if (code === 'auth/user-not-found') {
      return;
    }
    recordAuthFailure();
    throw err;
  }
}

export function mapFirebaseAuthError(error: unknown, isAr: boolean): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';

  if (code === 'auth/client-throttled' && error instanceof Error) {
    return error.message;
  }

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return isAr ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.' : 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return isAr ? 'تم حظر النافذة المنبثقة. اسمح بالنوافذ المنبثقة ثم حاول مجددًا.' : 'Popup was blocked by the browser. Allow popups and try again.';
    case 'auth/operation-not-allowed':
      return isAr
        ? 'طريقة تسجيل الدخول هذه غير مفعّلة حالياً في إعدادات Firebase Authentication.'
        : 'This sign-in provider is not enabled yet in Firebase Authentication console.';
    case 'auth/account-exists-with-different-credential':
      return isAr
        ? 'يوجد حساب مسجل بهذا البريد الإلكتروني عبر مزود دخول آخر.'
        : 'An account already exists with this email using another sign-in method.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return isAr ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : 'Invalid email address or password.';
    case 'auth/email-already-in-use':
      return isAr ? 'هذا البريد الإلكتروني مستخدم بالفعل لحساب آخر.' : 'This email address is already registered.';
    case 'auth/weak-password':
      return error instanceof Error && error.message
        ? error.message
        : isAr
        ? 'يجب أن تتكون كلمة المرور من 8 أحرف وتشمل حرفاً كبيراً وصغيراً ورقماً.'
        : 'Password must be at least 8 characters and include uppercase, lowercase, and a number.';
    case 'auth/invalid-email':
      return isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return isAr ? 'محاولات كثيرة متتالية. يرجى الانتظار قليلاً ثم المحاولة.' : 'Too many attempts. Please wait a moment and try again.';
    default:
      return isAr
        ? 'تعذر إتمام تسجيل الدخول. تأكد من الاتصال وصلاحية المزود.'
        : 'Sign-in could not be completed. Check your connection and provider settings.';
  }
}

export async function signOutGoogle(): Promise<void> {
  await firebaseSignOut(auth);
}
