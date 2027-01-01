import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { ThemePrimaryButton } from '../components/SpiderButton';
import { useAuth } from '../context/AuthContext';

export function ResetPasswordPage() {
  const { user, loading, updatePassword, clearRecovery } = useAuth();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      navigate('/', { replace: true });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [success, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      clearRecovery();
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 sm:p-8 space-y-5 shadow-sm">
        <div className="space-y-1.5 text-center">
          <div className="mx-auto h-10 w-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold text-primary">Reset Password</h1>
          <p className="text-xs text-secondary">
            Choose a new password for your 2027 Tracker account.
          </p>
        </div>

        {loading ? (
          <div className="py-6 text-center text-xs text-secondary">
            Verifying reset link...
          </div>
        ) : success ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-success/40 bg-accent-soft p-3.5 text-xs text-primary flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
              <span>Password updated! You can now sign in.</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/', { replace: true })}
              className="w-full py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90"
            >
              Continue
            </button>
          </div>
        ) : !user ? (
          <div className="space-y-4 text-center">
            <p className="text-xs text-secondary">
              This password reset link is invalid or has expired. Please request a new one.
            </p>
            <Link
              to="/login"
              className="inline-block px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="rounded-xl border border-danger/40 bg-canvas p-3 text-xs text-danger">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-secondary mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-secondary mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
              />
            </div>

            <ThemePrimaryButton
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-xl text-sm font-semibold"
            >
              {submitting ? 'Updating...' : 'Update Password'}
            </ThemePrimaryButton>
          </form>
        )}
      </div>
    </div>
  );
}
