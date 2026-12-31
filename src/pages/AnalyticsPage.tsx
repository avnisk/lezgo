import { useEffect, useState } from 'react';
import { ChartsPanel } from '../components/ChartsPanel';
import { useAuth } from '../context/AuthContext';
import { dataAdapter } from '../services/dataAdapter';
import { formatDateKey } from '../services/quoteUtils';
import type { DailyLog, Habit } from '../types/tracker';

type RangeKey = '7d' | '30d' | '2027';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<RangeKey>('7d');
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      try {
        const end = new Date();
        const endKey = range === '2027' ? '2027-12-31' : formatDateKey(end);
        let startKey = '2027-01-01';
        if (range === '7d') {
          const s = new Date(end);
          s.setDate(s.getDate() - 6);
          startKey = formatDateKey(s);
        } else if (range === '30d') {
          const s = new Date(end);
          s.setDate(s.getDate() - 29);
          startKey = formatDateKey(s);
        }

        const [fetchedLogs, fetchedHabits] = await Promise.all([
          dataAdapter.getDailyLogsRange(user.uid, startKey, endKey),
          dataAdapter.getHabits(user.uid),
        ]);

        if (!active) return;
        setLogs(fetchedLogs);
        setHabits(fetchedHabits);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [user, range]);

  const rangeLabel =
    range === '7d' ? 'Last 7 Days' : range === '30d' ? 'Last 30 Days' : '2027';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-primary">Progress &amp; Analytics</h1>
          <p className="text-xs text-secondary">
            Habits, sleep, screen time, and mood trends.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-subtle bg-surface p-1 gap-1">
          {(
            [
              { key: '7d', label: '7 Days' },
              { key: '30d', label: '30 Days' },
              { key: '2027', label: '2027' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setRange(item.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                range === item.key
                  ? 'bg-accent text-white'
                  : 'text-secondary hover:text-primary hover:bg-surface-hover'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-secondary">Loading charts...</div>
      ) : (
        <ChartsPanel logs={logs} habits={habits} rangeLabel={rangeLabel} />
      )}
    </div>
  );
}
