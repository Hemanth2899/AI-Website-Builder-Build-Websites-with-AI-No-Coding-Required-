import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  BarChart2,
  CreditCard,
  Download,
  ExternalLink,
  FileBarChart2,
  Globe,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { STARTER_TEMPLATES } from '../../data/templates.ts';
import {
  adminFetchOverview,
  adminGetPlatformSettings,
  adminRespondTicket,
  adminSavePlatformSettings,
  adminUpdateUserRole,
  deleteTemplate,
  deleteWebsite,
  listTemplates,
  makeId,
  upsertTemplate,
} from '../../lib/firestoreService.ts';
import type {
  AiGenerationLog,
  PaymentRecord,
  PlatformSettings,
  SubscriptionRecord,
  SupportTicket,
  TemplateItem,
  UserProfile,
  Website,
} from '../../types/builder.ts';

type AdminTab =
  | 'overview'
  | 'users'
  | 'websites'
  | 'templates'
  | 'ai'
  | 'subscriptions'
  | 'payments'
  | 'tickets'
  | 'reports'
  | 'settings';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [websites, setWebsites] = useState<Website[]>([]);
  const [aiLogs, setAiLogs] = useState<AiGenerationLog[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    id: 'global',
    maintenanceMode: false,
    defaultModel: 'gemini-4-hydrogen',
    freeAiQuota: 15,
    proAiQuota: 200,
    allowPublicSignups: true,
  });

  // Template create modal / inline form
  const [newTplName, setNewTplName] = useState('');
  const [newTplCategory, setNewTplCategory] = useState('SaaS');
  const [newTplDesc, setNewTplDesc] = useState('');
  const [syncingTpl, setSyncingTpl] = useState(false);

  // Ticket reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, { status: SupportTicket['status']; reply: string }>>({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [overview, tpls, settings] = await Promise.all([
        adminFetchOverview(),
        listTemplates(),
        adminGetPlatformSettings(),
      ]);
      setUsers(overview.users);
      setWebsites(overview.websites);
      setAiLogs(overview.aiGenerations);
      setSubscriptions(overview.subscriptions);
      setPayments(overview.payments);
      setTickets(overview.tickets);
      setTemplates(tpls);
      setPlatformSettings(settings);
    } catch (err: any) {
      setError(err?.message || 'Unable to load admin console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const totalRevenue = useMemo(
    () => payments.filter((p) => p.status === 'paid').reduce((acc, p) => acc + (p.amountUsd || 0), 0),
    [payments]
  );

  const publishedCount = useMemo(
    () => websites.filter((w) => w.status === 'published').length,
    [websites]
  );

  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status !== 'resolved').length,
    [tickets]
  );

  const planChartData = useMemo(() => {
    const counts = { free: 0, pro: 0, enterprise: 0 };
    for (const s of subscriptions) {
      if (s.plan in counts) counts[s.plan] += 1;
    }
    return [
      { plan: 'Starter', count: counts.free },
      { plan: 'Pro Studio', count: counts.pro },
      { plan: 'Scale', count: counts.enterprise },
    ];
  }, [subscriptions]);

  const handleToggleRole = async (u: UserProfile) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    await adminUpdateUserRole(u.uid, nextRole);
    setUsers((prev) => prev.map((item) => (item.uid === u.uid ? { ...item, role: nextRole } : item)));
  };

  const handleDeleteWebsite = async (websiteId: string) => {
    await deleteWebsite(websiteId);
    setWebsites((prev) => prev.filter((w) => w.id !== websiteId));
  };

  const handleSyncStarterTemplates = async () => {
    if (!user) return;
    setSyncingTpl(true);
    try {
      for (const tpl of STARTER_TEMPLATES) {
        await upsertTemplate(tpl, user.uid);
      }
      const latest = await listTemplates();
      setTemplates(latest);
    } finally {
      setSyncingTpl(false);
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newTplName.trim()) return;
    const base = STARTER_TEMPLATES[0];
    const tpl: TemplateItem = {
      id: makeId('tpl'),
      name: newTplName.trim().slice(0, 120),
      category: newTplCategory.trim().slice(0, 60) || 'SaaS',
      description: newTplDesc.trim().slice(0, 500) || 'Custom studio starter template.',
      thumbnailUrl: base.thumbnailUrl,
      featured: true,
      theme: base.theme,
      pages: base.pages,
    };
    await upsertTemplate(tpl, user.uid);
    setNewTplName('');
    setNewTplDesc('');
    setTemplates(await listTemplates());
  };

  const handleToggleTemplateFeatured = async (tpl: TemplateItem) => {
    if (!user) return;
    const updated: TemplateItem = {
      id: tpl.id,
      name: tpl.name,
      category: tpl.category,
      description: tpl.description,
      thumbnailUrl: tpl.thumbnailUrl,
      featured: !tpl.featured,
      theme: tpl.theme,
      pages: tpl.pages,
    };
    await upsertTemplate(updated, user.uid);
    setTemplates((prev) => prev.map((item) => (item.id === tpl.id ? updated : item)));
  };

  const handleDeleteTemplate = async (id: string) => {
    await deleteTemplate(id);
    setTemplates((prev) => prev.filter((t) => t.id !== id));
  };

  const handleRespondTicket = async (t: SupportTicket) => {
    const draft = replyDrafts[t.id] || { status: t.status, reply: t.adminReply || '' };
    await adminRespondTicket(t.id, draft.status, draft.reply);
    setTickets((prev) =>
      prev.map((item) =>
        item.id === t.id ? { ...item, status: draft.status, adminReply: draft.reply } : item
      )
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg(null);
    try {
      await adminSavePlatformSettings(platformSettings);
      setSettingsSavedMsg('Platform configuration saved.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportReportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total Users', String(users.length)],
      ['Total Websites', String(websites.length)],
      ['Published Websites', String(publishedCount)],
      ['AI Generations Logged', String(aiLogs.length)],
      ['Paid Invoices Total (USD)', String(totalRevenue)],
      ['Open Support Tickets', String(openTicketsCount)],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auraforge-admin-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'websites', label: 'Websites', icon: Globe },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'ai', label: 'AI Usage', icon: Sparkles },
    { id: 'subscriptions', label: 'Subscriptions', icon: Activity },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
    { id: 'reports', label: 'Reports', icon: FileBarChart2 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex">
      <aside className="w-[250px] bg-[#0a0e1a] border-r border-slate-800/80 flex flex-col shrink-0">
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-amber-400" />
          <span className="font-display text-base font-bold text-white">AuraForge Admin</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Workspace
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-slate-800/80 bg-[#070912]/90 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-20">
          <div>
            <h1 className="font-display text-lg font-semibold text-white capitalize">
              {tabs.find((t) => t.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0e1324] text-xs font-medium text-slate-300 hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {error && (
            <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-950/30 text-sm text-rose-200">
              {error}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
                  <div className="text-xs text-slate-400">Total Users</div>
                  <div className="font-display text-3xl font-bold text-white mt-2 tabular-nums">
                    {users.length}
                  </div>
                </div>
                <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
                  <div className="text-xs text-slate-400">Websites / Published</div>
                  <div className="font-display text-3xl font-bold text-white mt-2 tabular-nums">
                    {websites.length} / {publishedCount}
                  </div>
                </div>
                <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
                  <div className="text-xs text-slate-400">AI Generations</div>
                  <div className="font-display text-3xl font-bold text-white mt-2 tabular-nums">
                    {aiLogs.length}
                  </div>
                </div>
                <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
                  <div className="text-xs text-slate-400">Simulated Revenue</div>
                  <div className="font-display text-3xl font-bold text-white mt-2 tabular-nums">
                    ${totalRevenue}
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-[#0e1324] border border-slate-800 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-base font-semibold text-white">
                      Subscriptions by Tier
                    </h2>
                    <BarChart2 className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={planChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="plan" stroke="#94a3b8" fontSize={12} />
                        <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#070912',
                            borderColor: '#1e293b',
                            borderRadius: '8px',
                            color: '#f8fafc',
                          }}
                        />
                        <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-base font-semibold text-white">Operational Queue</h2>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-[#070912] border border-slate-800">
                      <span className="text-slate-300">Open Support Tickets</span>
                      <span className="font-mono font-semibold text-amber-300 tabular-nums">
                        {openTicketsCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-[#070912] border border-slate-800">
                      <span className="text-slate-300">Templates Catalog</span>
                      <span className="font-mono font-semibold text-indigo-300 tabular-nums">
                        {templates.length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-[#070912] border border-slate-800">
                      <span className="text-slate-300">Default AI Model</span>
                      <span className="font-mono text-xs text-slate-200">
                        {platformSettings.defaultModel}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a0e1a] border-b border-slate-800 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Creator</th>
                      <th className="px-5 py-3.5 font-medium">Email</th>
                      <th className="px-5 py-3.5 font-medium">Plan</th>
                      <th className="px-5 py-3.5 font-medium">AI Credits</th>
                      <th className="px-5 py-3.5 font-medium">Role</th>
                      <th className="px-5 py-3.5 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {users.map((u) => (
                      <tr key={u.uid} className="hover:bg-slate-900/40">
                        <td className="px-5 py-3.5 font-medium text-white">{u.displayName}</td>
                        <td className="px-5 py-3.5 text-slate-300">{u.email}</td>
                        <td className="px-5 py-3.5 capitalize text-slate-300">{u.plan}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums">
                          {u.aiCreditsUsed} / {u.aiCreditsLimit}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`text-xs font-semibold capitalize ${
                              u.role === 'admin' ? 'text-amber-300' : 'text-slate-400'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleToggleRole(u)}
                            className="px-3 py-1 rounded-lg border border-slate-700 hover:border-indigo-500 text-xs text-slate-200"
                          >
                            Make {u.role === 'admin' ? 'User' : 'Admin'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'websites' && (
            <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a0e1a] border-b border-slate-800 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Website</th>
                      <th className="px-5 py-3.5 font-medium">Owner</th>
                      <th className="px-5 py-3.5 font-medium">Slug</th>
                      <th className="px-5 py-3.5 font-medium">Status</th>
                      <th className="px-5 py-3.5 font-medium">Visits</th>
                      <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {websites.map((w) => (
                      <tr key={w.id} className="hover:bg-slate-900/40">
                        <td className="px-5 py-3.5 font-medium text-white">{w.name}</td>
                        <td className="px-5 py-3.5 text-slate-400">{w.ownerEmail || w.ownerId}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-indigo-300">/sites/{w.slug}</td>
                        <td className="px-5 py-3.5 capitalize text-xs">
                          <span className={w.status === 'published' ? 'text-emerald-400' : 'text-slate-400'}>
                            {w.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums">
                          {w.visitorCount ?? 0}
                        </td>
                        <td className="px-5 py-3.5 text-right flex items-center justify-end gap-2">
                          {w.status === 'published' && (
                            <a
                              href={`/sites/${w.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white"
                              title="View live site"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteWebsite(w.id)}
                            className="p-1.5 rounded-lg border border-rose-900/60 text-rose-300 hover:bg-rose-950/40"
                            title="Delete website"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'templates' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0e1324] border border-slate-800 rounded-xl p-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">Starter Template Catalog</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Seed built-in starter blueprints or add custom templates for users.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSyncStarterTemplates()}
                  disabled={syncingTpl}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingTpl ? 'animate-spin' : ''}`} />
                  Sync Starter Templates
                </button>
              </div>

              <form
                onSubmit={(e) => void handleCreateTemplate(e)}
                className="bg-[#0e1324] border border-slate-800 rounded-xl p-5 grid sm:grid-cols-4 gap-3 items-end"
              >
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Template Name</span>
                  <input
                    type="text"
                    value={newTplName}
                    onChange={(e) => setNewTplName(e.target.value)}
                    placeholder="e.g. Fintech Core"
                    required
                    className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Category</span>
                  <input
                    type="text"
                    value={newTplCategory}
                    onChange={(e) => setNewTplCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-slate-400">Description</span>
                  <input
                    type="text"
                    value={newTplDesc}
                    onChange={(e) => setNewTplDesc(e.target.value)}
                    placeholder="Short template overview"
                    className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-indigo-500/40 bg-indigo-600/20 hover:bg-indigo-600/30 text-sm font-medium text-indigo-200"
                >
                  <Plus className="w-4 h-4" />
                  Add Template
                </button>
              </form>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="bg-[#0e1324] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{tpl.category}</span>
                        <span>{tpl.featured ? 'Featured' : 'Standard'}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-white">{tpl.name}</h3>
                      <p className="text-xs text-slate-400 leading-relaxed">{tpl.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => void handleToggleTemplateFeatured(tpl)}
                        className="text-xs text-indigo-400 hover:text-indigo-300"
                      >
                        {tpl.featured ? 'Unfeature' : 'Mark Featured'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTemplate(tpl.id)}
                        className="text-xs text-rose-400 hover:text-rose-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'ai' && (
            <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a0e1a] border-b border-slate-800 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">User</th>
                      <th className="px-5 py-3.5 font-medium">Action</th>
                      <th className="px-5 py-3.5 font-medium">Model</th>
                      <th className="px-5 py-3.5 font-medium">Prompt</th>
                      <th className="px-5 py-3.5 font-medium">Latency</th>
                      <th className="px-5 py-3.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {aiLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-900/40">
                        <td className="px-5 py-3.5 text-xs text-slate-300">
                          {log.ownerEmail || log.ownerId}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-indigo-300">
                          {log.actionType}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-400">{log.model}</td>
                        <td className="px-5 py-3.5 text-xs text-slate-300 max-w-md truncate">
                          {log.prompt}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-400 tabular-nums">
                          {log.durationMs ? `${log.durationMs}ms` : '—'}
                        </td>
                        <td className="px-5 py-3.5 text-xs capitalize">
                          <span className={log.status === 'success' ? 'text-emerald-400' : 'text-rose-400'}>
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'subscriptions' && (
            <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a0e1a] border-b border-slate-800 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Subscriber</th>
                      <th className="px-5 py-3.5 font-medium">Plan</th>
                      <th className="px-5 py-3.5 font-medium">Cycle</th>
                      <th className="px-5 py-3.5 font-medium">AI Limit</th>
                      <th className="px-5 py-3.5 font-medium">Site Limit</th>
                      <th className="px-5 py-3.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {subscriptions.map((s) => (
                      <tr key={s.uid} className="hover:bg-slate-900/40">
                        <td className="px-5 py-3.5 text-slate-200">{s.email || s.uid}</td>
                        <td className="px-5 py-3.5 capitalize font-medium text-white">{s.plan}</td>
                        <td className="px-5 py-3.5 capitalize text-slate-400">{s.billingCycle}</td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums">
                          {s.monthlyAiLimit}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-300 tabular-nums">
                          {s.siteLimit}
                        </td>
                        <td className="px-5 py-3.5 capitalize text-xs text-emerald-400">{s.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0a0e1a] border-b border-slate-800 text-xs text-slate-400">
                    <tr>
                      <th className="px-5 py-3.5 font-medium">Invoice</th>
                      <th className="px-5 py-3.5 font-medium">Account</th>
                      <th className="px-5 py-3.5 font-medium">Plan</th>
                      <th className="px-5 py-3.5 font-medium">Amount</th>
                      <th className="px-5 py-3.5 font-medium">Card</th>
                      <th className="px-5 py-3.5 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                          No payment records yet.
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-900/40">
                          <td className="px-5 py-3.5 font-mono text-xs text-indigo-300">{p.invoiceNumber}</td>
                          <td className="px-5 py-3.5 text-slate-300">{p.email || p.uid}</td>
                          <td className="px-5 py-3.5 capitalize text-white">{p.plan}</td>
                          <td className="px-5 py-3.5 font-mono tabular-nums text-white">
                            ${p.amountUsd} {p.currency}
                          </td>
                          <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                            •••• {p.cardLast4 || '4242'}
                          </td>
                          <td className="px-5 py-3.5 capitalize text-xs text-emerald-400">{p.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'tickets' && (
            <div className="space-y-4">
              {tickets.length === 0 ? (
                <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
                  No support tickets submitted yet.
                </div>
              ) : (
                tickets.map((t) => {
                  const draft = replyDrafts[t.id] || {
                    status: t.status,
                    reply: t.adminReply || '',
                  };
                  return (
                    <div
                      key={t.id}
                      className="bg-[#0e1324] border border-slate-800 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-white">{t.subject}</h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {t.email || t.uid} · {t.category} · {t.priority} priority
                          </p>
                        </div>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [t.id]: {
                                ...draft,
                                status: e.target.value as SupportTicket['status'],
                              },
                            }))
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#070912] border border-slate-700 text-xs text-white"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </div>
                      <p className="text-sm text-slate-300">{t.message}</p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          value={draft.reply}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [t.id]: { ...draft, reply: e.target.value },
                            }))
                          }
                          placeholder="Write an official response..."
                          className="flex-1 px-3.5 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRespondTicket(t)}
                          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                        >
                          Update Ticket
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'reports' && (
            <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    Platform Executive Summary
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Aggregated publishing rates, AI execution success, and billing totals.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportReportCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV Report
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#070912] border border-slate-800">
                  <div className="text-xs text-slate-400">Site Publish Rate</div>
                  <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
                    {websites.length
                      ? `${Math.round((publishedCount / websites.length) * 100)}%`
                      : '0%'}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#070912] border border-slate-800">
                  <div className="text-xs text-slate-400">AI Success Rate</div>
                  <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
                    {aiLogs.length
                      ? `${Math.round(
                          (aiLogs.filter((l) => l.status === 'success').length / aiLogs.length) * 100
                        )}%`
                      : '100%'}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#070912] border border-slate-800">
                  <div className="text-xs text-slate-400">Paid Conversion Rate</div>
                  <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
                    {subscriptions.length
                      ? `${Math.round(
                          (subscriptions.filter((s) => s.plan !== 'free').length /
                            subscriptions.length) *
                            100
                        )}%`
                      : '0%'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <form
              onSubmit={(e) => void handleSaveSettings(e)}
              className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 max-w-2xl space-y-5"
            >
              <h2 className="font-display text-base font-semibold text-white">
                Global Platform Settings
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-300">Default Gemini Model</span>
                  <input
                    type="text"
                    value={platformSettings.defaultModel}
                    onChange={(e) =>
                      setPlatformSettings((p) => ({ ...p, defaultModel: e.target.value }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white font-mono"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-300">Starter Monthly AI Quota</span>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={platformSettings.freeAiQuota}
                    onChange={(e) =>
                      setPlatformSettings((p) => ({
                        ...p,
                        freeAiQuota: Number(e.target.value) || 15,
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white font-mono"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-300">Pro Monthly AI Quota</span>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={platformSettings.proAiQuota}
                    onChange={(e) =>
                      setPlatformSettings((p) => ({
                        ...p,
                        proAiQuota: Number(e.target.value) || 200,
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white font-mono"
                  />
                </label>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={platformSettings.allowPublicSignups}
                    onChange={(e) =>
                      setPlatformSettings((p) => ({
                        ...p,
                        allowPublicSignups: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-700 bg-[#070912] text-indigo-600"
                  />
                  Allow new user sign-ups
                </label>
                <label className="flex items-center gap-3 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={platformSettings.maintenanceMode}
                    onChange={(e) =>
                      setPlatformSettings((p) => ({
                        ...p,
                        maintenanceMode: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-700 bg-[#070912] text-indigo-600"
                  />
                  Maintenance Mode banner
                </label>
              </div>

              {settingsSavedMsg && (
                <div className="p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/30 text-xs text-emerald-200">
                  {settingsSavedMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white"
              >
                {savingSettings ? 'Saving...' : 'Save Platform Settings'}
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
