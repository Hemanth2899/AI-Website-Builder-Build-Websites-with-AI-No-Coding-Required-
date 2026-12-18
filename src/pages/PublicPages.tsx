import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Search } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { SandboxedPreviewModal } from '../components/SandboxedPreviewModal.tsx';
import { STARTER_TEMPLATES } from '../data/templates.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { cloneTemplateToWebsite, listTemplates } from '../lib/firestoreService.ts';
import { FUTURE_MODULES, PLAN_CATALOG, type PlanTier, type TemplateItem } from '../types/builder.ts';

export function FeaturesPage() {
  const groups = [
    {
      num: '01.',
      name: 'AI Website Generation & Assistant',
      items: [
        'Natural-language prompt analyzer generating 1–4 responsive pages with domain copy',
        'Contextual AI Assistant inside the editor that edits targeted blocks while preserving locked sections',
        'One-click SEO metadata optimizer generating meta titles, descriptions, and keywords',
      ],
    },
    {
      num: '02.',
      name: 'Visual Block Studio & Monaco Code',
      items: [
        'Reorderable section layers, component palette, and live property & theme inspector',
        'Desktop (1440px), Tablet (768px), and Mobile (390px) sandboxed viewport switcher',
        'Monaco code editor inspecting HTML, CSS, and React TSX with instant ZIP source export',
      ],
    },
    {
      num: '03.',
      name: 'Publishing, Media & Visitor Analytics',
      items: [
        'Isolated live hosting at /sites/:slug with HTML/JS sanitization and version snapshots',
        'Workspace Media Library for uploading and inserting visual assets across sections',
        'Real-time visitor telemetry tracking pageviews, device breakdowns, and referrers',
      ],
    },
    {
      num: '04.',
      name: 'Collaboration, Billing & Admin Console',
      items: [
        'Team Workspace invitations with Owner, Editor, and Viewer role enforcement',
        'Subscription tiers, simulated Stripe checkout, invoices, and usage quotas',
        'Dedicated Admin Dashboard for users, templates, AI usage logs, support tickets, and platform settings',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-20">
        <div className="max-w-3xl mb-16">
          <p className="text-xs font-medium text-indigo-400 mb-3">Initial Release · 18 Core Modules</p>
          <h1 className="font-display text-4xl md:text-5xl font-bold text-white mb-5">
            Every capability from prompt to published production site
          </h1>
          <p className="text-slate-400 text-lg">
            AuraForge combines visual ease with source-level control, team workflows, and operational governance in one unified platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {groups.map((g) => (
            <div key={g.num} className="bg-[#0e1324] border border-slate-800 rounded-xl p-8 space-y-5">
              <div className="font-mono text-xs text-indigo-400">{g.num}</div>
              <h2 className="font-display text-xl font-semibold text-white">{g.name}</h2>
              <ul className="space-y-3 text-sm text-slate-300">
                {g.items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function TemplatesPublicPage() {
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
    const matchSearch =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleUse = async (tpl: TemplateItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setCloning(true);
    try {
      const id = await cloneTemplateToWebsite({ uid: user.uid, email: user.email || '', template: tpl });
      setPreviewTpl(null);
      navigate(`/studio/${id}`);
    } finally {
      setCloning(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-indigo-400 mb-2">Template Library</p>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-white">
              Production-ready starter architectures
            </h1>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0e1324] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[#0e1324] text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((tpl) => (
            <div key={tpl.id} className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                {tpl.thumbnailUrl ? (
                  <img
                    src={tpl.thumbnailUrl}
                    alt={tpl.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500 text-sm">
                    {tpl.name}
                  </div>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400 mb-1">
                    {tpl.category} · {tpl.pages.length} {tpl.pages.length === 1 ? 'page' : 'pages'}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-white mb-2">{tpl.name}</h3>
                  <p className="text-sm text-slate-400">{tpl.description}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewTpl(tpl)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUse(tpl)}
                    className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
                  >
                    Use Template
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
      <SandboxedPreviewModal
        template={previewTpl}
        onClose={() => setPreviewTpl(null)}
        onUseTemplate={handleUse}
        cloning={cloning}
      />
    </div>
  );
}

export function PricingPublicPage() {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const { user } = useAuth();
  const navigate = useNavigate();

  const tiers: PlanTier[] = ['free', 'pro', 'enterprise'];

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium text-indigo-400 mb-2">Subscription Plans</p>
            <h1 className="font-display text-4xl font-bold text-white">
              Transparent quotas that scale with your studio
            </h1>
          </div>
          <div className="inline-flex p-1 rounded-lg bg-[#0e1324] border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                cycle === 'monthly' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                cycle === 'annual' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Annual · Save 18%
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tiers.map((tierKey) => {
            const t = PLAN_CATALOG[tierKey];
            const price = cycle === 'annual' ? t.annualUsd : t.monthlyUsd;
            const highlight = tierKey === 'pro';
            return (
              <div
                key={tierKey}
                className={`rounded-xl p-8 flex flex-col justify-between gap-6 border ${
                  highlight
                    ? 'bg-[#10162d] border-indigo-500/70'
                    : 'bg-[#0e1324] border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">{t.name}</h2>
                    <p className="text-xs text-slate-400 mt-1">{t.audience}</p>
                  </div>
                  <div className="font-mono text-4xl font-bold text-white tabular-nums">
                    ${price}
                    <span className="text-sm font-normal text-slate-400">/mo</span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono tabular-nums">
                    {t.siteLimit} sites · {t.monthlyAiLimit} AI generations/mo
                  </p>
                  <ul className="space-y-3 pt-2 border-t border-slate-800 text-sm text-slate-300">
                    {t.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(user ? '/dashboard/billing' : '/login')}
                  className={`w-full py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    highlight
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      : 'border border-slate-700 hover:border-slate-500 text-white'
                  }`}
                >
                  {user ? 'Manage in Billing' : `Start with ${t.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function RoadmapPublicPage() {
  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-20">
        <div className="max-w-3xl mb-14">
          <p className="text-xs font-medium text-indigo-400 mb-2">Future Releases · Modules 19–28</p>
          <h1 className="font-display text-4xl font-bold text-white mb-4">
            Upcoming Capabilities Roadmap
          </h1>
          <p className="text-slate-400 text-base">
            AuraForge’s initial release ships Modules 1–18. The architecture isolates these ten upcoming capabilities behind modular extension hooks so they can be activated cleanly in future releases without rewriting core workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {FUTURE_MODULES.map((m) => (
            <div key={m.number} className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>Module {m.number}</span>
                <span>{m.targetRelease}</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-white">{m.title}</h2>
              <p className="text-sm text-slate-400 leading-relaxed">{m.summary}</p>
              <p className="text-xs font-mono text-indigo-400/90 pt-1">Hook: {m.extensionHook}</p>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, signInWithGoogle, authError, loading } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const nextPath = params.get('next') || '/dashboard';

  useEffect(() => {
    if (user) {
      navigate(nextPath, { replace: true });
    }
  }, [user, navigate, nextPath]);

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      navigate(nextPath, { replace: true });
    } catch {
      // handled in AuthContext
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col">
      <PublicHeader />
      <main className="flex-1 flex items-center justify-center p-6 cosmic-grid">
        <div className="max-w-md w-full bg-[#0e1324] border border-slate-800 rounded-xl p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-indigo-400 mb-2">AuraForge Account</p>
            <h1 className="font-display text-2xl font-bold text-white">
              {mode === 'signup' ? 'Create your AuraForge Studio account' : 'Sign in to AuraForge Studio'}
            </h1>
            <p className="text-sm text-slate-400 mt-2">
              Access your websites, AI prompt generator, Monaco code studio, and live publishing.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={busy || loading}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
          >
            {busy ? 'Connecting...' : 'Continue with Google'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="text-xs text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800">
            <span>{mode === 'signup' ? 'Already have an account?' : 'New to AuraForge?'}</span>
            <Link
              to={mode === 'signup' ? '/login' : '/signup'}
              className="text-indigo-400 hover:text-indigo-300 font-medium"
            >
              {mode === 'signup' ? 'Sign In' : 'Create Account'}
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
