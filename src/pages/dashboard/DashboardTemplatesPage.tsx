import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { SandboxedPreviewModal } from '../../components/SandboxedPreviewModal.tsx';
import { STARTER_TEMPLATES } from '../../data/templates.ts';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { cloneTemplateToWebsite, listTemplates } from '../../lib/firestoreService.ts';
import type { TemplateItem } from '../../types/builder.ts';

export function DashboardTemplatesPage() {
  const [templates, setTemplates] = useState<TemplateItem[]>(STARTER_TEMPLATES);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [previewTpl, setPreviewTpl] = useState<TemplateItem | null>(null);
  const [cloning, setCloning] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    void listTemplates().then(setTemplates);
  }, []);

  const categories = ['All', ...Array.from(new Set(templates.map((t) => t.category)))];
  const filtered = templates.filter((t) => {
    const matchCat = category === 'All' || t.category === category;
    const matchQ =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchQ;
  });

  const handleUse = async (tpl: TemplateItem) => {
    if (!user) return;
    setCloning(true);
    try {
      const siteId = await cloneTemplateToWebsite({
        uid: user.uid,
        email: user.email || '',
        template: tpl,
      });
      setPreviewTpl(null);
      navigate(`/studio/${siteId}`);
    } finally {
      setCloning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Template Library</h1>
          <p className="text-sm text-slate-400 mt-1">
            Preview any template responsively and clone it into your workspace.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0e1324] border border-slate-800 text-sm text-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              category === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-[#0e1324] border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((tpl) => (
          <div key={tpl.id} className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[4/3] bg-slate-900">
              {tpl.thumbnailUrl && (
                <img src={tpl.thumbnailUrl} alt={tpl.name} className="w-full h-full object-cover" />
              )}
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-1">
                  {tpl.category} · {tpl.pages.length} {tpl.pages.length === 1 ? 'page' : 'pages'}
                </p>
                <h2 className="font-display text-base font-semibold text-white">{tpl.name}</h2>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{tpl.description}</p>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreviewTpl(tpl)}
                  className="flex-1 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200"
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => void handleUse(tpl)}
                  disabled={cloning}
                  className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  Use Template
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <SandboxedPreviewModal
        template={previewTpl}
        onClose={() => setPreviewTpl(null)}
        onUseTemplate={handleUse}
        cloning={cloning}
      />
    </div>
  );
}
