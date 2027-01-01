import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { AlertCircle, Lock, LogOut, MailCheck, RefreshCw, Shield } from 'lucide-react';
import { ThemePrimaryButton } from '../components/SpiderButton';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
const COOLDOWN_SECONDS = 60;

interface AuthErrorResult {
  message: string;
  needsConfirmation: boolean;
}

function formatAuthError(err: unknown): AuthErrorResult {
  const anyErr = err as { code?: string; status?: number; message?: string } | null;
  const code = (anyErr?.code ?? '').toLowerCase();
  const msg = (anyErr?.message ?? '').toLowerCase();
  const status = anyErr?.status;

  if (
    code === 'over_email_send_rate_limit' ||
    status === 429 ||
    msg.includes('rate limit') ||
    msg.includes('too many requests')
  ) {
    return {
      message: 'Too many email requests. Please wait a minute before trying again.',
      needsConfirmation: false,
    };
  }

  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return {
      message:
        'Please confirm your email first using the link we sent you (check spam too).',
      needsConfirmation: true,
    };
  }

  if (
    msg.includes('smtp') ||
    msg.includes('error sending') ||
    code === 'unexpected_failure' ||
    status === 500 ||
    status === 503
  ) {
    return {
      message:
        'Could not send email right now. Please wait a moment and try again, or contact the admin.',
      needsConfirmation: false,
    };
  }

  return {
    message: err instanceof Error ? err.message : 'Authentication failed.',
    needsConfirmation: false,
  };
}

