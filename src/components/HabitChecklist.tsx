import { useState } from 'react';
import { Archive, Check, Flame, Pencil, Plus, X } from 'lucide-react';
import { ThemePrimaryButton } from './SpiderButton';
import type { Habit } from '../types/tracker';

interface HabitChecklistProps {
  habits: Habit[];
  completedHabitIds: string[];
  streaks: Record<string, number>;
  onToggleHabit: (habitId: string) => void;
  onSaveHabit: (habit: Omit<Habit, 'id'> & { id?: string }) => Promise<void>;
  onArchiveHabit: (habit: Habit) => Promise<void>;
  embedded?: boolean;
}

const PRESET_COLORS = ['#4f46e5', '#0d9488', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6'];

export function HabitChecklist({
  habits,
  completedHabitIds,
  streaks,
  onToggleHabit,
  onSaveHabit,
  onArchiveHabit,
  embedded = false,
}: HabitChecklistProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [name, setName] = useState('');
  const [targetPerWeek, setTargetPerWeek] = useState(5);
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [icon, setIcon] = useState('✓');
  const [saving, setSaving] = useState(false);

  const activeHabits = habits.filter((h) => !h.archived);
  const completedCount = activeHabits.filter((h) => completedHabitIds.includes(h.id)).length;

  const openNewDrawer = () => {
    setEditing(null);
    setName('');
    setTargetPerWeek(5);
    setColor(PRESET_COLORS[0]);
    setIcon('✓');
    setDrawerOpen(true);
  };

  const openEditDrawer = (habit: Habit) => {
    setEditing(habit);
    setName(habit.name);
    setTargetPerWeek(habit.targetPerWeek);
    setColor(habit.color || PRESET_COLORS[0]);
    setIcon(habit.icon || '✓');
    setDrawerOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSaveHabit({
        id: editing?.id,
        name: name.trim(),
        targetPerWeek,
        color,
        icon: icon.trim() || '✓',
        archived: editing?.archived ?? false,
        createdAt: editing?.createdAt ?? new Date().toISOString(),
      });
      setDrawerOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className={
        embedded
          ? 'space-y-4'
          : 'rounded-2xl border border-subtle bg-surface p-5 space-y-4'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-primary tracking-tight">
            Today&apos;s Habits
          </h2>
          <p className="text-xs text-secondary tabular-nums">
            {completedCount} / {activeHabits.length} done
          </p>
        </div>
        <ThemePrimaryButton
          type="button"
          onClick={openNewDrawer}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Habit</span>
        </ThemePrimaryButton>
      </div>

      {activeHabits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-subtle p-6 text-center text-sm text-secondary">
          No habits yet. Add your first habit or clone a starter pack in Goals.
        </div>
      ) : (
        <ul className="space-y-2">
          {activeHabits.map((habit) => {
            const checked = completedHabitIds.includes(habit.id);
            const streak = streaks[habit.id] ?? 0;
            return (
              <li
                key={habit.id}
                className="flex items-center justify-between gap-3 px-3.5 py-3 min-h-[48px] rounded-xl border border-subtle bg-canvas/70 hover:bg-surface-hover transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleHabit(habit.id)}
                  className="flex items-center gap-3 flex-1 text-left min-w-0"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-accent border-accent text-white'
                        : 'border-subtle bg-surface'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className="text-sm shrink-0">{habit.icon}</span>
                  <span
                    className={`text-sm font-medium truncate ${
                      checked ? 'line-through text-secondary' : 'text-primary'
                    }`}
                  >
                    {habit.name}
                  </span>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {streak > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-warning bg-surface px-2.5 py-0.5 rounded-full border border-subtle tabular-nums">
                      <Flame className="w-3 h-3" />
                      {streak}d
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditDrawer(habit)}
                    className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface"
                    aria-label={`Edit ${habit.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
          data-lenis-prevent
        >
          <div className="w-full max-w-sm bg-surface border-l border-subtle h-full p-5 flex flex-col justify-between shadow-xl overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-primary">
                  {editing ? 'Edit Habit' : 'New Habit'}
                </h3>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1 rounded-lg text-secondary hover:text-primary hover:bg-surface-hover"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form id="habit-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-secondary mb-1">
                    Habit Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Read 20 pages"
                    className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-secondary mb-1">
                      Target / Week
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={7}
                      value={targetPerWeek}
                      onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-secondary mb-1">
                      Icon / Emoji
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-secondary mb-1.5">
                    Color Tag
                  </label>
                  <div className="flex items-center gap-2">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-7 h-7 rounded-full border-2 transition-transform ${
                          color === c ? 'border-primary scale-110' : 'border-transparent'
                        }`}
                        aria-label={`Select color ${c}`}
                      />
                    ))}
                  </div>
                </div>
              </form>
            </div>

            <div className="space-y-2 pt-4 border-t border-subtle">
              <ThemePrimaryButton
                type="submit"
                form="habit-form"
                disabled={saving}
                className="w-full py-2.5 rounded-xl text-sm font-semibold"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Habit'}
              </ThemePrimaryButton>
              {editing && (
                <button
                  type="button"
                  onClick={async () => {
                    await onArchiveHabit(editing);
                    setDrawerOpen(false);
                  }}
                  className="w-full py-2 rounded-xl border border-subtle text-secondary hover:text-danger hover:bg-surface-hover text-xs font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Archive Habit</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
