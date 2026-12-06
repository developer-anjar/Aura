import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuraLogo } from '@/components/brand/AuraLogo';
import { Button } from '@/components/ui/Button';
import { AuthFlowError, useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/services/supabaseClient';
import { isFirebaseConfigured } from '@/services/firebaseClient';

export function SignInPage() {
  const { signIn, signInWithFirebaseGoogle, resendSignupConfirmation, firebaseRedirectError } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [firebaseSubmitting, setFirebaseSubmitting] = useState(false);
  const [emailConfirmationNeeded, setEmailConfirmationNeeded] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');
  const signupNotice =
    typeof (location.state as { signupNotice?: unknown } | null)?.signupNotice === 'string'
      ? (location.state as { signupNotice: string }).signupNotice
      : '';
  const visibleError = error || firebaseRedirectError;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setEmailConfirmationNeeded(false);
    setResendMessage('');
    setResendError('');
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sign-in failed.');
      setEmailConfirmationNeeded(reason instanceof AuthFlowError && reason.code === 'EMAIL_NOT_CONFIRMED');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFirebaseGoogleSignIn = async () => {
    setError('');
    setEmailConfirmationNeeded(false);
    setResendMessage('');
    setResendError('');
    setFirebaseSubmitting(true);
    try {
      await signInWithFirebaseGoogle();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Firebase Google sign-in failed.');
      setFirebaseSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim() || resending) return;
    setResending(true);
    setResendMessage('');
    setResendError('');
    try {
      await resendSignupConfirmation(email);
      setResendMessage(`If this account still needs confirmation, Supabase sent a new link to ${email.trim()}.`);
    } catch (reason) {
      setResendError(reason instanceof Error ? reason.message : 'Could not resend the confirmation email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-aura-bg px-4">
      <section className="w-full max-w-sm rounded-card border border-aura-border bg-aura-card p-7">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-aura-lavender/30 bg-aura-lavender-bg">
            <AuraLogo size={23} />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-aura-text">Sign in to AURA</h1>
            <p className="text-xs text-aura-text-secondary">Use your team account.</p>
          </div>
        </div>
        {signupNotice && (
          <p role="status" className="mb-4 rounded-xl border border-aura-lavender/30 bg-aura-lavender-bg px-3 py-2.5 text-xs leading-relaxed text-aura-lavender">
            {signupNotice}
          </p>
        )}
        {!isSupabaseConfigured ? (
          <p role="alert" className="text-sm text-aura-error">
            Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the frontend environment to use AURA authentication.
          </p>
        ) : (
          <div className="space-y-4">
            {visibleError && <p role="alert" className="text-xs text-aura-error">{visibleError}</p>}
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={submitting || firebaseSubmitting}
              onClick={() => void handleFirebaseGoogleSignIn()}
            >
              <span aria-hidden="true" className="font-semibold text-[#4285F4]">G</span>
              {firebaseSubmitting ? 'Connecting to Google...' : 'Continue with Google'}
            </Button>
            {!isFirebaseConfigured && (
              <p role="status" className="text-xs text-aura-text-muted">
                Google sign-in needs Firebase client settings in the frontend environment.
              </p>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3 py-1" aria-hidden="true">
              <span className="h-px flex-1 bg-aura-border" />
              <span className="text-[11px] text-aura-text-muted">or use email</span>
              <span className="h-px flex-1 bg-aura-border" />
            </div>
            <label className="block text-xs font-medium text-aura-text-secondary">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-btn border border-aura-border bg-aura-input px-3 text-sm text-aura-text focus:border-aura-orange/60 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-aura-text-secondary">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-btn border border-aura-border bg-aura-input px-3 text-sm text-aura-text focus:border-aura-orange/60 focus:outline-none"
              />
            </label>
            {emailConfirmationNeeded && (
              <div className="space-y-2">
                <p className="text-xs leading-relaxed text-aura-text-secondary">
                  Use the newest confirmation link for this Supabase project. If you already confirmed it, check that AURA is configured for the same Supabase project that sent the email.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  disabled={resending || submitting}
                  onClick={() => void handleResendConfirmation()}
                >
                  {resending ? 'Sending confirmation...' : 'Resend confirmation email'}
                </Button>
                {resendMessage && <p role="status" className="text-xs text-aura-lavender">{resendMessage}</p>}
                {resendError && <p role="alert" className="text-xs text-aura-error">{resendError}</p>}
              </div>
            )}
            <Button className="w-full" type="submit" variant="primary" disabled={submitting || firebaseSubmitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
            </form>
          </div>
        )}
        {isSupabaseConfigured && (
          <p className="mt-5 text-center text-xs text-aura-text-secondary">
            New to AURA?{' '}
            <Link to="/signup" className="font-medium text-aura-orange hover:underline">
              Create an account
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