export function LoginPage() {
  const {
    user,
    isAdmin,
    isRecovery,
    viewMode,
    setViewMode,
    loading,
    signInWithEmail,
    signUpWithEmail,
    signInWithMagicLink,
    resendConfirmationEmail,
    sendPasswordReset,
    signOut,
  } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup' | 'magic' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showResendConfirm, setShowResendConfirm] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [captchaToken, setCaptchaToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const turnstileRef = useRef<TurnstileInstance | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSeconds]);

  const resetCaptcha = () => {
    setCaptchaToken('');
    turnstileRef.current?.reset();
  };

  if (isRecovery) {
    return <Navigate to="/reset-password" replace />;
  }

  if (user && !loading) {
    if (viewMode === 'member') {
      return <Navigate to="/" replace />;
    }
    if (viewMode === 'admin' && isAdmin) {
      return <Navigate to="/admin" replace />;
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((mode === 'magic' || mode === 'forgot') && cooldownSeconds > 0) return;

    setError('');
    setSuccessMsg('');
    setShowResendConfirm(false);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password, captchaToken || undefined);
      } else if (mode === 'signup') {
        await signUpWithEmail(name, email, password, captchaToken || undefined);
        setSuccessMsg(
          'Check your email (and spam folder) for a confirmation link. Once confirmed, your account will await admin approval.'
        );
      } else if (mode === 'magic') {
        await signInWithMagicLink(email, captchaToken || undefined);
        setSuccessMsg('Magic link sent! Check your email (and spam folder) to sign in.');
        setCooldownSeconds(COOLDOWN_SECONDS);
      } else {
        await sendPasswordReset(email, captchaToken || undefined);
        setSuccessMsg('Password reset link sent! Check your email (and spam folder).');
        setCooldownSeconds(COOLDOWN_SECONDS);
      }
    } catch (err) {
      const parsed = formatAuthError(err);
      setError(parsed.message);
      setShowResendConfirm(parsed.needsConfirmation);
    } finally {
      resetCaptcha();
      setSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim() || cooldownSeconds > 0) return;
    setError('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await resendConfirmationEmail(email, captchaToken || undefined);
      setSuccessMsg(
        'Check your email (and spam folder) for a confirmation link. Once confirmed, your account will await admin approval.'
      );
      setShowResendConfirm(false);
      setCooldownSeconds(COOLDOWN_SECONDS);
    } catch (err) {
      const parsed = formatAuthError(err);
      setError(parsed.message);
    } finally {
      resetCaptcha();
      setSubmitting(false);
    }
  };

  const isAdminLogin = viewMode === 'admin';
  const isEmailCoolingDown = (mode === 'magic' || mode === 'forgot') && cooldownSeconds > 0;

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto h-10 w-10 rounded-xl bg-accent text-white flex items-center justify-center font-bold text-sm">
            27
          </div>
          <h1 className="text-xl font-semibold text-primary">
            {isAdminLogin ? '2027 Admin Portal' : '2027 Personal Tracker'}
          </h1>
          <p className="text-xs text-secondary">
            {isAdminLogin
              ? 'Sign in with an administrator account.'
              : 'Track your habits, sleep, mood, and daily wins.'}
          </p>
        </div>

        <div className="rounded-xl border border-subtle bg-canvas px-3.5 py-2.5 text-xs text-secondary flex items-start gap-2">
          <Lock className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
          <span>
            This website is invite-only. Your email must be approved by an admin before you can
            access the tracker.
          </span>
        </div>

        {!isSupabaseConfigured && (
          <div className="rounded-xl border border-warning/40 bg-accent-soft p-3.5 text-xs text-primary flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Supabase not configured</p>
              <p className="text-secondary mt-0.5">
                Copy <code className="font-mono">.env.example</code> to{' '}
                <code className="font-mono">.env.local</code> and add your{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          </div>
        )}

        {user && !loading && isAdminLogin && !isAdmin && (
          <div className="rounded-xl border border-danger/40 bg-canvas p-3.5 text-xs space-y-2.5">
            <p className="text-danger font-medium">
              This account does not have admin access.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-subtle bg-surface hover:bg-surface-hover text-primary font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('member')}
                className="px-3 py-1.5 rounded-lg bg-accent text-white font-medium hover:opacity-90"
              >
                Member Sign In
              </button>
            </div>
          </div>
        )}

        {isAdminLogin && !user && (
          <div className="rounded-xl border border-accent/30 bg-accent-soft px-3.5 py-2.5 text-xs text-primary flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-medium">
              <Shield className="w-3.5 h-3.5 text-accent shrink-0" />
              Admin Sign In mode
            </span>
            <button
              type="button"
              onClick={() => setViewMode('member')}
              className="text-secondary hover:text-primary underline shrink-0"
            >
              Back to Member Login
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-danger/40 bg-canvas p-3 text-xs text-danger space-y-2">
            <p>{error}</p>
            {showResendConfirm && (
              <button
                type="button"
                disabled={
                  submitting ||
                  cooldownSeconds > 0 ||
                  (Boolean(turnstileSiteKey) && !captchaToken)
                }
                onClick={() => void handleResendConfirmation()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-subtle bg-surface hover:bg-surface-hover text-primary font-medium disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {cooldownSeconds > 0
                    ? `Resend in ${cooldownSeconds}s`
                    : 'Resend confirmation email'}
                </span>
              </button>
            )}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-success/40 bg-accent-soft p-3 text-xs text-primary flex items-start gap-2">
            <MailCheck className="w-4 h-4 text-success shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-3 rounded-xl border border-subtle bg-canvas p-1 gap-1">
          {(
            [
              { key: 'signin', label: 'Password' },
              { key: 'magic', label: 'Magic Link' },
              { key: 'signup', label: 'Sign Up' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setMode(item.key);
                setError('');
                setSuccessMsg('');
                setShowResendConfirm(false);
              }}
              className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mode === item.key
                  ? 'bg-surface text-primary shadow-xs border border-subtle'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-secondary mb-1">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-secondary mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>

          {mode !== 'magic' && mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-secondary">Password</label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setSuccessMsg('');
                      setShowResendConfirm(false);
                    }}
                    className="text-[11px] text-accent hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>
          )}

          {turnstileSiteKey && (
            <div className="flex justify-center pt-1">
              <Turnstile
                ref={turnstileRef}
                siteKey={turnstileSiteKey}
                onSuccess={(token) => setCaptchaToken(token)}
                onExpire={() => setCaptchaToken('')}
                onError={() => setCaptchaToken('')}
              />
            </div>
          )}

          <ThemePrimaryButton
            type="submit"
            disabled={
              !isSupabaseConfigured ||
              submitting ||
              isEmailCoolingDown ||
              (Boolean(turnstileSiteKey) && !captchaToken)
            }
            className="w-full py-2.5 rounded-xl text-sm font-semibold"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
              ? 'Sign In'
              : mode === 'magic'
              ? cooldownSeconds > 0
                ? `Resend in ${cooldownSeconds}s`
                : 'Send Magic Link'
              : mode === 'forgot'
              ? cooldownSeconds > 0
                ? `Resend in ${cooldownSeconds}s`
                : 'Send reset link'
              : 'Create Account'}
          </ThemePrimaryButton>

          {mode === 'forgot' && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-xs text-secondary hover:text-primary underline"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </form>

        {!isAdminLogin && (
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => {
                setViewMode('admin');
                setError('');
                setSuccessMsg('');
                setShowResendConfirm(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs text-secondary hover:text-primary transition-colors"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Sign In</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
