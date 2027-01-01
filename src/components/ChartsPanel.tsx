import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyLog, Habit } from '../types/tracker';

interface ChartsPanelProps {
  logs: DailyLog[];
  habits: Habit[];
  rangeLabel: string;
}

const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--accent-primary)',
];

export function ChartsPanel({ logs, habits, rangeLabel }: ChartsPanelProps) {
  const activeHabitCount = habits.filter((h) => !h.archived).length;

  const habitAndSleepData = logs.map((log) => {
    const completed = log.completedHabitIds?.length ?? 0;
    const missed = Math.max(0, activeHabitCount - completed);
    return {
      date: log.date.slice(5),
      completed,
      missed,
      sleep: log.sleepHours ?? 0,
      screenHrs: Number(((log.screenTimeMinutes ?? 0) / 60).toFixed(1)),
    };
  });

  const moodCounts = [1, 2, 3, 4, 5]
    .map((score) => ({
      name: `Mood ${score}`,
      value: logs.filter((l) => l.mood === score).length,
    }))
    .filter((d) => d.value > 0);

  // Build 2027 heatmap cells (52 weeks x 7 days = 364+ days)
  const logMap = new Map(logs.map((l) => [l.date, l]));
  const start2027 = new Date(2027, 0, 1);
  const heatmapDays: Array<{ date: string; ratio: number }> = [];
  for (let i = 0; i < 365; i++) {
    const d = new Date(start2027);
    d.setDate(start2027.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const entry = logMap.get(key);
    const ratio =
      entry && activeHabitCount > 0
        ? Math.min(1, (entry.completedHabitIds?.length ?? 0) / activeHabitCount)
        : 0;
    heatmapDays.push({ date: key, ratio });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Stacked Bar: Habits Completed vs Missed */}
        <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-primary">Habits Completed vs Missed</h3>
            <span className="text-xs text-secondary">{rangeLabel}</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={habitAndSleepData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={11} />
                <YAxis stroke="var(--text-secondary)" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Legend />
                <Bar dataKey="completed" stackId="a" fill="var(--chart-1)" name="Completed" />
                <Bar dataKey="missed" stackId="a" fill="var(--border-subtle)" name="Missed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Area Chart: Screen Time vs Sleep */}
        <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-primary">Screen Time vs Sleep (hrs)</h3>
            <span className="text-xs text-secondary">{rangeLabel}</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={habitAndSleepData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="date" stroke="var(--text-secondary)" fontSize={11} />
                <YAxis stroke="var(--text-secondary)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="sleep"
                  stroke="var(--chart-2)"
                  fill="var(--chart-2)"
                  fillOpacity={0.2}
                  name="Sleep (hrs)"
                />
                <Area
                  type="monotone"
                  dataKey="screenHrs"
                  stroke="var(--chart-3)"
                  fill="var(--chart-3)"
                  fillOpacity={0.2}
                  name="Screen (hrs)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Mood Distribution + 2027 Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold text-primary">Mood Distribution</h3>
          <div className="h-56">
            {moodCounts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-secondary">
                Log mood check-ins to see distribution
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={moodCounts}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {moodCounts.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="lg:col-span-2 rounded-2xl border border-subtle bg-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-primary">2027 Completion Heatmap</h3>
            <span className="text-xs text-secondary">365 days</span>
          </div>
          <div className="overflow-x-auto pb-1" data-lenis-prevent>
            <div className="grid grid-rows-7 grid-flow-col gap-1 min-w-[640px]">
              {heatmapDays.map((cell) => {
                const opacity =
                  cell.ratio === 0
                    ? 0.1
                    : cell.ratio < 0.4
                    ? 0.35
                    : cell.ratio < 0.75
                    ? 0.65
                    : 1;
                return (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${Math.round(cell.ratio * 100)}%`}
                    style={{
                      backgroundColor:
                        cell.ratio === 0 ? 'var(--border-subtle)' : 'var(--chart-1)',
                      opacity: cell.ratio === 0 ? 0.5 : opacity,
                    }}
                    className="w-2.5 h-2.5 rounded-[2px]"
                  />
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
