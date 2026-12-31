import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  LogOut,
  Moon,
  Shield,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { dataAdapter } from '../services/dataAdapter';

export function Layout() {
  const { user, profile, isAdmin, viewMode, signOut } = useAuth();
  const isAdminSession = viewMode === 'admin' && isAdmin;
  const { theme, toggleTheme } = useTheme();
  const [announcement, setAnnouncement] = useState<string>('');
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    dataAdapter
      .getAppConfig()
      .then((cfg) => {
        if (active && cfg.announcement) {
          setAnnouncement(cfg.announcement);
        }
      })
      .catch(() => {
        // Ignore config fetch failure on initial setup
      });
    return () => {
      active = false;
    };
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-accent-soft text-accent'
        : 'text-secondary hover:text-primary hover:bg-surface-hover'
    }`;

  return (
    <div className="min-h-screen bg-canvas text-primary flex flex-col">
      {announcement && !dismissed && (
        <div className="bg-accent-soft border-b border-subtle px-4 py-2 text-xs sm:text-sm text-primary flex items-center justify-between gap-3">
          <span className="mx-auto font-medium">{announcement}</span>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss announcement"
            className="p-1 rounded hover:bg-surface-hover text-secondary hover:text-primary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur border-b border-subtle">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              to={isAdminSession ? '/admin' : '/'}
              className="font-semibold tracking-tight text-base flex items-center gap-2"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-white text-xs font-bold">
                27
              </span>
              <span className="hidden sm:inline">
                {isAdminSession ? '2027 Admin' : '2027 Tracker'}
              </span>
            </Link>

            <nav className="flex items-center gap-1">
              {isAdminSession ? (
                <NavLink to="/admin" className={navLinkClass}>
                  <Shield className="w-4 h-4" />
                  <span>Admin Portal</span>
                </NavLink>
              ) : (
                <>
                  <NavLink to="/" end className={navLinkClass}>
                    <CheckSquare className="w-4 h-4" />
                    <span>Today</span>
                  </NavLink>
                  <NavLink to="/analytics" className={navLinkClass}>
                    <BarChart3 className="w-4 h-4" />
                    <span>Analytics</span>
                  </NavLink>
                  <NavLink to="/goals" className={navLinkClass}>
                    <Target className="w-4 h-4" />
                    <span>Goals</span>
                  </NavLink>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-subtle bg-canvas hover:bg-surface-hover text-xs font-medium text-secondary hover:text-primary transition-colors"
              title={`Switch to ${theme === 'light-minimal' ? 'dark-focus' : 'light-minimal'} theme`}
            >
              {theme === 'light-minimal' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-warning" />
                  <span className="hidden md:inline">Light Minimal</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-accent" />
                  <span className="hidden md:inline">Dark Focus</span>
                </>
              )}
            </button>

            {user && (
              <div className="flex items-center gap-2 pl-2 border-l border-subtle">
                <span className="hidden sm:inline text-xs text-secondary max-w-[120px] truncate">
                  {profile?.name || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-hover transition-colors"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
