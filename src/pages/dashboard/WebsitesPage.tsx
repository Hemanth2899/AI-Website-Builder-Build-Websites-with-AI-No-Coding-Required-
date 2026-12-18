import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  deleteWebsite,
  duplicateWebsite,
  listUserWebsites,
  updateWebsiteMeta,
} from '../../lib/firestoreService.ts';
import type { Website } from '../../types/builder.ts';

export function WebsitesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [websites, setWebsites] = useState<Website[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listUserWebsites(user.uid);
      setWebsites(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load websites.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user]);

  const filtered = websites.filter((w) => {
    const matchStatus = statusFilter === 'all' || w.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch = !q || w.name.toLowerCase().includes(q) || w.slug.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const handleRename = async (id: string) => {
    if (!renameValue.trim()) return;
    setBusyId(id);
    try {
      await updateWebsiteMeta(id, { name: renameValue.trim().slice(0, 120) });
      setRenamingId(null);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (id: string) => {
    if (!user) return;
    setBusyId(id);
    try {
      const newId = await duplicateWebsite(user.uid, user.email || '', id);
      navigate(`/studio/${newId}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await deleteWebsite(id);
      setWebsites((prev) => prev.filter((w) => w.id !== id));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">My Websites</h1>
          <p className="text-sm text-slate-400 mt-1">
            Open any project in the visual studio, duplicate, or manage published sites.
          </p>
        </div>
        <Link
          to="/dashboard/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white whitespace-nowrap self-start"
        >
          <Plus className="w-4 h-4" />
          New AI Website
        </Link>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-950/50 border border-red-800 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0e1324] border border-slate-800 self-start">
          {(['all', 'published', 'draft'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                statusFilter === tab ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or slug..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0e1324] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-[#0e1324] border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#0e1324] border border-dashed border-slate-800 rounded-xl p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-white">No matching websites</p>
          <p className="text-xs text-slate-400">
            Generate a new website with AI or adjust your filter criteria.
          </p>
          <Link
            to="/dashboard/create"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            Create Website
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((w) => (
            <div
              key={w.id}
              className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{w.status === 'published' ? 'Published' : 'Draft'}</span>
                  <span className="font-mono">/sites/{w.slug}</span>
                </div>

                {renamingId === w.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#070912] border border-indigo-500 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleRename(w.id)}
                      className="px-3 py-1.5 rounded bg-indigo-600 text-xs font-medium text-white"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <h2 className="font-display text-lg font-semibold text-white truncate">{w.name}</h2>
                )}

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {w.description || `${w.industry || 'Custom'} website built in AuraForge.`}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                <Link
                  to={`/studio/${w.id}`}
                  className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
                >
                  Open Studio
                </Link>
                <div className="flex items-center gap-1">
                  {w.status === 'published' && (
                    <a
                      href={`/sites/${w.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                      title="Open live published URL"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(w.id);
                      setRenameValue(w.name);
                    }}
                    disabled={busyId === w.id}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    title="Rename website"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(w.id)}
                    disabled={busyId === w.id}
                    className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    title="Duplicate website"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(w.id)}
                    disabled={busyId === w.id}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800"
                    title="Delete website"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
