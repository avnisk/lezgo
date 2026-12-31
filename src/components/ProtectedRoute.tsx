import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute() {
  const { user, profile, isAdmin, isRecovery, viewMode, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center text-secondary text-sm">
        Loading your workspace...
      </div>
    );
  }

  if (isRecovery) {
    return <Navigate to="/reset-password" replace />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (viewMode === 'admin') {
    if (!isAdmin) {
      return <Navigate to="/login" replace />;
    }
    if (location.pathname !== '/admin') {
      return <Navigate to="/admin" replace />;
    }
    return <Outlet />;
  }

  if (!isAdmin && profile?.status !== 'approved') {
    return <Navigate to="/pending" replace />;
  }

  return <Outlet />;
}
