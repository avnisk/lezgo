import type {
  Achievement,
  AllowlistConfig,
  AppConfig,
  DailyLog,
  Goal,
  Habit,
  QuoteTemplate,
  StarterPackTemplate,
  UserProfile,
  UserStatus,
} from '../types/tracker';
import { supabaseAdapter } from './supabaseAdapter';

/**
 * Pluggable data repository interface.
 * UI components and contexts talk only to this interface.
 */
export interface DataAdapter {
  // User profile & allowlist
  getUserProfile(uid: string): Promise<UserProfile | null>;
  upsertUserProfile(profile: UserProfile): Promise<void>;
  updateUserProfile(
    uid: string,
    patch: Partial<Pick<UserProfile, 'name' | 'preferredTheme' | 'lastActiveAt'>>
  ): Promise<void>;
  checkAllowlist(email: string): Promise<boolean>;

  // Habits (private to uid)
  getHabits(uid: string): Promise<Habit[]>;
  saveHabit(uid: string, habit: Omit<Habit, 'id'> & { id?: string }): Promise<Habit>;
  deleteHabit(uid: string, habitId: string): Promise<void>;

  // Daily Logs (private to uid)
  getDailyLog(uid: string, date: string): Promise<DailyLog | null>;
  getDailyLogsRange(uid: string, startDate: string, endDate: string): Promise<DailyLog[]>;
  upsertDailyLog(uid: string, log: DailyLog): Promise<void>;

  // Goals (private to uid)
  getGoals(uid: string): Promise<Goal[]>;
  saveGoal(uid: string, goal: Omit<Goal, 'id'> & { id?: string }): Promise<Goal>;
  deleteGoal(uid: string, goalId: string): Promise<void>;

  // Achievements (private to uid)
  getAchievements(uid: string): Promise<Achievement[]>;
  saveAchievement(
    uid: string,
    achievement: Omit<Achievement, 'id'> & { id?: string }
  ): Promise<Achievement>;
  deleteAchievement(uid: string, achievementId: string): Promise<void>;

  // Shared Config & Templates (read by active users, write by admin)
  getAppConfig(): Promise<AppConfig>;
  getQuotes(): Promise<QuoteTemplate[]>;
  getStarterPacks(): Promise<StarterPackTemplate[]>;
  cloneStarterPack(uid: string, pack: StarterPackTemplate): Promise<void>;

  // Admin-only operations (enforced by Postgres RLS + public.is_admin())
  adminGetAllUsers(): Promise<UserProfile[]>;
  adminUpdateUserStatus(uid: string, status: UserStatus): Promise<void>;
  adminApproveUser(uid: string, email: string): Promise<void>;
  adminRejectUser(uid: string, email: string): Promise<void>;
  adminGetAllowlist(): Promise<AllowlistConfig>;
  adminUpdateAllowlist(emails: string[]): Promise<void>;
  adminUpdateAppConfig(config: Partial<AppConfig>): Promise<void>;
  adminSaveQuote(quote: Omit<QuoteTemplate, 'id'> & { id?: string }): Promise<QuoteTemplate>;
  adminDeleteQuote(quoteId: string): Promise<void>;
  adminSaveStarterPack(
    pack: Omit<StarterPackTemplate, 'id'> & { id?: string }
  ): Promise<StarterPackTemplate>;
  adminDeleteStarterPack(packId: string): Promise<void>;
}

export const dataAdapter: DataAdapter = supabaseAdapter;
