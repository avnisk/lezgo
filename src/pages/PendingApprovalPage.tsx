import { Navigate } from 'react-router-dom';
import { Clock, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { ThemePrimaryButton } from '../components/SpiderButton';
import { useAuth } from '../context/AuthContext';

export function PendingApprovalPage() {
  const { user, profile, isAdmin, signOut, refreshAuthState } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdmin || profile?.status === 'approved') {
    return <Navigate to="/" replace />;
  }

  const isRejected = profile?.status === 'rejected';

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-accent-soft flex items-center justify-center text-accent">
          {isRejected ? (
            <ShieldAlert className="w-6 h-6 text-danger" />
          ) : (
            <Clock className="w-6 h-6" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold text-primary">
            {isRejected ? 'Access denied' : 'Account pending admin approval'}
          </h1>
          <p className="text-sm text-secondary leading-relaxed">
            {isRejected
              ? 'Your access request was not approved or has been revoked by the administrator.'
              : `Signed in as ${user.email}. Your email is confirmed and waiting for manual approval from an admin.`}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          {!isRejected && (
            <ThemePrimaryButton
              type="button"
              onClick={() => void refreshAuthState()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh status</span>
            </ThemePrimaryButton>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-subtle bg-canvas hover:bg-surface-hover text-xs font-medium text-primary"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
