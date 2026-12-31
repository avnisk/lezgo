import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { dataAdapter } from '../services/dataAdapter';
import type { UserProfile } from '../types/tracker';

export type AppViewMode = 'member' | 'admin';

const VIEW_MODE_KEY = 'app_view_mode';

function readViewMode(): AppViewMode {
  try {
    return sessionStorage.getItem(VIEW_MODE_KEY) === 'admin' ? 'admin' : 'member';
  } catch {
    return 'member';
  }
}

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isAllowlisted: boolean;
  isRecovery: boolean;
  clearRecovery: () => void;
  viewMode: AppViewMode;
  setViewMode: (mode: AppViewMode) => void;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string, captchaToken?: string) => Promise<void>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
    captchaToken?: string
  ) => Promise<void>;
  signInWithMagicLink: (email: string, captchaToken?: string) => Promise<void>;
  resendConfirmationEmail: (email: string, captchaToken?: string) => Promise<void>;
  sendPasswordReset: (email: string, captchaToken?: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshAuthState: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthUser(su: SupabaseUser): AuthUser {
  const meta = su.user_metadata as Record<string, unknown> | undefined;
  return {
    uid: su.id,
    email: su.email ?? null,
    displayName:
      (typeof meta?.full_name === 'string' && meta.full_name) ||
      (typeof meta?.name === 'string' && meta.name) ||
      null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAllowlisted, setIsAllowlisted] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const [viewMode, setViewModeState] = useState<AppViewMode>(readViewMode);
  const [loading, setLoading] = useState(true);

  const clearRecovery = useCallback(() => setIsRecovery(false), []);

  const setViewMode = useCallback((mode: AppViewMode) => {
    setViewModeState(mode);
    try {
      sessionStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const syncUser = useCallback(async (su: SupabaseUser | null) => {
    if (!su) {
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setIsAllowlisted(false);
      setLoading(false);
      return;
    }

    const mapped = mapAuthUser(su);
    setUser(mapped);

    try {
      const email = mapped.email ?? '';
      let existing = await dataAdapter.getUserProfile(mapped.uid);
      const now = new Date().toISOString();

      if (!existing) {
        const newProfile: UserProfile = {
          uid: mapped.uid,
          name: mapped.displayName || email.split('@')[0] || 'Friend',
          email,
          role: 'member',
          status: 'pending',
          createdAt: now,
          lastActiveAt: now,
        };
        await dataAdapter.upsertUserProfile(newProfile);
        existing = newProfile;
      } else {
        await dataAdapter.updateUserProfile(mapped.uid, { lastActiveAt: now });
      }

      const adminRole = existing.role === 'admin';
      const allowlisted = adminRole || (await dataAdapter.checkAllowlist(email));

      setProfile(existing);
      setIsAdmin(adminRole);
      setIsAllowlisted(allowlisted);
    } catch (err) {
      console.error('Error syncing user session:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      void syncUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true);
      }
      void syncUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [syncUser]);

  const signInWithGoogle = async () => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });
    if (error) throw error;
  };

  const signInWithEmail = async (email: string, password: string, captchaToken?: string) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
      options: captchaToken ? { captchaToken } : undefined,
    });
    if (error) throw error;
  };

  const signUpWithEmail = async (
    name: string,
    email: string,
    password: string,
    captchaToken?: string
  ) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name.trim(),
        },
        emailRedirectTo: window.location.origin,
        ...(captchaToken ? { captchaToken } : {}),
      },
    });
    if (error) throw error;
  };

  const signInWithMagicLink = async (email: string, captchaToken?: string) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: window.location.origin,
        ...(captchaToken ? { captchaToken } : {}),
      },
    });
    if (error) throw error;
  };

  const resendConfirmationEmail = async (email: string, captchaToken?: string) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: window.location.origin,
        ...(captchaToken ? { captchaToken } : {}),
      },
    });
    if (error) throw error;
  };

  const sendPasswordReset = async (email: string, captchaToken?: string) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
      ...(captchaToken ? { captchaToken } : {}),
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    if (!supabase) {
      throw new Error('Supabase Auth is not configured.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  const signOut = async () => {
    try {
      sessionStorage.removeItem(VIEW_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    setViewModeState('member');
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const refreshAuthState = async () => {
    if (!supabase) return;
    const { data, error } = await supabase.auth.getUser();
    if (error) return;
    await syncUser(data.user ?? null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        isAllowlisted,
        isRecovery,
        clearRecovery,
        viewMode,
        setViewMode,
        loading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInWithMagicLink,
        resendConfirmationEmail,
        sendPasswordReset,
        updatePassword,
        signOut,
        refreshAuthState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
