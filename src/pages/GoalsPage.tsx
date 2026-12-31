import { useEffect, useState } from 'react';
import { Award, Flame, PackagePlus, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dataAdapter } from '../services/dataAdapter';
import { formatDateKey } from '../services/quoteUtils';
import type { Achievement, Goal, StarterPackTemplate } from '../types/tracker';

export function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [packs, setPacks] = useState<StarterPackTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const [showGoalForm, setShowGoalForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Health');
  const [targetValue, setTargetValue] = useState(10);
  const [unit, setUnit] = useState('sessions');
  const [deadline, setDeadline] = useState('2027-12-31');

  const [showAchForm, setShowAchForm] = useState(false);
  const [achTitle, setAchTitle] = useState('');
  const [achCategory, setAchCategory] = useState('Milestone');
  const [achDesc, setAchDesc] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      dataAdapter.getGoals(user.uid),
      dataAdapter.getAchievements(user.uid),
      dataAdapter.getStarterPacks().catch(() => []),
    ])
      .then(([g, a, p]) => {
        if (!active) return;
        setGoals(g);
        setAchievements(a);
        setPacks(p);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim()) return;
    const saved = await dataAdapter.saveGoal(user.uid, {
      title: title.trim(),
      category: category.trim() || 'General',
      currentValue: 0,
      targetValue: Math.max(1, targetValue),
      unit: unit.trim() || 'units',
      deadline,
    });
    setGoals((prev) => [...prev, saved]);
    setTitle('');
    setShowGoalForm(false);
  };

  const handleIncrementGoal = async (goal: Goal) => {
    if (!user) return;
    const nextValue = Math.min(goal.targetValue, goal.currentValue + 1);
    const saved = await dataAdapter.saveGoal(user.uid, {
      ...goal,
      currentValue: nextValue,
    });
    setGoals((prev) => prev.map((g) => (g.id === saved.id ? saved : g)));
  };

  const handleDeleteGoal = async (goalId: string) => {
    if (!user) return;
    await dataAdapter.deleteGoal(user.uid, goalId);
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !achTitle.trim()) return;
    const saved = await dataAdapter.saveAchievement(user.uid, {
      title: achTitle.trim(),
      date: formatDateKey(new Date()),
      category: achCategory.trim() || 'Win',
      description: achDesc.trim(),
      badge: '★',
    });
    setAchievements((prev) => [saved, ...prev]);
    setAchTitle('');
    setAchDesc('');
    setShowAchForm(false);
  };

  const handleClonePack = async (pack: StarterPackTemplate) => {
    if (!user) return;
    await dataAdapter.cloneStarterPack(user.uid, pack);
    const updatedGoals = await dataAdapter.getGoals(user.uid);
    setGoals(updatedGoals);
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-secondary">
        Loading goals and achievements...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Goals Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-primary">2027 Goals</h1>
            <p className="text-xs text-secondary">Track measurable milestones.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowGoalForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Goal</span>
          </button>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleAddGoal}
            className="rounded-2xl border border-subtle bg-surface p-4 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs text-secondary mb-1">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Run 100 km"
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-sm text-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Target</label>
              <input
                type="number"
                min={1}
                value={targetValue}
                onChange={(e) => setTargetValue(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-sm text-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Unit</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-sm text-primary"
              />
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
            >
              Save Goal
            </button>
            <div className="sm:col-span-2">
              <label className="block text-xs text-secondary mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-xs text-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-xs text-primary"
              />
            </div>
          </form>
        )}

        {goals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-subtle bg-surface p-6 text-center text-sm text-secondary">
            No goals yet. Add one above or clone a starter pack below.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.map((goal) => {
              const pct = Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100));
              return (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-subtle bg-surface p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-accent font-semibold">
                        {goal.category}
                      </span>
                      <h3 className="text-sm font-semibold text-primary">{goal.title}</h3>
                      <p className="text-xs text-secondary">Due {goal.deadline}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleIncrementGoal(goal)}
                        className="px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-xs font-semibold hover:opacity-90"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteGoal(goal.id)}
                        className="p-1.5 rounded-lg text-secondary hover:text-danger hover:bg-surface-hover"
                        aria-label="Delete goal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-secondary">
                      <span>
                        {goal.currentValue} / {goal.targetValue} {goal.unit}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-canvas overflow-hidden border border-subtle">
                      <div
                        className="h-full bg-accent transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Starter Packs */}
      {packs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <PackagePlus className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-semibold text-primary">Starter Packs</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="rounded-2xl border border-subtle bg-surface p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-sm font-semibold text-primary">{pack.title}</h3>
                  <p className="text-xs text-secondary">{pack.description}</p>
                  <p className="text-[11px] text-secondary mt-1">
                    {pack.habits.length} habits · {pack.goals.length} goals
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleClonePack(pack)}
                  className="px-3 py-1.5 rounded-xl bg-accent-soft text-accent text-xs font-semibold shrink-0 hover:opacity-90"
                >
                  Clone Pack
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Achievements & Streak Badges */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-accent" />
            <h2 className="text-base font-semibold text-primary">Achievements Timeline</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAchForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-subtle bg-surface hover:bg-surface-hover text-xs font-medium text-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Win</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: '7-Day Streak', active: true },
            { label: '30-Day Streak', active: false },
            { label: '100-Day Streak', active: false },
          ].map((b) => (
            <span
              key={b.label}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${
                b.active
                  ? 'bg-accent-soft text-accent border-accent/30 font-medium'
                  : 'bg-surface text-secondary border-subtle opacity-60'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              {b.label}
            </span>
          ))}
        </div>

        {showAchForm && (
          <form
            onSubmit={handleAddAchievement}
            className="rounded-2xl border border-subtle bg-surface p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs text-secondary mb-1">Win Title</label>
              <input
                type="text"
                required
                value={achTitle}
                onChange={(e) => setAchTitle(e.target.value)}
                placeholder="Completed first 5k!"
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-sm text-primary"
              />
            </div>
            <div>
              <label className="block text-xs text-secondary mb-1">Category</label>
              <input
                type="text"
                value={achCategory}
                onChange={(e) => setAchCategory(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-sm text-primary"
              />
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
            >
              Add Win
            </button>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={achDesc}
                onChange={(e) => setAchDesc(e.target.value)}
                placeholder="Optional details..."
                className="w-full px-3 py-1.5 rounded-xl border border-subtle bg-canvas text-xs text-primary"
              />
            </div>
          </form>
        )}

        {achievements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-subtle bg-surface p-6 text-center text-sm text-secondary">
            No achievements logged yet. Celebrate your wins here!
          </div>
        ) : (
          <div className="space-y-2.5">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className="rounded-2xl border border-subtle bg-surface p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-primary">{ach.title}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-accent-soft text-accent">
                      {ach.category}
                    </span>
                  </div>
                  {ach.description && (
                    <p className="text-xs text-secondary">{ach.description}</p>
                  )}
                </div>
                <span className="text-xs text-secondary shrink-0">{ach.date}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
