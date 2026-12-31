import { supabase } from '../lib/supabase';
import type { DataAdapter } from './dataAdapter';
import type {
  Achievement,
  AppConfig,
  DailyLog,
  Goal,
  Habit,
  MoodTag,
  QuoteTemplate,
  ScreenTimeCategory,
  StarterGoalTemplate,
  StarterHabitTemplate,
  StarterPackTemplate,
  ThemeMode,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types/tracker';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your .env.local file.');
  }
  return supabase;
}

const DEFAULT_APP_CONFIG: AppConfig = {
  announcement: '',
  defaultTheme: 'light-minimal',
  defaultSleepHours: 7.5,
  maintenanceMode: false,
};

interface ProfileRow {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  preferred_theme: ThemeMode | null;
  created_at: string;
  last_active_at: string;
}

interface HabitRow {
  id: string;
  user_id: string;
  name: string;
  target_per_week: number;
  color: string;
  icon: string;
  archived: boolean;
  created_at: string;
}

interface DailyLogRow {
  user_id: string;
  date: string;
  completed_habit_ids: string[];
  sleep_hours: number | null;
  bedtime: string | null;
  wake_time: string | null;
  sleep_quality: number | null;
  screen_time_minutes: number | null;
  screen_time_category: ScreenTimeCategory | null;
  mood: number | null;
  mood_tags: MoodTag[] | null;
  good_thing: string | null;
  updated_at: string;
}

interface GoalRow {
  id: string;
  user_id: string;
  title: string;
  category: string;
  current_value: number;
  target_value: number;
  unit: string;
  deadline: string;
}

interface AchievementRow {
  id: string;
  user_id: string;
  title: string;
  date: string;
  category: string;
  description: string;
  badge: string | null;
}

function mapProfile(row: ProfileRow): UserProfile {
  return {
    uid: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    status: row.status,
    preferredTheme: row.preferred_theme ?? undefined,
    createdAt: row.created_at,
    lastActiveAt: row.last_active_at,
  };
}

function mapHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    targetPerWeek: row.target_per_week,
    color: row.color,
    icon: row.icon,
    archived: row.archived,
    createdAt: row.created_at,
  };
}

function mapDailyLog(row: DailyLogRow): DailyLog {
  return {
    date: row.date,
    completedHabitIds: row.completed_habit_ids ?? [],
    sleepHours: row.sleep_hours ?? undefined,
    bedtime: row.bedtime ?? undefined,
    wakeTime: row.wake_time ?? undefined,
    sleepQuality: row.sleep_quality ?? undefined,
    screenTimeMinutes: row.screen_time_minutes ?? undefined,
    screenTimeCategory: row.screen_time_category ?? undefined,
    mood: row.mood ?? undefined,
    moodTags: row.mood_tags ?? undefined,
    goodThing: row.good_thing ?? undefined,
    updatedAt: row.updated_at,
  };
}

function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    currentValue: Number(row.current_value),
    targetValue: Number(row.target_value),
    unit: row.unit,
    deadline: row.deadline,
  };
}

function mapAchievement(row: AchievementRow): Achievement {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    category: row.category,
    description: row.description,
    badge: row.badge ?? undefined,
  };
}

