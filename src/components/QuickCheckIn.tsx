import { BedDouble, Monitor, Smile, Sparkles } from 'lucide-react';
import type { DailyLog, MoodTag } from '../types/tracker';

interface QuickCheckInProps {
  log: DailyLog;
  onUpdateLog: (patch: Partial<DailyLog>) => void;
  embedded?: boolean;
}

const MOOD_TAGS: MoodTag[] = ['focused', 'tired', 'calm', 'stressed', 'happy'];
const MOOD_LABELS: Record<number, string> = {
  1: 'Rough',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

export function MoodCheckInCard({ log, onUpdateLog, embedded = false }: QuickCheckInProps) {
  const toggleMoodTag = (tag: MoodTag) => {
    const current = log.moodTags ?? [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    onUpdateLog({ moodTags: next });
  };

  return (
    <section
      className={
        embedded
          ? 'space-y-4'
          : 'rounded-2xl border border-subtle bg-surface p-5 space-y-3.5'
      }
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Smile className="w-4 h-4 text-accent" />
          <h3 className="text-base font-semibold text-primary tracking-tight">
            Mood Check-In
          </h3>
        </div>
        {log.mood && (
          <span className="text-xs font-semibold text-accent tabular-nums">
            {log.mood} · {MOOD_LABELS[log.mood]}
          </span>
        )}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((score) => {
          const active = log.mood === score;
          return (
            <button
              key={score}
              type="button"
              onClick={() => onUpdateLog({ mood: score })}
              className={`py-2.5 rounded-xl border text-center transition-colors ${
                active
                  ? 'bg-accent text-white border-accent'
                  : 'bg-canvas border-subtle text-secondary hover:text-primary hover:bg-surface-hover'
              }`}
            >
              <div className="text-sm font-semibold">{score}</div>
              <div className="text-[10px] opacity-85">{MOOD_LABELS[score]}</div>
            </button>
          );
        })}
      </div>
      <div className="space-y-1.5 pt-1">
        <p className="text-[11px] font-medium text-secondary">Context tags</p>
        <div className="flex flex-wrap gap-1.5">
          {MOOD_TAGS.map((tag) => {
            const active = log.moodTags?.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleMoodTag(tag)}
                className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                  active
                    ? 'bg-accent-soft text-accent border-accent/40 font-medium'
                    : 'bg-canvas text-secondary border-subtle hover:text-primary'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function SleepCard({ log, onUpdateLog, embedded = false }: QuickCheckInProps) {
  return (
    <section
      className={
        embedded
          ? 'space-y-4'
          : 'rounded-2xl border border-subtle bg-surface p-5 space-y-3.5'
      }
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BedDouble className="w-4 h-4 text-accent" />
          <h3 className="text-base font-semibold text-primary tracking-tight">Sleep</h3>
        </div>
        <span className="text-xs font-medium text-secondary tabular-nums">
          {log.sleepHours !== undefined ? `${log.sleepHours} hrs` : 'Not logged'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-secondary mb-1">Hours</label>
          <input
            type="number"
            step="0.5"
            min={0}
            max={24}
            value={log.sleepHours ?? ''}
            onChange={(e) =>
              onUpdateLog({
                sleepHours: e.target.value === '' ? undefined : Number(e.target.value),
              })
            }
            placeholder="7.5"
            className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-secondary mb-1">Bedtime</label>
          <input
            type="time"
            value={log.bedtime ?? ''}
            onChange={(e) => onUpdateLog({ bedtime: e.target.value })}
            className="w-full px-2.5 py-2 rounded-xl border border-subtle bg-canvas text-xs text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-secondary mb-1">Wake</label>
          <input
            type="time"
            value={log.wakeTime ?? ''}
            onChange={(e) => onUpdateLog({ wakeTime: e.target.value })}
            className="w-full px-2.5 py-2 rounded-xl border border-subtle bg-canvas text-xs text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2">
        <span className="text-xs text-secondary">Quality (1–5)</span>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onUpdateLog({ sleepQuality: q })}
              className={`w-8 h-8 rounded-lg text-xs font-medium border transition-colors ${
                log.sleepQuality === q
                  ? 'bg-accent text-white border-accent'
                  : 'bg-canvas border-subtle text-secondary hover:text-primary'
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ScreenTimeCard({ log, onUpdateLog, embedded = false }: QuickCheckInProps) {
  const screenHours = Math.floor((log.screenTimeMinutes ?? 0) / 60);
  const screenMins = (log.screenTimeMinutes ?? 0) % 60;

  const updateScreenTime = (hrs: number, mins: number) => {
    const safeHrs = Math.max(0, Math.min(24, hrs));
    const safeMins = Math.max(0, Math.min(59, mins));
    onUpdateLog({ screenTimeMinutes: safeHrs * 60 + safeMins });
  };

  return (
    <section
      className={
        embedded
          ? 'space-y-4'
          : 'rounded-2xl border border-subtle bg-surface p-5 space-y-3.5'
      }
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-accent" />
          <h3 className="text-base font-semibold text-primary tracking-tight">Screen Time</h3>
        </div>
        <span className="text-xs font-semibold text-secondary tabular-nums">
          {screenHours}h {screenMins}m
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-secondary mb-1">Hours</label>
          <input
            type="number"
            min={0}
            max={24}
            value={screenHours}
            onChange={(e) => updateScreenTime(Number(e.target.value || 0), screenMins)}
            className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-secondary mb-1">Minutes</label>
          <input
            type="number"
            min={0}
            max={59}
            step={5}
            value={screenMins}
            onChange={(e) => updateScreenTime(screenHours, Number(e.target.value || 0))}
            className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 pt-1">
        {(['study', 'social', 'entertainment'] as const).map((cat) => (
          <div key={cat}>
            <label className="block text-[11px] font-medium text-secondary capitalize mb-1">
              {cat} (m)
            </label>
            <input
              type="number"
              min={0}
              value={log.screenTimeCategory?.[cat] ?? ''}
              placeholder="0"
              onChange={(e) =>
                onUpdateLog({
                  screenTimeCategory: {
                    ...log.screenTimeCategory,
                    [cat]: e.target.value === '' ? 0 : Number(e.target.value),
                  },
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-subtle bg-canvas text-xs text-primary tabular-nums focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
        ))}
      </div>
    </section>
  );
}

export function GoodThingCard({
  log,
  onUpdateLog,
  embedded = false,
  saveStatus,
}: QuickCheckInProps & { saveStatus?: 'idle' | 'saving' | 'saved' }) {
  return (
    <section
      className={
        embedded
          ? 'space-y-4 flex flex-col h-full justify-between'
          : 'rounded-2xl border border-subtle bg-surface p-5 space-y-3 flex flex-col justify-between'
      }
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <h3 className="text-base font-semibold text-primary">One Good Thing Today</h3>
          </div>
          {saveStatus && saveStatus !== 'idle' && (
            <span className="text-[11px] text-secondary">
              {saveStatus === 'saving' ? 'Saving...' : 'Saved'}
            </span>
          )}
        </div>
        <textarea
          rows={embedded ? 7 : 3}
          value={log.goodThing ?? ''}
          onChange={(e) => onUpdateLog({ goodThing: e.target.value })}
          placeholder="A small win, a good conversation, or something you appreciated today..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-subtle bg-canvas text-sm text-primary placeholder:text-secondary/70 focus:outline-none focus:ring-2 focus:ring-accent/40 resize-none leading-relaxed"
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-secondary">
        <span>Auto-saves as you type</span>
        <span className="tabular-nums">{(log.goodThing ?? '').length} chars</span>
      </div>
    </section>
  );
}

export function QuickCheckIn({ log, onUpdateLog }: QuickCheckInProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <MoodCheckInCard log={log} onUpdateLog={onUpdateLog} />
      <SleepCard log={log} onUpdateLog={onUpdateLog} />
      <ScreenTimeCard log={log} onUpdateLog={onUpdateLog} />
      <GoodThingCard log={log} onUpdateLog={onUpdateLog} />
    </div>
  );
}
