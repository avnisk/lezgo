import { useEffect, useRef, useState } from 'react';
import { BookOpen, Calendar } from 'lucide-react';
import { HabitChecklist } from '../components/HabitChecklist';
import { JournalBook, type JournalPageDef } from '../components/JournalBook';
import {
  GoodThingCard,
  MoodCheckInCard,
  ScreenTimeCard,
  SleepCard,
} from '../components/QuickCheckIn';
import { QuoteBanner } from '../components/QuoteBanner';
import { useAuth } from '../context/AuthContext';
import { dataAdapter } from '../services/dataAdapter';
import { formatDateKey, selectDailyQuote } from '../services/quoteUtils';
import type { DailyLog, Habit, QuoteTemplate } from '../types/tracker';

function computeHabitStreaks(
  habits: Habit[],
  logs: DailyLog[],
  todayKey: string
): Record<string, number> {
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
        Opening today&apos;s journal...
      </div>
    );
  }

  const streaks = computeHabitStreaks(habits, recentLogs, todayKey);
  const formattedDate = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const activeHabits = habits.filter((h) => !h.archived);
  const completedCount = activeHabits.filter((h) =>
    log.completedHabitIds.includes(h.id)
  ).length;

  const pages: JournalPageDef[] = [
    {
      id: 'cover',
      label: 'Daily Note',
      pageNumber: '01',
      content: (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-accent">
              <BookOpen className="w-4 h-4" />
              <span>2027 Journal</span>
            </div>
            <span className="text-[11px] text-secondary">
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'saved'
                ? 'All changes saved'
                : ''}
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-secondary">
              <Calendar className="w-3.5 h-3.5 text-accent" />
              <span>Today</span>
            </div>
            <h1 className="text-xl font-semibold text-primary tracking-tight">
              {formattedDate}
            </h1>
          </div>

          <QuoteBanner quote={quote} />

          <div className="rounded-xl border border-subtle/70 bg-canvas/70 p-4 space-y-2 text-xs text-secondary">
            <div className="flex justify-between items-center">
              <span>Habits</span>
              <span className="font-semibold text-primary tabular-nums">
                {completedCount} / {activeHabits.length} done
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span>Sleep</span>
              <span className="font-semibold text-primary tabular-nums">
                {log.sleepHours !== undefined ? `${log.sleepHours} hrs` : 'Not logged'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span>Screen time</span>
              <span className="font-semibold text-primary tabular-nums">
                {Math.floor((log.screenTimeMinutes ?? 0) / 60)}h{' '}
                {(log.screenTimeMinutes ?? 0) % 60}m
              </span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'habits',
      label: 'Habits',
      pageNumber: '02',
      content: (
        <HabitChecklist
          embedded
          habits={habits}
          completedHabitIds={log.completedHabitIds}
          streaks={streaks}
          onToggleHabit={handleToggleHabit}
          onSaveHabit={handleSaveHabit}
          onArchiveHabit={handleArchiveHabit}
        />
      ),
    },
    {
      id: 'mood',
      label: 'Mood',
      pageNumber: '03',
      content: <MoodCheckInCard embedded log={log} onUpdateLog={handleUpdateLog} />,
    },
    {
      id: 'sleep',
      label: 'Sleep',
      pageNumber: '04',
      content: <SleepCard embedded log={log} onUpdateLog={handleUpdateLog} />,
    },
    {
      id: 'screen',
      label: 'Screen Time',
      pageNumber: '05',
      content: <ScreenTimeCard embedded log={log} onUpdateLog={handleUpdateLog} />,
    },
    {
      id: 'good-thing',
      label: 'One Good Thing',
      pageNumber: '06',
      content: (
        <GoodThingCard
          embedded
          log={log}
          onUpdateLog={handleUpdateLog}
          saveStatus={saveStatus}
        />
      ),
    },
  ];

  return <JournalBook pages={pages} />;
}
