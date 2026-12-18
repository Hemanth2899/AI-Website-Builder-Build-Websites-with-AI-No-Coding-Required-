import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Globe, Plus, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  listAiGenerations,
  listAnalyticsForOwner,
  listUserWebsites,
} from '../../lib/firestoreService.ts';
import type { AiGenerationLog, AnalyticsEvent, Website } from '../../types/builder.ts';

export function OverviewPage() {
  const { user, profile } = useAuth();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [aiLogs, setAiLogs] = useState<AiGenerationLog[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      listUserWebsites(user.uid),
      listAiGenerations(user.uid),
      listAnalyticsForOwner(user.uid),
    ])
      .then(([sites, logs, evts]) => {
        setWebsites(sites);
        setAiLogs(logs);
        setEvents(evts);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const publishedCount = websites.filter((w) => w.status === 'published').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
            Welcome back, {profile?.displayName || 'Creator'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your AI-generated websites, track live visitors, or launch a new project.
          </p>
        </div>
        <Link
          to="/dashboard/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors whitespace-nowrap self-start"
        >
          <Sparkles className="w-4 h-4" />
          Generate Website
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Total Websites</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {loading ? '—' : websites.length}
          </p>
        </div>
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Published Live</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {loading ? '—' : publishedCount}
          </p>
        </div>
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Monthly AI Credits</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {profile?.aiCreditsUsed ?? 0} / {profile?.aiCreditsLimit ?? 15}
          </p>
        </div>
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Recorded Pageviews</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {loading ? '—' : events.length}
          </p>
        </div>
      </div>

      {/* Recent Websites & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">Recent Websites</h2>
            <Link to="/dashboard/websites" className="text-xs text-indigo-400 hover:text-indigo-300">
              View All
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-800/40 animate-pulse" />
              ))}
            </div>
          ) : websites.length === 0 ? (
            <div className="py-12 text-center space-y-4 border border-dashed border-slate-800 rounded-xl">
              <Globe className="w-8 h-8 text-slate-500 mx-auto" />
              <div>
                <p className="text-sm font-medium text-white">No websites created yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Describe your vision in plain English or clone a starter template.
                </p>
              </div>
              <div className="flex justify-center gap-3">
                <Link
                  to="/dashboard/create"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create with AI
                </Link>
                <Link
                  to="/dashboard/templates"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:border-slate-500"
                >
                  Browse Templates
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {websites.slice(0, 5).map((w) => (
                <div key={w.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      to={`/studio/${w.id}`}
                      className="text-sm font-semibold text-white hover:text-indigo-300 truncate block"
                    >
                      {w.name}
                    </Link>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {w.status === 'published' ? 'Published' : 'Draft'} · /sites/{w.slug} · {w.industry || 'Web'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {w.status === 'published' && (
                      <a
                        href={`/sites/${w.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white"
                        aria-label={`Visit live site ${w.name}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Link
                      to={`/studio/${w.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white"
                    >
                      Edit
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Recent AI Runs</h2>
          {aiLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              AI prompt history will appear here after your first generation.
            </p>
          ) : (
            <div className="space-y-3">
              {aiLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="pb-3 border-b border-slate-800/80 last:border-0 last:pb-0">
                  <p className="text-xs font-medium text-slate-200 line-clamp-2">{log.prompt}</p>
                  <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                    {log.actionType} · {log.status} · {log.durationMs ? `${(log.durationMs / 1000).toFixed(1)}s` : 'done'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
