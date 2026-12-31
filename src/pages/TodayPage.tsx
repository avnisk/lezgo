import { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { HabitChecklist } from '../components/HabitChecklist';
import { QuickCheckIn } from '../components/QuickCheckIn';
import { QuoteBanner } from '../components/QuoteBanner';
import { useAuth } from '../context/AuthContext';
import { dataAdapter } from '../services/dataAdapter';
import { formatDateKey, selectDailyQuote } from '../services/quoteUtils';
import type { DailyLog, Habit, QuoteTemplate } from '../types/tracker';

function computeHabitStreaks(habits: Habit[], logs: DailyLog[], todayKey: string): Record<string, number> {
  const logMap = new Map(logs.map((l) => [l.date, new Set(l.completedHabitIds || [])]));
  const streaks: Record<string, number> = {};

  for (const habit of habits) {
    let streak = 0;
    const cursor = new Date(`${todayKey}T12:00:00`);
    for (let i = 0; i < 60; i++) {
      const key = formatDateKey(cursor);
      const completedSet = logMap.get(key);
      if (completedSet?.has(habit.id)) {
        streak++;
      } else if (i > 0) {
        // Allow today to be incomplete without breaking yesterday's streak
        break;
      }
      cursor.setDate(cursor.getDate() - 1);
    }
    streaks[habit.id] = streak;
  }

  return streaks;
}

export function TodayPage() {
  const { user } = useAuth();
  const todayKey = formatDateKey(new Date());
  const [habits, setHabits] = useState<Habit[]>([]);
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([]);
  const [log, setLog] = useState<DailyLog>({
    date: todayKey,
    completedHabitIds: [],
    updatedAt: new Date().toISOString(),
  });
  const [quote, setQuote] = useState<QuoteTemplate>(() => selectDailyQuote([]));
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const startCursor = new Date();
        startCursor.setDate(startCursor.getDate() - 60);
        const startKey = formatDateKey(startCursor);

        const [fetchedHabits, fetchedLogs, fetchedQuotes] = await Promise.all([
          dataAdapter.getHabits(user.uid),
          dataAdapter.getDailyLogsRange(user.uid, startKey, todayKey),
          dataAdapter.getQuotes().catch(() => []),
        ]);

        if (!active) return;
        setHabits(fetchedHabits);
        setRecentLogs(fetchedLogs);
        setQuote(selectDailyQuote(fetchedQuotes));

        const todayExisting = fetchedLogs.find((l) => l.date === todayKey);
        if (todayExisting) {
          setLog(todayExisting);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [user, todayKey]);

  const persistLog = (nextLog: DailyLog) => {
    if (!user) return;
    setSaveStatus('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);

    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await dataAdapter.upsertDailyLog(user.uid, nextLog);
        setRecentLogs((prev) => {
          const filtered = prev.filter((l) => l.date !== nextLog.date);
          return [...filtered, nextLog];
        });
        setSaveStatus('saved');
      } catch (err) {
        console.error('Failed to save daily log:', err);
        setSaveStatus('idle');
      }
    }, 350);
  };

  const handleToggleHabit = (habitId: string) => {
    const exists = log.completedHabitIds.includes(habitId);
    const nextIds = exists
      ? log.completedHabitIds.filter((id) => id !== habitId)
      : [...log.completedHabitIds, habitId];
    const nextLog: DailyLog = {
      ...log,
      completedHabitIds: nextIds,
      updatedAt: new Date().toISOString(),
    };
    setLog(nextLog);
    persistLog(nextLog);
  };

  const handleUpdateLog = (patch: Partial<DailyLog>) => {
    const nextLog: DailyLog = {
      ...log,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    setLog(nextLog);
    persistLog(nextLog);
  };

  const handleSaveHabit = async (habitInput: Omit<Habit, 'id'> & { id?: string }) => {
    if (!user) return;
    const saved = await dataAdapter.saveHabit(user.uid, habitInput);
    setHabits((prev) => {
      const idx = prev.findIndex((h) => h.id === saved.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [...prev, saved];
    });
  };

  const handleArchiveHabit = async (habit: Habit) => {
    await handleSaveHabit({ ...habit, archived: true });
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-secondary">
        Loading today&apos;s check-in...
      </div>
    );
  }

  const streaks = computeHabitStreaks(habits, recentLogs, todayKey);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-secondary">
          <Calendar className="w-4 h-4 text-accent" />
          <span className="font-medium text-primary">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>
        <span className="text-xs text-secondary">
          {saveStatus === 'saving'
            ? 'Saving...'
            : saveStatus === 'saved'
            ? 'All changes saved'
            : ''}
        </span>
      </div>

      <QuoteBanner quote={quote} />

      <HabitChecklist
        habits={habits}
        completedHabitIds={log.completedHabitIds}
        streaks={streaks}
        onToggleHabit={handleToggleHabit}
        onSaveHabit={handleSaveHabit}
        onArchiveHabit={handleArchiveHabit}
      />

      <QuickCheckIn log={log} onUpdateLog={handleUpdateLog} />
    </div>
  );
}
