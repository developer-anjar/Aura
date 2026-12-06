import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { supabase } from '@/services/supabaseClient';
import { apiRequest } from '@/services/apiClient';
import { firebaseAuth } from '@/services/firebaseClient';
import { isPrototypeMode } from '@/services/prototypeMode';

export interface AuthUser {
  id: string;
  email: string | undefined;
  user_metadata: { name?: string };
}

interface AuthContextValue {
  session: Session | null;
  user: AuthUser | User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithFirebaseGoogle: () => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<boolean>;
  resendSignupConfirmation: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  firebaseRedirectError: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const prototypeUser: AuthUser = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'prototype@localhost',
  user_metadata: { name: 'Local Prototype' },
};

interface FirebaseIdentityResponse {
  success: true;
  data: {
    id: string;
    email: string | null;
    name: string;
  };
}

function firebaseErrorMessage(reason: unknown): string {
  const code =
    typeof reason === 'object' && reason !== null && 'code' in reason
      ? String(reason.code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled.';
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `This domain is not authorized in Firebase Authentication. Add ${window.location.hostname} to Firebase Authentication authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Google sign-in is disabled for this Firebase project. Enable the Google provider in Firebase Console.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists for this email with a different sign-in method.';
    case 'auth/network-request-failed':
      return 'Could not reach Firebase Authentication. Check your network and try again.';
    case 'auth/invalid-api-key':
      return 'Firebase rejected the frontend API key. Check VITE_FIREBASE_API_KEY in the frontend environment.';
    case 'auth/configuration-not-found':
      return 'Firebase Authentication is not configured for this project. Enable Email/Password or Google in Firebase Console and enable the Identity Toolkit API.';
    default:
      return reason instanceof Error ? reason.message : 'Google sign-in failed. Please try again.';
  }
}

async function resolveFirebaseIdentity(user: FirebaseUser): Promise<AuthUser> {
  const response = await apiRequest<FirebaseIdentityResponse>('/auth/me');
  return {
    id: response.data.id,
    email: response.data.email ?? user.email ?? undefined,
    user_metadata: { name: response.data.name || user.displayName || undefined },
  };
}

export class AuthFlowError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AuthFlowError';
  }
}

function getAuthRedirectUrl(): string {
  if (import.meta.env.PROD && !/^https:\/\//i.test(import.meta.env.VITE_SUPABASE_URL ?? '')) {
    throw new Error('Production authentication requires an HTTPS Supabase URL.');
  }
  return `${window.location.origin}/login`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [firebaseIdentity, setFirebaseIdentity] = useState<AuthUser | null>(null);
  const [firebaseRedirectError, setFirebaseRedirectError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isPrototypeMode && Boolean(supabase || firebaseAuth));

  const completeFirebaseLogin = async (firebaseUser: FirebaseUser) => {
    const identity = await resolveFirebaseIdentity(firebaseUser);
    if (supabase) {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw new Error('Unable to clear the previous Supabase session. Sign out and try Google again.');
    }
    setSession(null);
    setFirebaseIdentity(identity);
  };

  useEffect(() => {
    if (isPrototypeMode) return;
    if (!firebaseAuth) return;
    const auth = firebaseAuth;
    let active = true;
    setFirebaseRedirectError(null);
    void getRedirectResult(auth)
      .then(async (result) => {
        if (!active || !result?.user) return;
        try {
          await completeFirebaseLogin(result.user);
        } catch (reason) {
          if (!active) return;
          setFirebaseRedirectError(firebaseErrorMessage(reason));
          await firebaseSignOut(auth).catch(() => undefined);
        }
      })
      .catch((reason: unknown) => {
        if (active) setFirebaseRedirectError(firebaseErrorMessage(reason));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isPrototypeMode) return;
    if (!supabase && !firebaseAuth) {
      setLoading(false);
      return;
    }
    let active = true;
    let supabaseReady = !supabase;
    let firebaseReady = !firebaseAuth;
    let currentSession: Session | null = null;
    let currentFirebaseUser: FirebaseUser | null = null;
    let resolutionId = 0;
    let resolvingUid: string | null = null;

    const syncAuthState = () => {
      if (!active || !supabaseReady || !firebaseReady) return;
      if (currentFirebaseUser) {
        const firebaseUser = currentFirebaseUser;
        if (resolvingUid === firebaseUser.uid) return;
        resolvingUid = firebaseUser.uid;
        const currentResolutionId = ++resolutionId;
        setLoading(true);
        void resolveFirebaseIdentity(firebaseUser)
          .then((identity) => {
            if (!active || currentResolutionId !== resolutionId) return;
            setSession(null);
            setFirebaseIdentity(identity);
            setLoading(false);
          })
          .catch(async (error: unknown) => {
            console.error('Unable to restore Firebase session:', error);
            if (firebaseAuth && firebaseAuth.currentUser?.uid === firebaseUser.uid) {
              await firebaseSignOut(firebaseAuth).catch(() => undefined);
            }
            if (!active || currentResolutionId !== resolutionId) return;
            resolvingUid = null;
            setFirebaseIdentity(null);
            setSession(currentSession);
            setFirebaseRedirectError(
              error instanceof Error ? error.message : 'Could not restore the Firebase session. Check the AURA API configuration.',
            );
            setLoading(false);
          });
        return;
      }
      resolvingUid = null;
      resolutionId += 1;
      setFirebaseIdentity(null);
      setSession(currentSession);
      setLoading(false);
    };

    let unsubscribeSupabase: () => void = () => undefined;
    if (supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        currentSession = nextSession;
        supabaseReady = true;
        syncAuthState();
      });
      unsubscribeSupabase = () => listener.subscription.unsubscribe();
      void supabase.auth.getSession().then(({ data, error }) => {
        if (!active) return;
        if (error) console.error('Unable to restore Supabase session:', error.message);
        currentSession = data.session;
        supabaseReady = true;
        syncAuthState();
      });
    }

    const unsubscribeFirebase = firebaseAuth
      ? onAuthStateChanged(firebaseAuth, (nextUser) => {
          currentFirebaseUser = nextUser;
          firebaseReady = true;
          syncAuthState();
        })
      : () => undefined;

    return () => {
      active = false;
      resolutionId += 1;
      unsubscribeSupabase();
      unsubscribeFirebase();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    if (firebaseAuth?.currentUser) await firebaseSignOut(firebaseAuth);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error?.code === 'email_not_confirmed') {
      throw new AuthFlowError(
        'EMAIL_NOT_CONFIRMED',
        'Supabase has not confirmed this email for the configured AURA project.',
      );
    }
    if (error) throw new Error(error.message);
  };

  const signInWithFirebaseGoogle = async () => {
    if (!firebaseAuth) {
      throw new Error('Firebase Google sign-in is not configured. Add the VITE_FIREBASE_* values to the frontend environment.');
    }
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    setFirebaseRedirectError(null);
    try {
      const credential = await signInWithPopup(firebaseAuth, provider);
      await completeFirebaseLogin(credential.user);
    } catch (reason) {
      const code =
        typeof reason === 'object' && reason !== null && 'code' in reason
          ? String(reason.code)
          : '';
      if (code === 'auth/popup-blocked') {
        await signInWithRedirect(firebaseAuth, provider);
        return;
      }
      if (firebaseAuth.currentUser) await firebaseSignOut(firebaseAuth).catch(() => undefined);
      throw new Error(firebaseErrorMessage(reason));
    }
  };

  const signUp = async (name: string, email: string, password: string): Promise<boolean> => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    if (firebaseAuth?.currentUser) await firebaseSignOut(firebaseAuth);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    if (error) {
      const code = error.code?.toLowerCase() ?? '';
      const message = error.message.toLowerCase();
      if (code === 'user_already_exists' || message.includes('already registered') || message.includes('already exists')) {
        throw new Error('An account with this email already exists. Sign in instead.');
      }
      if (code.includes('rate_limit') || message.includes('too many requests')) {
        throw new Error('Too many signup attempts. Wait a little and try again.');
      }
      if (message.includes('redirect')) {
        throw new Error('Signup redirect is not allowed. Add this app URL to the Supabase Auth redirect allowlist.');
      }
      if (message.includes('password')) {
        throw new Error('The password does not meet the authentication requirements.');
      }
      if (message.includes('email')) {
        throw new Error('Enter a valid email address.');
      }
      throw new Error('Unable to create your account right now. Please try again.');
    }
    if (!data.user) throw new Error('Unable to create your account right now. Please try again.');
    return Boolean(data.session);
  };

  const resendSignupConfirmation = async (email: string) => {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: getAuthRedirectUrl() },
    });
    if (!error) return;
    if (error.code?.includes('rate_limit') || error.message.toLowerCase().includes('rate limit')) {
      throw new Error('A confirmation email was sent recently. Wait a little before requesting another.');
    }
    if (error.message.toLowerCase().includes('redirect')) {
      throw new Error('Signup redirect is not allowed. Add this app URL to the Supabase Auth redirect allowlist.');
    }
    throw new Error('Could not resend the confirmation email. Check the email address and try again.');
  };

  const signOut = async () => {
    if (firebaseAuth?.currentUser) await firebaseSignOut(firebaseAuth);
    setFirebaseIdentity(null);
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
    }
  };

  const user = isPrototypeMode ? prototypeUser : firebaseIdentity ?? session?.user ?? null;

  return (
    <AuthContext.Provider value={{ session, user, loading, signIn, signInWithFirebaseGoogle, signUp, resendSignupConfirmation, signOut, firebaseRedirectError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
