import { createContext, useContext, type ReactNode } from 'react';

export interface AuthUser {
  id: string;
  email: string | undefined;
  user_metadata: { name?: string };
}

interface AuthContextValue {
  session: null;
  user: AuthUser;
  loading: false;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithFirebaseGoogle: () => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<boolean>;
  resendSignupConfirmation: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  firebaseRedirectError: string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const demoUser: AuthUser = {
  id: 'demo-user-anjar',
  email: 'anjar@auraops.dev',
  user_metadata: { name: 'Anjar Alam' },
};

async function authenticationDisabled(): Promise<never> {
  throw new Error('Authentication is disabled in AURA local demo mode.');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const value: AuthContextValue = {
    session: null,
    user: demoUser,
    loading: false,
    signIn: async () => authenticationDisabled(),
    signInWithFirebaseGoogle: authenticationDisabled,
    signUp: async () => authenticationDisabled(),
    resendSignupConfirmation: async () => authenticationDisabled(),
    signOut: async () => undefined,
    firebaseRedirectError: null,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
