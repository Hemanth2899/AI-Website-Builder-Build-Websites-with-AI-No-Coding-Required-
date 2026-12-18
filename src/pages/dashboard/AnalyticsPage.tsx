import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, BarChart3, Globe } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  listAnalyticsForOwner,
  listUserWebsites,
  recordSimulatedVisit,
} from '../../lib/firestoreService.ts';
import type { AnalyticsEvent, Website } from '../../types/builder.ts';

export function AnalyticsPage() {
  const { user } = useAuth();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [sites, evts] = await Promise.all([
        listUserWebsites(user.uid),
        listAnalyticsForOwner(user.uid),
      ]);
      setWebsites(sites);
      setEvents(evts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user]);

  const filteredEvents = useMemo(
    () => (selectedSiteId === 'all' ? events : events.filter((e) => e.websiteId === selectedSiteId)),
    [events, selectedSiteId]
  );

  const deviceData = useMemo(() => {
    const counts = { desktop: 0, tablet: 0, mobile: 0 };
    filteredEvents.forEach((e) => {
      counts[e.deviceType] = (counts[e.deviceType] || 0) + 1;
    });
    return [
      { device: 'Desktop', visits: counts.desktop },
      { device: 'Tablet', visits: counts.tablet },
      { device: 'Mobile', visits: counts.mobile },
    ];
  }, [filteredEvents]);

  const dailySeries = useMemo(() => {
    const map = new Map<string, number>();
    filteredEvents.forEach((e) => {
      const dt = e.createdAt?.seconds ? new Date(e.createdAt.seconds * 1000) : new Date();
      const key = dt.toISOString().slice(5, 10);
      map.set(key, (map.get(key) || 0) + 1);
    });
    if (map.size === 0) {
      const today = new Date().toISOString().slice(5, 10);
      return [{ day: today, visits: 0 }];
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, visits]) => ({ day, visits }));
  }, [filteredEvents]);

  const publishedSites = websites.filter((w) => w.status === 'published');

  const handleSimulateVisit = async () => {
    const target =
      (selectedSiteId !== 'all' ? websites.find((w) => w.id === selectedSiteId) : publishedSites[0]) ||
      publishedSites[0];
    if (!target) return;
    setRecording(true);
    try {
      const devices: AnalyticsEvent['deviceType'][] = ['desktop', 'mobile', 'tablet'];
      const refs = ['direct', 'google.com', 'github.com', 'producthunt.com'];
      await recordSimulatedVisit({
        website: target,
        deviceType: devices[Math.floor(Math.random() * devices.length)],
        referrer: refs[Math.floor(Math.random() * refs.length)],
      });
      await load();
    } finally {
      setRecording(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Website Analytics</h1>
          <p className="text-sm text-slate-400 mt-1">
            Visitor traffic, device distribution, and live pageviews across your published sites.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedSiteId}
            onChange={(e) => setSelectedSiteId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#0e1324] border border-slate-800 text-xs text-white"
          >
            <option value="all">All Websites ({websites.length})</option>
            {websites.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>

          {publishedSites.length > 0 && (
            <button
              type="button"
              disabled={recording}
              onClick={() => void handleSimulateVisit()}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white whitespace-nowrap"
            >
              {recording ? 'Logging...' : 'Record Test Visit'}
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Total Pageviews</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {loading ? '—' : filteredEvents.length}
          </p>
        </div>
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Published Sites Tracked</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {publishedSites.length}
          </p>
        </div>
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Top Device Share</p>
          <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
            {filteredEvents.length === 0
              ? '—'
              : deviceData.sort((a, b) => b.visits - a.visits)[0].device}
          </p>
        </div>
      </div>

      {filteredEvents.length === 0 && !loading ? (
        <div className="bg-[#0e1324] border border-dashed border-slate-800 rounded-xl p-12 text-center space-y-3">
          <BarChart3 className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-white">No visitor traffic recorded yet</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Publish a website in Studio and open its live <span className="font-mono">/sites/:slug</span> URL—every visit is recorded automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span>Daily Pageviews</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1324',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    stroke="#6366f1"
                    fill="#6366f1"
                    fillOpacity={0.22}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Globe className="w-4 h-4 text-indigo-400" />
              <span>Device Breakdown</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deviceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="device" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1324',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="visits" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {filteredEvents.length > 0 && (
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="font-display text-sm font-semibold text-white">Recent Visitor Events</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-6 font-medium">Slug</th>
                  <th className="py-3 px-6 font-medium">Path</th>
                  <th className="py-3 px-6 font-medium">Device</th>
                  <th className="py-3 px-6 font-medium">Referrer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredEvents.slice(0, 15).map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-900/40">
                    <td className="py-3 px-6 font-mono text-indigo-300">/sites/{ev.slug}</td>
                    <td className="py-3 px-6 font-mono text-slate-300">{ev.pagePath}</td>
                    <td className="py-3 px-6 capitalize text-slate-300">{ev.deviceType}</td>
                    <td className="py-3 px-6 text-slate-400">{ev.referrer || 'direct'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
