import { useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AuraLogo, SubtleAuraWave } from '@/components/brand/AuraLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/services/supabaseClient';

type SignupField = 'fullName' | 'email' | 'password' | 'confirmPassword';
type SignupErrors = Partial<Record<SignupField, string>>;

const passwordGuidance = 'Use at least 8 characters with an uppercase letter, a lowercase letter, and a number.';

export function SignUpPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const submissionInFlight = useRef(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<SignupErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = (): SignupErrors => {
    const errors: SignupErrors = {};
    if (!fullName.trim()) errors.fullName = 'Enter your full name.';
    else if (fullName.trim().length > 100) errors.fullName = 'Name must be 100 characters or fewer.';

    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) errors.password = 'Create a password.';
    else if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      errors.password = passwordGuidance;
    }

    if (!confirmPassword) errors.confirmPassword = 'Confirm your password.';
    else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submissionInFlight.current) return;
    setSubmitError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submissionInFlight.current = true;
    setSubmitting(true);
    try {
      const hasSession = await signUp(fullName.trim(), email.trim().toLowerCase(), password);
      setPassword('');
      setConfirmPassword('');
      if (hasSession) {
        navigate('/', { replace: true });
      } else {
        navigate('/login', {
          replace: true,
          state: {
            signupNotice: `Account created. Check ${email.trim()} for a verification link, then sign in.`,
          },
        });
      }
    } catch (reason) {
      setSubmitError(reason instanceof Error ? reason.message : 'Unable to create your account. Please try again.');
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-aura-bg px-4 py-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full bg-aura-orange/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-8 h-80 w-80 rounded-full bg-aura-lavender/10 blur-3xl" />
      <SubtleAuraWave className="pointer-events-none absolute inset-x-0 bottom-0 h-28 opacity-70" />

      <section className="relative w-full max-w-md rounded-card border border-aura-border bg-aura-card/95 p-6 shadow-2xl shadow-black/20 sm:p-8">
        <header className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-aura-lavender/30 bg-aura-lavender-bg">
            <AuraLogo size={26} />
          </div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-aura-lavender">
            AURA Workspace
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-aura-text">
            Your team’s work, in sync.
          </h1>
          <p className="mt-2 text-sm text-aura-text-secondary">
            Create an account to bring your projects and team into focus.
          </p>
        </header>

        {!isSupabaseConfigured ? (
          <p role="alert" className="rounded-xl border border-aura-error/30 bg-aura-error/10 p-3 text-sm text-aura-error">
            Signup is unavailable because Supabase authentication is not configured. Set the frontend Supabase environment variables.
          </p>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <label htmlFor="signup-full-name" className="block text-xs font-medium text-aura-text-secondary">
              Full name
              <Input
                id="signup-full-name"
                name="name"
                autoComplete="name"
                required
                maxLength={100}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={fieldErrors.fullName ? 'signup-full-name-error' : undefined}
                className="mt-1.5"
              />
              {fieldErrors.fullName && <span id="signup-full-name-error" className="mt-1 block text-xs text-aura-error">{fieldErrors.fullName}</span>}
            </label>

            <label htmlFor="signup-email" className="block text-xs font-medium text-aura-text-secondary">
              Email
              <Input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
                className="mt-1.5"
              />
              {fieldErrors.email && <span id="signup-email-error" className="mt-1 block text-xs text-aura-error">{fieldErrors.email}</span>}
            </label>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-medium text-aura-text-secondary">
                Password
              </label>
              <span className="relative mt-1.5 block">
                <Input
                  id="signup-password"
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'signup-password-error' : 'signup-password-guidance'}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-1 flex w-9 items-center justify-center rounded-lg text-aura-text-muted transition-colors hover:text-aura-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aura-orange/60"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
              {fieldErrors.password ? (
                <span id="signup-password-error" className="mt-1 block text-xs text-aura-error">{fieldErrors.password}</span>
              ) : (
                <span id="signup-password-guidance" className="mt-1 block text-[11px] text-aura-text-muted">{passwordGuidance}</span>
              )}
            </div>

            <div>
              <label htmlFor="signup-confirm-password" className="block text-xs font-medium text-aura-text-secondary">
                Confirm password
              </label>
              <span className="relative mt-1.5 block">
                <Input
                  id="signup-confirm-password"
                  name="confirm-password"
                  type={showConfirmation ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={fieldErrors.confirmPassword ? 'signup-confirm-password-error' : undefined}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmation((visible) => !visible)}
                  aria-label={showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'}
                  aria-pressed={showConfirmation}
                  className="absolute inset-y-0 right-1 flex w-9 items-center justify-center rounded-lg text-aura-text-muted transition-colors hover:text-aura-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aura-orange/60"
                >
                  {showConfirmation ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
              {fieldErrors.confirmPassword && <span id="signup-confirm-password-error" className="mt-1 block text-xs text-aura-error">{fieldErrors.confirmPassword}</span>}
            </div>

            {submitError && (
              <p role="alert" className="rounded-xl border border-aura-error/30 bg-aura-error/10 px-3 py-2.5 text-xs text-aura-error">
                {submitError}
              </p>
            )}

            <Button className="w-full" type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-aura-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-aura-orange hover:underline">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
