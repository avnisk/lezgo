import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  LayoutDashboard,
  Megaphone,
  Package,
  Quote,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ThemePrimaryButton } from '../components/SpiderButton';
import { useAuth } from '../context/AuthContext';
import { dataAdapter } from '../services/dataAdapter';
import type {
  AppConfig,
  QuoteTemplate,
  StarterPackTemplate,
  ThemeMode,
  UserProfile,
  UserStatus,
} from '../types/tracker';

type AdminTab = 'overview' | 'members' | 'quotes' | 'templates' | 'settings';

export function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [allowlistText, setAllowlistText] = useState('');
  const [quotes, setQuotes] = useState<QuoteTemplate[]>([]);
  const [packs, setPacks] = useState<StarterPackTemplate[]>([]);
  const [appConfig, setAppConfig] = useState<AppConfig>({
    announcement: '',
    defaultTheme: 'light-minimal',
    defaultSleepHours: 7.5,
    maintenanceMode: false,
  });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [memberFilter, setMemberFilter] = useState<'all' | UserStatus>('all');

  // New Quote form
  const [qText, setQText] = useState('');
  const [qAuthor, setQAuthor] = useState('');
  const [qCategory, setQCategory] = useState('mindset');

  // New Starter Pack form
  const [packTitle, setPackTitle] = useState('');
  const [packDesc, setPackDesc] = useState('');
  const [packHabitsCsv, setPackHabitsCsv] = useState('Drink 2L Water, Read 20 mins');

  useEffect(() => {
    let active = true;
    Promise.all([
      dataAdapter.adminGetAllUsers(),
      dataAdapter.adminGetAllowlist(),
      dataAdapter.getQuotes(),
      dataAdapter.getStarterPacks(),
      dataAdapter.getAppConfig(),
    ])
      .then(([u, al, q, p, cfg]) => {
        if (!active) return;
        setUsers(u);
        setAllowlistText(al.emails.join('\n'));
        setQuotes(q);
        setPacks(p);
        setAppConfig(cfg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  const handleStatusChange = async (uid: string, status: UserStatus) => {
    await dataAdapter.adminUpdateUserStatus(uid, status);
    setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, status } : u)));
    flash('Member status updated.');
  };

  const handleApproveUser = async (member: UserProfile) => {
    await dataAdapter.adminApproveUser(member.uid, member.email);
    const [updatedUsers, updatedAllowlist] = await Promise.all([
      dataAdapter.adminGetAllUsers(),
      dataAdapter.adminGetAllowlist(),
    ]);
    setUsers(updatedUsers);
    setAllowlistText(updatedAllowlist.emails.join('\n'));
    flash(`Approved ${member.email}.`);
  };

  const handleRejectUser = async (member: UserProfile) => {
    await dataAdapter.adminRejectUser(member.uid, member.email);
    const [updatedUsers, updatedAllowlist] = await Promise.all([
      dataAdapter.adminGetAllUsers(),
      dataAdapter.adminGetAllowlist(),
    ]);
    setUsers(updatedUsers);
    setAllowlistText(updatedAllowlist.emails.join('\n'));
    flash(`Rejected ${member.email}.`);
  };

  const handleSaveAllowlist = async () => {
    const emails = allowlistText
      .split(/[\n,]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    await dataAdapter.adminUpdateAllowlist(emails);
    flash('Allowlist saved.');
  };

  const handleAddQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qText.trim()) return;
    const saved = await dataAdapter.adminSaveQuote({
      text: qText.trim(),
      author: qAuthor.trim() || 'Unknown',
      category: qCategory.trim() || 'general',
      active: true,
    });
    setQuotes((prev) => [...prev, saved]);
    setQText('');
    setQAuthor('');
    flash('Quote added.');
  };

  const handleToggleQuote = async (q: QuoteTemplate) => {
    const saved = await dataAdapter.adminSaveQuote({ ...q, active: !q.active });
    setQuotes((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
  };

  const handleDeleteQuote = async (id: string) => {
    await dataAdapter.adminDeleteQuote(id);
    setQuotes((prev) => prev.filter((q) => q.id !== id));
  };

  const handleAddPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packTitle.trim()) return;
    const habitNames = packHabitsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const saved = await dataAdapter.adminSaveStarterPack({
      title: packTitle.trim(),
      description: packDesc.trim() || 'Starter habit pack',
      habits: habitNames.map((name) => ({
        name,
        targetPerWeek: 5,
        color: '#4f46e5',
        icon: '✓',
      })),
      goals: [],
    });
    setPacks((prev) => [...prev, saved]);
    setPackTitle('');
    setPackDesc('');
    flash('Starter pack created.');
  };

  const handleDeletePack = async (id: string) => {
    await dataAdapter.adminDeleteStarterPack(id);
    setPacks((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await dataAdapter.adminUpdateAppConfig(appConfig);
    flash('Settings saved.');
  };

  const handleExportOwnJson = async () => {
    if (!user) return;
    const [habits, logs, goals, achievements] = await Promise.all([
      dataAdapter.getHabits(user.uid),
      dataAdapter.getDailyLogsRange(user.uid, '2027-01-01', '2027-12-31'),
      dataAdapter.getGoals(user.uid),
      dataAdapter.getAchievements(user.uid),
    ]);
    const blob = new Blob(
      [JSON.stringify({ habits, logs, goals, achievements }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tracker-2027-export-${user.uid.slice(0, 6)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const activeThisWeek = users.filter(
    (u) => u.lastActiveAt && new Date(u.lastActiveAt) >= weekAgo
  ).length;
  const pendingRequests = users.filter((u) => u.status === 'pending').length;
  const approvedCount = users.filter((u) => u.status === 'approved').length;
  const rejectedCount = users.filter((u) => u.status === 'rejected').length;
  const filteredUsers =
    memberFilter === 'all' ? users : users.filter((u) => u.status === memberFilter);
  const activeQuotesCount = quotes.filter((q) => q.active).length;

  const sidebarItems: Array<{ key: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'members', label: 'Members & Allowlist', icon: Users },
    { key: 'quotes', label: 'Daily Quotes', icon: Quote },
    { key: 'templates', label: 'Shared Templates', icon: Package },
    { key: 'settings', label: 'Announcements & Settings', icon: Megaphone },
  ];

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-secondary">
        Loading admin portal...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
      <aside className="rounded-2xl border border-subtle bg-surface p-3 h-fit space-y-1">
        <div className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-secondary">
          Admin Portal
        </div>
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors text-left ${
                active
                  ? 'bg-accent-soft text-accent'
                  : 'text-secondary hover:text-primary hover:bg-surface-hover'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      <div className="space-y-5 min-w-0">
        {notice && (
          <div className="rounded-xl border border-accent/40 bg-accent-soft px-4 py-2 text-xs font-medium text-accent">
            {notice}
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Members', value: users.length },
              { label: 'Active This Week', value: activeThisWeek },
              { label: 'Pending Requests', value: pendingRequests },
              { label: 'Active Quotes', value: activeQuotesCount },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-subtle bg-surface p-4 space-y-1"
              >
                <p className="text-xs text-secondary">{kpi.label}</p>
                <p className="text-2xl font-bold text-primary">{kpi.value}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'members' && (
          <div className="space-y-5">
            <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-primary">
                  Pending Requests ({pendingRequests})
                </h2>
                <span className="text-xs text-secondary">
                  Confirmed emails awaiting approval
                </span>
              </div>

              {pendingRequests === 0 ? (
                <p className="text-xs text-secondary py-2">
                  No pending access requests right now.
                </p>
              ) : (
                <div className="divide-y divide-subtle">
                  {users
                    .filter((u) => u.status === 'pending')
                    .map((u) => (
                      <div
                        key={u.uid}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-primary truncate">
                            {u.name || u.email}
                          </p>
                          <p className="text-xs text-secondary truncate">
                            {u.email} · Confirmed{' '}
                            {new Date(u.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleApproveUser(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:opacity-90"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRejectUser(u)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-subtle bg-canvas hover:bg-surface-hover text-xs font-medium text-danger"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-subtle bg-surface p-5 space-y-3">
              <h2 className="text-sm font-semibold text-primary">Allowlist Emails</h2>
              <p className="text-xs text-secondary">
                One email per line (or comma-separated). Only allowlisted users can access tracker pages.
              </p>
              <textarea
                rows={4}
                value={allowlistText}
                onChange={(e) => setAllowlistText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-xs font-mono text-primary"
              />
              <ThemePrimaryButton
                type="button"
                onClick={() => void handleSaveAllowlist()}
                className="px-4 py-2 rounded-xl text-xs font-semibold"
              >
                Save Allowlist
              </ThemePrimaryButton>
            </section>

            <section
              className="rounded-2xl border border-subtle bg-surface p-5 space-y-3 overflow-x-auto"
              data-lenis-prevent
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-primary">Member Metadata</h2>
                <div className="inline-flex rounded-xl border border-subtle bg-canvas p-1 gap-1">
                  {(
                    [
                      { key: 'all', label: `All (${users.length})` },
                      { key: 'pending', label: `Pending (${pendingRequests})` },
                      { key: 'approved', label: `Approved (${approvedCount})` },
                      { key: 'rejected', label: `Rejected (${rejectedCount})` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setMemberFilter(item.key)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                        memberFilter === item.key
                          ? 'bg-surface text-primary border border-subtle'
                          : 'text-secondary hover:text-primary'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-subtle text-secondary">
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-3 font-medium text-primary">{u.name}</td>
                      <td className="py-2.5 pr-3 text-secondary">{u.email}</td>
                      <td className="py-2.5 pr-3 capitalize">{u.status}</td>
                      <td className="py-2.5">
                        <select
                          value={u.status}
                          onChange={(e) =>
                            void handleStatusChange(u.uid, e.target.value as UserStatus)
                          }
                          className="px-2 py-1 rounded-lg border border-subtle bg-canvas text-xs text-primary"
                        >
                          <option value="pending">pending</option>
                          <option value="approved">approved</option>
                          <option value="rejected">rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {tab === 'quotes' && (
          <div className="space-y-5">
            <form
              onSubmit={handleAddQuote}
              className="rounded-2xl border border-subtle bg-surface p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-primary">Add Daily Quote</h2>
              <input
                type="text"
                required
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Quote text..."
                className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={qAuthor}
                  onChange={(e) => setQAuthor(e.target.value)}
                  placeholder="Author"
                  className="px-3 py-2 rounded-xl border border-subtle bg-canvas text-xs text-primary"
                />
                <input
                  type="text"
                  value={qCategory}
                  onChange={(e) => setQCategory(e.target.value)}
                  placeholder="Category"
                  className="px-3 py-2 rounded-xl border border-subtle bg-canvas text-xs text-primary"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
                >
                  Add Quote
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {quotes.map((q) => (
                <div
                  key={q.id}
                  className="rounded-2xl border border-subtle bg-surface p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-primary">&ldquo;{q.text}&rdquo;</p>
                    <p className="text-xs text-secondary">
                      — {q.author} · {q.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleQuote(q)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        q.active
                          ? 'bg-accent-soft text-accent border-accent/30'
                          : 'bg-canvas text-secondary border-subtle'
                      }`}
                    >
                      {q.active ? 'Active' : 'Inactive'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteQuote(q.id)}
                      className="p-1.5 rounded-lg text-secondary hover:text-danger"
                      aria-label="Delete quote"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="space-y-5">
            <form
              onSubmit={handleAddPack}
              className="rounded-2xl border border-subtle bg-surface p-5 space-y-3"
            >
              <h2 className="text-sm font-semibold text-primary">Create Starter Pack</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={packTitle}
                  onChange={(e) => setPackTitle(e.target.value)}
                  placeholder="Pack title (e.g., Morning Focus)"
                  className="px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary"
                />
                <input
                  type="text"
                  value={packDesc}
                  onChange={(e) => setPackDesc(e.target.value)}
                  placeholder="Short description"
                  className="px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary"
                />
              </div>
              <div>
                <label className="block text-xs text-secondary mb-1">
                  Habits (comma-separated)
                </label>
                <input
                  type="text"
                  value={packHabitsCsv}
                  onChange={(e) => setPackHabitsCsv(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-xs text-primary"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
              >
                Create Starter Pack
              </button>
            </form>

            <div className="space-y-2">
              {packs.map((pack) => (
                <div
                  key={pack.id}
                  className="rounded-2xl border border-subtle bg-surface p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-primary">{pack.title}</h3>
                    <p className="text-xs text-secondary">{pack.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeletePack(pack.id)}
                    className="p-1.5 rounded-lg text-secondary hover:text-danger"
                    aria-label="Delete pack"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            <form
              onSubmit={handleSaveConfig}
              className="rounded-2xl border border-subtle bg-surface p-5 space-y-4"
            >
              <h2 className="text-sm font-semibold text-primary">Announcements &amp; Defaults</h2>
              <div>
                <label className="block text-xs text-secondary mb-1">
                  Top Banner Announcement (leave blank to hide)
                </label>
                <input
                  type="text"
                  value={appConfig.announcement ?? ''}
                  onChange={(e) =>
                    setAppConfig({ ...appConfig, announcement: e.target.value })
                  }
                  placeholder="Welcome to 2027 Tracker!"
                  className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-secondary mb-1">Default Theme</label>
                  <select
                    value={appConfig.defaultTheme}
                    onChange={(e) =>
                      setAppConfig({
                        ...appConfig,
                        defaultTheme: e.target.value as ThemeMode,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary"
                  >
                    <option value="light-minimal">light-minimal</option>
                    <option value="dark-focus">dark-focus</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-secondary mb-1">
                    Default Sleep Target (hrs)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={4}
                    max={12}
                    value={appConfig.defaultSleepHours}
                    onChange={(e) =>
                      setAppConfig({
                        ...appConfig,
                        defaultSleepHours: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-subtle bg-canvas text-sm text-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold hover:opacity-90"
              >
                Save Settings
              </button>
            </form>

            <section className="rounded-2xl border border-subtle bg-surface p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-primary">Export Your Own Data</h3>
                <p className="text-xs text-secondary">
                  Downloads only your personal habits, logs, goals, and achievements as JSON.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleExportOwnJson()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-subtle bg-canvas hover:bg-surface-hover text-xs font-medium text-primary"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
