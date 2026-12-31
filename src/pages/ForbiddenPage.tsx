import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';

export function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-8 text-center space-y-4">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-accent-soft flex items-center justify-center text-danger">
          <ShieldOff className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-semibold text-primary">403 — Forbidden</h1>
        <p className="text-sm text-secondary">
          You do not have permission to view this page.
        </p>
        <Link
          to="/"
          className="inline-block px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
        >
          Back to Today
        </Link>
      </div>
    </div>
  );
}
