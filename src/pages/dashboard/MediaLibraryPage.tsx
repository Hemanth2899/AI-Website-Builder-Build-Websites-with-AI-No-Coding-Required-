import React, { useEffect, useState } from 'react';
import { Copy, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { addMediaAsset, deleteMediaAsset, listMediaAssets } from '../../lib/firestoreService.ts';
import type { MediaAsset } from '../../types/builder.ts';

const STUDIO_ASSETS = [
  { title: 'Studio Workspace Backdrop', url: '/src/assets/images/hero_auraforge_studio_1797571514461.jpg' },
  { title: 'SaaS Telemetry Visual', url: '/src/assets/images/template_saas_analytics_1797571514110.jpg' },
  { title: 'Architectural Pavilion', url: '/src/assets/images/template_agency_portfolio_1797571515404.jpg' },
  { title: 'Anodized AI Hardware', url: '/src/assets/images/template_ai_product_1797571515714.jpg' },
  { title: 'Editorial Culinary Dish', url: '/src/assets/images/template_culinary_atelier_1797571518834.jpg' },
];

export function MediaLibraryPage() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listMediaAssets(user.uid);
      setAssets(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user]);

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    const trimmedUrl = urlInput.trim();
    if (!trimmedUrl.startsWith('https://') && !trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('/src/assets/')) {
      setError('Please enter a valid http:// or https:// image URL.');
      return;
    }
    try {
      const created = await addMediaAsset({
        ownerId: user.uid,
        title: title.trim() || 'Linked Image Asset',
        url: trimmedUrl,
        mimeType: 'image/jpeg',
        sourceType: 'url',
      });
      setAssets((prev) => [created, ...prev]);
      setTitle('');
      setUrlInput('');
    } catch (err: any) {
      setError(err?.message || 'Failed to add media asset.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Only image files (PNG, JPG, WebP, SVG) are supported.');
      return;
    }
    if (file.size > 320 * 1024) {
      setError('Please choose an image under 320 KB for workspace storage, or link an external HTTPS URL.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      try {
        const created = await addMediaAsset({
          ownerId: user.uid,
          title: file.name.replace(/\.[^.]+$/, ''),
          url: dataUrl,
          mimeType: file.type,
          sourceType: 'upload',
        });
        setAssets((prev) => [created, ...prev]);
      } catch (err: any) {
        setError(err?.message || 'Upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopy = (id: string, url: string) => {
    void navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleDelete = async (id: string) => {
    await deleteMediaAsset(id);
    setAssets((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Media Library</h1>
          <p className="text-sm text-slate-400 mt-1">
            Upload images or save URLs to insert directly inside the Visual Website Studio.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer self-start">
          <Upload className="w-4 h-4" />
          Upload Image
          <input type="file" accept="image/*" onChange={(e) => void handleFileUpload(e)} className="hidden" />
        </label>
      </div>

      <form
        onSubmit={(e) => void handleAddUrl(e)}
        className="bg-[#0e1324] border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-4">
          <label className="block text-xs text-slate-400 mb-1.5">Asset Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Hero background photo"
            className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
            required
          />
        </div>
        <div className="md:col-span-6">
          <label className="block text-xs text-slate-400 mb-1.5">Image URL (https://)</label>
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://example.com/photo.jpg"
            className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
            required
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-indigo-500 text-xs font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Add URL
          </button>
        </div>
      </form>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-950/50 border border-red-800 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* User Uploaded Assets */}
      <div className="space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Your Uploaded & Linked Assets</h2>
        {loading ? (
          <div className="h-32 bg-[#0e1324] rounded-xl animate-pulse" />
        ) : assets.length === 0 ? (
          <div className="bg-[#0e1324] border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-2">
            <ImageIcon className="w-7 h-7 text-slate-500 mx-auto" />
            <p className="text-sm text-slate-300">No custom assets uploaded yet</p>
            <p className="text-xs text-slate-500">Upload an image above or use one of the curated AuraForge studio visuals below.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {assets.map((asset) => (
              <div key={asset.id} className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
                <div className="aspect-[4/3] bg-slate-900">
                  <img
                    src={asset.url}
                    alt={asset.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">{asset.title}</p>
                    <p className="text-[11px] text-slate-500">{asset.sourceType}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(asset.id, asset.url)}
                      className="p-1.5 rounded text-slate-400 hover:text-white"
                      title="Copy asset URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(asset.id)}
                      className="p-1.5 rounded text-slate-400 hover:text-red-400"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {copiedId === asset.id && (
                  <div className="px-3.5 pb-2 text-[11px] text-emerald-400">URL copied</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Curated Studio Assets */}
      <div className="space-y-4">
        <h2 className="font-display text-base font-semibold text-white">AuraForge Studio Stock</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {STUDIO_ASSETS.map((s) => (
            <div key={s.url} className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden">
              <div className="aspect-[4/3] bg-slate-900">
                <img
                  src={s.url}
                  alt={s.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-200 truncate">{s.title}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(s.url, s.url)}
                  className="p-1.5 rounded text-slate-400 hover:text-white shrink-0"
                  title="Copy path"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              {copiedId === s.url && (
                <div className="px-3 pb-2 text-[11px] text-emerald-400">Copied</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
