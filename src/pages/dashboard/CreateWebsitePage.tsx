import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  createNotification,
  createWebsiteFromSpec,
  listAiGenerations,
  listUserWebsites,
  logAiGeneration,
} from '../../lib/firestoreService.ts';
import type { AiGenerationLog } from '../../types/builder.ts';

const PRESETS = [
  {
    label: 'B2B SaaS Platform',
    industry: 'SaaS',
    prompt:
      'Build a modern B2B cloud security and compliance SaaS website with automated audit pipelines, real-time metrics, transparent 3-tier pricing, FAQ, and demo request form.',
  },
  {
    label: 'Design & Architecture Studio',
    industry: 'Agency',
    prompt:
      'Create an editorial architecture and digital brand studio portfolio showcasing spatial design disciplines, client testimonials, and a commission inquiry form.',
  },
  {
    label: 'AI Hardware Launch',
    industry: 'AI & Hardware',
    prompt:
      'Generate a product launch website for an edge neural compute hardware module with thermal specs, performance benchmarks, and developer kit order form.',
  },
  {
    label: 'Fine Dining Restaurant',
    industry: 'Hospitality',
    prompt:
      'Design a dark luxury seasonal tasting room restaurant website featuring evening menu experiences, chef story, and table reservation request form.',
  },
];

export function CreateWebsitePage() {
  const [searchParams] = useSearchParams();
  const { user, profile, subscription, authFetch, refreshAccount } = useAuth();
  const navigate = useNavigate();

  const [prompt, setPrompt] = useState(searchParams.get('prompt') || '');
  const [brandName, setBrandName] = useState('');
  const [industry, setIndustry] = useState('SaaS');
  const [styleTone, setStyleTone] = useState('Obsidian Indigo');
  const [pageCount, setPageCount] = useState(2);
  const [generating, setGenerating] = useState(false);
  const [stageText, setStageText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AiGenerationLog[]>([]);

  useEffect(() => {
    if (!user) return;
    void listAiGenerations(user.uid).then(setHistory);
  }, [user]);

  const creditsUsed = profile?.aiCreditsUsed ?? 0;
  const creditsLimit = profile?.aiCreditsLimit ?? 15;
  const quotaReached = creditsUsed >= creditsLimit;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (prompt.trim().length < 8) {
      setError('Please describe your website in at least 8 characters.');
      return;
    }
    if (quotaReached) {
      setError('Monthly AI generation limit reached. Upgrade your plan in Billing to continue.');
      return;
    }

    setError(null);
    setGenerating(true);
    setStageText('Analyzing prompt and structuring pages...');
    const started = Date.now();

    try {
      const existingSites = await listUserWebsites(user.uid);
      const siteLimit = subscription?.siteLimit ?? 3;
      if (existingSites.length >= siteLimit) {
        throw new Error(`Your current plan supports up to ${siteLimit} websites. Upgrade in Billing or remove an older site.`);
      }

      const resp = await authFetch('/api/ai/generate-website', {
        method: 'POST',
        body: JSON.stringify({
          prompt: prompt.trim(),
          brandName: brandName.trim() || undefined,
          industry,
          styleTone,
          pageCount,
        }),
      });

      const payload = await resp.json();
      if (!resp.ok) {
        throw new Error(payload?.error || 'AI generation failed.');
      }

      setStageText('Saving pages, components, and theme tokens...');
      const spec = payload.website;
      const websiteId = await createWebsiteFromSpec({
        uid: user.uid,
        email: user.email || '',
        spec,
      });

      const durationMs = Date.now() - started;
      await logAiGeneration({
        ownerId: user.uid,
        ownerEmail: user.email || '',
        websiteId,
        prompt: prompt.trim(),
        model: 'gemini-4-hydrogen',
        actionType: 'generate_site',
        summary: `Generated ${spec.pages?.length || pageCount} pages for ${spec.name}`,
        status: 'success',
        durationMs,
      });

      await createNotification({
        uid: user.uid,
        title: `Generated ${spec.name}`,
        message: `Created ${spec.pages?.length || pageCount} responsive pages ready to edit in Studio.`,
        category: 'ai',
      });

      await refreshAccount();
      navigate(`/studio/${websiteId}`);
    } catch (err: any) {
      const msg = err?.message || 'Unable to generate website.';
      setError(msg);
      if (user) {
        void logAiGeneration({
          ownerId: user.uid,
          ownerEmail: user.email || '',
          prompt: prompt.trim(),
          model: 'gemini-4-hydrogen',
          actionType: 'generate_site',
          summary: msg,
          status: 'error',
          durationMs: Date.now() - started,
        });
      }
    } finally {
      setGenerating(false);
      setStageText('');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">AI Website Generator</h1>
        <p className="text-sm text-slate-400 mt-1">
          Describe your business, audience, and pages. Gemini builds a multi-page editable website and opens it in Studio.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleGenerate(e)}
          className="lg:col-span-8 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Quick Prompt Starters
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPrompt(p.prompt);
                    setIndustry(p.industry);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#070912] border border-slate-800 hover:border-indigo-500/60 text-xs text-slate-300 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ai-prompt" className="block text-xs font-medium text-slate-300 mb-2">
              Website Description
            </label>
            <textarea
              id="ai-prompt"
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Example: Build a responsive website for Meridian Robotics, an autonomous warehouse robotics company. Include a metrics strip, 3 core capabilities, pricing tiers, FAQ accordion, and demo booking form."
              className="w-full px-4 py-3 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Brand Name (Optional)
              </label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Meridian"
                className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Industry</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="SaaS">SaaS & Cloud</option>
                <option value="Agency">Agency & Portfolio</option>
                <option value="AI & Hardware">AI & Hardware</option>
                <option value="Hospitality">Hospitality & Dining</option>
                <option value="Consulting">Consulting & B2B</option>
                <option value="Education">Education</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Visual Tone</label>
              <select
                value={styleTone}
                onChange={(e) => setStyleTone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Obsidian Indigo">Obsidian Indigo</option>
                <option value="Midnight Cobalt">Midnight Cobalt</option>
                <option value="Warm Slate Editorial">Warm Slate Editorial</option>
                <option value="Crisp Minimalist Light">Crisp Minimalist Light</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Pages</label>
              <select
                value={pageCount}
                onChange={(e) => setPageCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value={1}>1 Page (Landing)</option>
                <option value={2}>2 Pages (Home + About)</option>
                <option value={3}>3 Pages (Multi-Page)</option>
                <option value={4}>4 Pages (Full Site)</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-red-950/50 border border-red-800 text-xs text-red-200 space-y-2">
              <p>{error}</p>
              <div>
                <Link to="/dashboard/templates" className="text-indigo-300 hover:text-indigo-200 underline">
                  Or start from a Starter Template in Visual Studio
                </Link>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              Credits used: {creditsUsed} / {creditsLimit}
            </span>
            <button
              type="submit"
              disabled={generating || quotaReached}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold text-white transition-colors"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {stageText || 'Generating...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Website
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="lg:col-span-4 bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white">Generation History</h2>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Your prompt executions and timing logs will be saved here.
            </p>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-[#070912] border border-slate-800/80 space-y-1.5"
                >
                  <p className="text-xs text-slate-200 line-clamp-2">{item.prompt}</p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {item.actionType} · {item.status}
                    {item.durationMs ? ` · ${(item.durationMs / 1000).toFixed(1)}s` : ''}
                  </p>
                  {item.summary && (
                    <p className="text-[11px] text-slate-500 line-clamp-2">{item.summary}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
