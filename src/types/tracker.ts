export type ThemeMode = 'light-minimal' | 'dark-focus';

export type UserStatus = 'pending' | 'approved' | 'rejected';

export type UserRole = 'member' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role?: UserRole;
  status: UserStatus;
  preferredTheme?: ThemeMode;
  createdAt: string;
  lastActiveAt: string;
}

export interface Habit {
  id: string;
  name: string;
  targetPerWeek: number;
  color: string;
  icon: string;
  archived: boolean;
  createdAt: string;
}

export type MoodTag = 'focused' | 'tired' | 'calm' | 'stressed' | 'happy';

export interface ScreenTimeCategory {
  study?: number;
  social?: number;
  entertainment?: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  completedHabitIds: string[];
  sleepHours?: number;
  bedtime?: string;
  wakeTime?: string;
  sleepQuality?: number; // 1-5
  screenTimeMinutes?: number;
  screenTimeCategory?: ScreenTimeCategory;
  mood?: number; // 1-5
  moodTags?: MoodTag[];
  goodThing?: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline: string;
}

export interface Achievement {
  id: string;
  title: string;
  date: string;
  category: string;
  description: string;
  badge?: string;
}

export interface AppConfig {
  announcement?: string;
  defaultTheme: ThemeMode;
  defaultSleepHours: number;
  maintenanceMode?: boolean;
}

export interface AllowlistConfig {
  emails: string[];
}

export interface QuoteTemplate {
  id: string;
  text: string;
  author: string;
  category: string;
  active: boolean;
}

export interface StarterHabitTemplate {
  name: string;
  targetPerWeek: number;
  color: string;
  icon: string;
}

export interface StarterGoalTemplate {
  title: string;
  category: string;
  targetValue: number;
  unit: string;
  deadline: string;
}

export interface StarterPackTemplate {
  id: string;
  title: string;
  description: string;
  habits: StarterHabitTemplate[];
  goals: StarterGoalTemplate[];
}