export const supabaseAdapter: DataAdapter = {
  async getUserProfile(uid) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (error) throw error;
    return data ? mapProfile(data as ProfileRow) : null;
  },

  async upsertUserProfile(profile) {
    const client = requireSupabase();
    const { error } = await client.from('profiles').upsert(
      {
        id: profile.uid,
        email: profile.email,
        name: profile.name,
        status: profile.status,
        preferred_theme: profile.preferredTheme ?? null,
        created_at: profile.createdAt,
        last_active_at: profile.lastActiveAt,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
  },

  async updateUserProfile(uid, patch) {
    const client = requireSupabase();
    const payload: Record<string, unknown> = {};
    if (patch.name !== undefined) payload.name = patch.name;
    if (patch.preferredTheme !== undefined) payload.preferred_theme = patch.preferredTheme;
    if (patch.lastActiveAt !== undefined) payload.last_active_at = patch.lastActiveAt;

    const { error } = await client.from('profiles').update(payload).eq('id', uid);
    if (error) throw error;
  },

  async checkAllowlist(email) {
    const client = requireSupabase();
    const normalized = email.trim().toLowerCase();
    if (!normalized) return false;
    const { data, error } = await client.rpc('is_email_allowlisted', {
      check_email: normalized,
    });
    if (error) return false;
    return Boolean(data);
  },

  async getHabits(uid) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('habits')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return ((data ?? []) as HabitRow[]).map(mapHabit);
  },

  async saveHabit(uid, habit) {
    const client = requireSupabase();
    const rowPayload = {
      ...(habit.id ? { id: habit.id } : {}),
      user_id: uid,
      name: habit.name,
      target_per_week: habit.targetPerWeek,
      color: habit.color,
      icon: habit.icon,
      archived: habit.archived,
      created_at: habit.createdAt || new Date().toISOString(),
    };
    const { data, error } = await client
      .from('habits')
      .upsert(rowPayload, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw error;
    return mapHabit(data as HabitRow);
  },

  async deleteHabit(uid, habitId) {
    const client = requireSupabase();
    const { error } = await client
      .from('habits')
      .delete()
      .eq('id', habitId)
      .eq('user_id', uid);
    if (error) throw error;
  },

  async getDailyLog(uid, date) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('daily_logs')
      .select('*')
      .eq('user_id', uid)
      .eq('date', date)
      .maybeSingle();
    if (error) throw error;
    return data ? mapDailyLog(data as DailyLogRow) : null;
  },

  async getDailyLogsRange(uid, startDate, endDate) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('daily_logs')
      .select('*')
      .eq('user_id', uid)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true });
    if (error) throw error;
    return ((data ?? []) as DailyLogRow[]).map(mapDailyLog);
  },

  async upsertDailyLog(uid, log) {
    const client = requireSupabase();
    const { error } = await client.from('daily_logs').upsert(
      {
        user_id: uid,
        date: log.date,
        completed_habit_ids: log.completedHabitIds ?? [],
        sleep_hours: log.sleepHours ?? null,
        bedtime: log.bedtime ?? null,
        wake_time: log.wakeTime ?? null,
        sleep_quality: log.sleepQuality ?? null,
        screen_time_minutes: log.screenTimeMinutes ?? null,
        screen_time_category: log.screenTimeCategory ?? null,
        mood: log.mood ?? null,
        mood_tags: log.moodTags ?? null,
        good_thing: log.goodThing ?? null,
        updated_at: log.updatedAt || new Date().toISOString(),
      },
      { onConflict: 'user_id,date' }
    );
    if (error) throw error;
  },

  async getGoals(uid) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('goals')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return ((data ?? []) as GoalRow[]).map(mapGoal);
  },

  async saveGoal(uid, goal) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('goals')
      .upsert(
        {
          ...(goal.id ? { id: goal.id } : {}),
          user_id: uid,
          title: goal.title,
          category: goal.category,
          current_value: goal.currentValue,
          target_value: goal.targetValue,
          unit: goal.unit,
          deadline: goal.deadline,
        },
        { onConflict: 'id' }
      )
      .select()
      .single();
    if (error) throw error;
    return mapGoal(data as GoalRow);
  },

  async deleteGoal(uid, goalId) {
    const client = requireSupabase();
    const { error } = await client
      .from('goals')
      .delete()
      .eq('id', goalId)
      .eq('user_id', uid);
    if (error) throw error;
  },

  async getAchievements(uid) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('achievements')
      .select('*')
      .eq('user_id', uid)
      .order('date', { ascending: false });
    if (error) throw error;
    return ((data ?? []) as AchievementRow[]).map(mapAchievement);
  },

  async saveAchievement(uid, achievement) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('achievements')
      .upsert(
        {
          ...(achievement.id ? { id: achievement.id } : {}),
          user_id: uid,
          title: achievement.title,
          date: achievement.date,
          category: achievement.category,
          description: achievement.description,
          badge: achievement.badge ?? null,
        },
        { onConflict: 'id' }
      )
      .select()
      .single();
    if (error) throw error;
    return mapAchievement(data as AchievementRow);
  },

  async deleteAchievement(uid, achievementId) {
    const client = requireSupabase();
    const { error } = await client
      .from('achievements')
      .delete()
      .eq('id', achievementId)
      .eq('user_id', uid);
    if (error) throw error;
  },

  async getAppConfig() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('app_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (error || !data) return DEFAULT_APP_CONFIG;
    return {
      announcement: data.announcement ?? '',
      defaultTheme: (data.default_theme as ThemeMode) || 'light-minimal',
      defaultSleepHours: Number(data.default_sleep_hours ?? 7.5),
      maintenanceMode: Boolean(data.maintenance_mode),
    };
  },

  async getQuotes() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('quotes')
      .select('id, text, author, category, active')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []) as QuoteTemplate[];
  },

  async getStarterPacks() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('starter_packs')
      .select('id, title, description, habits, goals')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return ((data ?? []) as Array<{
      id: string;
      title: string;
      description: string;
      habits: StarterHabitTemplate[];
      goals: StarterGoalTemplate[];
    }>).map((p) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      habits: p.habits ?? [],
      goals: p.goals ?? [],
    }));
  },

  async cloneStarterPack(uid, pack) {
    const client = requireSupabase();
    const now = new Date().toISOString();

    if (pack.habits.length > 0) {
      const { error } = await client.from('habits').insert(
        pack.habits.map((h) => ({
          user_id: uid,
          name: h.name,
          target_per_week: h.targetPerWeek,
          color: h.color,
          icon: h.icon,
          archived: false,
          created_at: now,
        }))
      );
      if (error) throw error;
    }

    if (pack.goals.length > 0) {
      const { error } = await client.from('goals').insert(
        pack.goals.map((g) => ({
          user_id: uid,
          title: g.title,
          category: g.category,
          current_value: 0,
          target_value: g.targetValue,
          unit: g.unit,
          deadline: g.deadline,
        }))
      );
      if (error) throw error;
    }
  },

  async adminGetAllUsers() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return ((data ?? []) as ProfileRow[]).map(mapProfile);
  },

  async adminUpdateUserStatus(uid, status) {
    const client = requireSupabase();
    const { error } = await client
      .from('profiles')
      .update({ status })
      .eq('id', uid);
    if (error) throw error;
  },

  async adminApproveUser(uid, email) {
    const client = requireSupabase();
    const normalized = email.trim().toLowerCase();
    if (normalized) {
      const { error: allowErr } = await client
        .from('allowlist')
        .upsert({ email: normalized }, { onConflict: 'email' });
      if (allowErr) throw allowErr;
    }
    const { error: profileErr } = await client
      .from('profiles')
      .update({ status: 'approved' })
      .eq('id', uid);
    if (profileErr) throw profileErr;
  },

  async adminRejectUser(uid, email) {
    const client = requireSupabase();
    const normalized = email.trim().toLowerCase();
    if (normalized) {
      const { error: allowErr } = await client
        .from('allowlist')
        .delete()
        .eq('email', normalized);
      if (allowErr) throw allowErr;
    }
    const { error: profileErr } = await client
      .from('profiles')
      .update({ status: 'rejected' })
      .eq('id', uid);
    if (profileErr) throw profileErr;
  },

  async adminGetAllowlist() {
    const client = requireSupabase();
    const { data, error } = await client
      .from('allowlist')
      .select('email')
      .order('email', { ascending: true });
    if (error) throw error;
    return {
      emails: ((data ?? []) as Array<{ email: string }>).map((r) => r.email),
    };
  },

  async adminUpdateAllowlist(emails) {
    const client = requireSupabase();
    const normalized = Array.from(
      new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))
    );

    const { data: existingRows, error: fetchErr } = await client
      .from('allowlist')
      .select('email');
    if (fetchErr) throw fetchErr;

    const existing = ((existingRows ?? []) as Array<{ email: string }>).map((r) =>
      r.email.toLowerCase()
    );
    const toDelete = existing.filter((e) => !normalized.includes(e));
    const toInsert = normalized.filter((e) => !existing.includes(e));

    if (toDelete.length > 0) {
      const { error } = await client.from('allowlist').delete().in('email', toDelete);
      if (error) throw error;
    }
    if (toInsert.length > 0) {
      const { error } = await client
        .from('allowlist')
        .insert(toInsert.map((email) => ({ email })));
      if (error) throw error;
    }
  },

  async adminUpdateAppConfig(config) {
    const client = requireSupabase();
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (config.announcement !== undefined) payload.announcement = config.announcement;
    if (config.defaultTheme !== undefined) payload.default_theme = config.defaultTheme;
    if (config.defaultSleepHours !== undefined) {
      payload.default_sleep_hours = config.defaultSleepHours;
    }
    if (config.maintenanceMode !== undefined) {
      payload.maintenance_mode = config.maintenanceMode;
    }
    const { error } = await client.from('app_settings').update(payload).eq('id', 1);
    if (error) throw error;
  },

  async adminSaveQuote(quote) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('quotes')
      .upsert(
        {
          ...(quote.id ? { id: quote.id } : {}),
          text: quote.text,
          author: quote.author,
          category: quote.category,
          active: quote.active,
        },
        { onConflict: 'id' }
      )
      .select('id, text, author, category, active')
      .single();
    if (error) throw error;
    return data as QuoteTemplate;
  },

  async adminDeleteQuote(quoteId) {
    const client = requireSupabase();
    const { error } = await client.from('quotes').delete().eq('id', quoteId);
    if (error) throw error;
  },

  async adminSaveStarterPack(pack) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('starter_packs')
      .upsert(
        {
          ...(pack.id ? { id: pack.id } : {}),
          title: pack.title,
          description: pack.description,
          habits: pack.habits,
          goals: pack.goals,
        },
        { onConflict: 'id' }
      )
      .select('id, title, description, habits, goals')
      .single();
    if (error) throw error;
    return data as StarterPackTemplate;
  },

  async adminDeleteStarterPack(packId) {
    const client = requireSupabase();
    const { error } = await client.from('starter_packs').delete().eq('id', packId);
    if (error) throw error;
  },
};
