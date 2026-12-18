import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CreditCard,
  FolderKanban,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { listNotifications, markNotificationRead } from '../../lib/firestoreService.ts';
import type { NotificationRecord } from '../../types/builder.ts';

export function DashboardLayout() {
  const { user, profile, subscription, isAdmin, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    void listNotifications(user.uid).then(setNotifications);
  }, [user, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, exact: true },
    { label: 'My Websites', to: '/dashboard/websites', icon: FolderKanban },
    { label: 'Create Website', to: '/dashboard/create', icon: Sparkles },
    { label: 'Templates', to: '/dashboard/templates', icon: LayoutTemplate },
    { label: 'Media Library', to: '/dashboard/media', icon: ImageIcon },
    { label: 'Analytics', to: '/dashboard/analytics', icon: BarChart3 },
    { label: 'Team Workspace', to: '/dashboard/team', icon: Users },
    { label: 'Billing', to: '/dashboard/billing', icon: CreditCard },
    { label: 'Settings', to: '/dashboard/settings', icon: Settings },
    { label: 'Help & Support', to: '/dashboard/support', icon: HelpCircle },
  ];

  const currentLabel =
    navItems.find((i) => (i.exact ? location.pathname === i.to : location.pathname.startsWith(i.to)))
      ?.label || 'Workspace';

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[260px] bg-[#0a0e1a] border-r border-slate-800/80 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-800/80 flex items-center justify-between">
          <Link to="/" className="font-display text-lg font-bold text-white whitespace-nowrap">
            AuraForge
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {isAdmin && (
            <div className="pt-4 mt-4 border-t border-slate-800/80">
              <Link
                to="/admin"
                onClick={() => setSidebarOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-300 hover:bg-amber-500/10 transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin Console</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="text-xs text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span className="capitalize font-medium text-slate-200">
                {subscription?.plan || profile?.plan || 'free'} Plan
              </span>
              <span className="font-mono tabular-nums">
                {profile?.aiCreditsUsed ?? 0}/{profile?.aiCreditsLimit ?? 15} AI
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(((profile?.aiCreditsUsed ?? 0) / (profile?.aiCreditsLimit || 15)) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOut().then(() => navigate('/'))}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 border-b border-slate-800/80 bg-[#070912]/90 backdrop-blur flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-400 truncate">
              <span>Dashboard</span>
              <span className="mx-2 text-slate-600">/</span>
              <span className="text-white font-medium">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 relative">
            <Link
              to="/dashboard/create"
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              New AI Website
            </Link>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-lg border border-slate-800 bg-[#0e1324] text-slate-300 hover:text-white transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded bg-indigo-600 text-[10px] font-mono text-white flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-[#0e1324] border border-slate-800 rounded-xl shadow-2xl p-4 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="text-xs font-semibold text-white">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                          n.read
                            ? 'border-slate-800/70 bg-[#070912]/40 text-slate-400'
                            : 'border-indigo-500/30 bg-indigo-950/20 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{n.title}</span>
                          {!n.read && (
                            <button
                              type="button"
                              onClick={() => void handleMarkRead(n.id)}
                              className="text-[11px] text-indigo-400 hover:text-indigo-300 shrink-0"
                            >
                              Mark read
                            </button>
                          )}
                        </div>
                        <p className="text-slate-400 leading-relaxed">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="hidden md:flex items-center gap-2.5 pl-2 border-l border-slate-800">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-xs font-semibold text-indigo-200">
                {(profile?.displayName || user?.email || 'U').slice(0, 1).toUpperCase()}
              </div>
              <div className="text-xs leading-tight max-w-[140px]">
                <div className="text-slate-200 font-medium truncate">
                  {profile?.displayName || 'Creator'}
                </div>
                <div className="text-slate-500 truncate">{user?.email}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
