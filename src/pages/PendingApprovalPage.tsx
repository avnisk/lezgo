import { Navigate } from 'react-router-dom';
import { Clock, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function PendingApprovalPage() {
  const { user, profile, isAdmin, isAllowlisted, signOut, refreshAuthState } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isAdmin || (isAllowlisted && profile?.status !== 'blocked')) {
    return <Navigate to="/" replace />;
  }

  const isBlocked = profile?.status === 'blocked';

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-accent-soft flex items-center justify-center text-accent">
          {isBlocked ? (
            <ShieldAlert className="w-6 h-6 text-danger" />
          ) : (
            <Clock className="w-6 h-6" />
          )}
        </div>

        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold text-primary">
            {isBlocked ? 'Access Restricted' : 'Pending Approval'}
          </h1>
          <p className="text-sm text-secondary leading-relaxed">
            {isBlocked
              ? 'Your account has been restricted by the group administrator.'
              : `Signed in as ${user.email}. This is a small private group—ask the owner to add your email to the allowlist.`}
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          {!isBlocked && (
            <button
              type="button"
              onClick={() => void refreshAuthState()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Check Again</span>
            </button>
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
