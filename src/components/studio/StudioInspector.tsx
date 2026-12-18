import { useState } from 'react';
import { Check, Loader2, Lock, Sparkles, Unlock } from 'lucide-react';
import type { Website, WebsiteComponent, WebsitePage, WebsiteTheme } from '../../types/builder.ts';

interface Props {
  website: Website;
  page: WebsitePage;
  selectedComponent: WebsiteComponent | null;
  onUpdateComponent: (id: string, patch: Partial<WebsiteComponent>) => Promise<void>;
  onUpdateTheme: (theme: WebsiteTheme) => Promise<void>;
  onUpdatePageSeo: (patch: { seoTitle?: string; seoDescription?: string; ogImage?: string; slug?: string }) => Promise<void>;
  onAiRewriteCopy: (component: WebsiteComponent) => Promise<void>;
  onAiOptimizeSeo: () => Promise<{ suggestions: string[] }>;
}

export function StudioInspector({
  website,
  page,
  selectedComponent,
  onUpdateComponent,
  onUpdateTheme,
  onUpdatePageSeo,
  onAiRewriteCopy,
  onAiOptimizeSeo,
}: Props) {
  const [tab, setTab] = useState<'block' | 'theme' | 'seo'>('block');
  const [rewriting, setRewriting] = useState(false);
  const [optimizingSeo, setOptimizingSeo] = useState(false);
  const [seoTips, setSeoTips] = useState<string[]>([]);

  const updateProp = (key: string, value: any) => {
    if (!selectedComponent) return;
    void onUpdateComponent(selectedComponent.id, {
      props: { ...selectedComponent.props, [key]: value },
    });
  };

  const updateStyle = (key: string, value: any) => {
    if (!selectedComponent) return;
    void onUpdateComponent(selectedComponent.id, {
      styles: { ...selectedComponent.styles, [key]: value },
    });
  };

  const seoTitleLen = (page.seoTitle || '').length;
  const seoDescLen = (page.seoDescription || '').length;

  return (
    <aside className="w-full lg:w-[300px] bg-[#0a0e1a] border-l border-slate-800/80 flex flex-col shrink-0">
      <div className="p-2 border-b border-slate-800/80 grid grid-cols-3 gap-1">
        {(['block', 'theme', 'seo'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
              tab === t ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t === 'seo' ? 'SEO' : t}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {tab === 'block' && (
          <>
            {!selectedComponent ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Select any section on the canvas to edit its content, spacing, and AI lock state.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{selectedComponent.label}</p>
                    <p className="text-[11px] font-mono text-slate-400">{selectedComponent.type}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateComponent(selectedComponent.id, {
                        locked: !selectedComponent.locked,
                      })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium border ${
                      selectedComponent.locked
                        ? 'border-amber-500/40 bg-amber-950/30 text-amber-300'
                        : 'border-slate-700 text-slate-300 hover:text-white'
                    }`}
                    title="Locked sections are preserved when AI Assistant runs"
                  >
                    {selectedComponent.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    {selectedComponent.locked ? 'Locked' : 'Lock AI'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={rewriting || selectedComponent.locked}
                  onClick={async () => {
                    setRewriting(true);
                    try {
                      await onAiRewriteCopy(selectedComponent);
                    } finally {
                      setRewriting(false);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600/20 border border-indigo-500/40 hover:bg-indigo-600/30 disabled:opacity-50 text-xs font-medium text-indigo-200 transition-colors"
                >
                  {rewriting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {rewriting ? 'Rewriting...' : 'AI Polish Section Copy'}
                </button>

                {'brand' in selectedComponent.props && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Brand Name</label>
                    <input
                      type="text"
                      value={selectedComponent.props.brand || ''}
                      onChange={(e) => updateProp('brand', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {'kicker' in selectedComponent.props && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Kicker</label>
                    <input
                      type="text"
                      value={selectedComponent.props.kicker || ''}
                      onChange={(e) => updateProp('kicker', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {(selectedComponent.type === 'hero' || 'headline' in selectedComponent.props) && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Headline</label>
                    <textarea
                      rows={2}
                      value={selectedComponent.props.headline || ''}
                      onChange={(e) => updateProp('headline', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {(selectedComponent.type === 'hero' || 'subheadline' in selectedComponent.props) && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Subheadline</label>
                    <textarea
                      rows={3}
                      value={selectedComponent.props.subheadline || ''}
                      onChange={(e) => updateProp('subheadline', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {selectedComponent.type !== 'hero' && selectedComponent.type !== 'navbar' && selectedComponent.type !== 'footer' && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Section Title</label>
                    <input
                      type="text"
                      value={selectedComponent.props.title || ''}
                      onChange={(e) => updateProp('title', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {selectedComponent.type !== 'hero' && selectedComponent.type !== 'navbar' && selectedComponent.type !== 'footer' && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Subtitle / Description</label>
                    <textarea
                      rows={2}
                      value={selectedComponent.props.subtitle ?? selectedComponent.props.description ?? ''}
                      onChange={(e) =>
                        updateProp(
                          selectedComponent.type === 'showcase' ? 'description' : 'subtitle',
                          e.target.value
                        )
                      }
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {(selectedComponent.type === 'hero' || selectedComponent.type === 'showcase') && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Image URL</label>
                    <input
                      type="text"
                      value={selectedComponent.props.imageUrl || ''}
                      onChange={(e) => updateProp('imageUrl', e.target.value)}
                      placeholder="/src/assets/images/..."
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {(selectedComponent.type === 'hero' || selectedComponent.type === 'navbar' || selectedComponent.type === 'cta') && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Primary Button Label</label>
                    <input
                      type="text"
                      value={selectedComponent.props.primaryCta ?? selectedComponent.props.ctaText ?? ''}
                      onChange={(e) =>
                        updateProp(selectedComponent.type === 'hero' ? 'primaryCta' : 'ctaText', e.target.value)
                      }
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                {selectedComponent.type === 'footer' && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Copyright Line</label>
                    <input
                      type="text"
                      value={selectedComponent.props.copyright || ''}
                      onChange={(e) => updateProp('copyright', e.target.value)}
                      className="w-full px-3 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                  </div>
                )}

                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <p className="text-[11px] font-medium text-slate-300">Layout & Spacing</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Padding</label>
                      <select
                        value={selectedComponent.styles?.paddingY || 'normal'}
                        onChange={(e) => updateStyle('paddingY', e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                      >
                        <option value="compact">Compact</option>
                        <option value="normal">Normal</option>
                        <option value="spacious">Spacious</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Alignment</label>
                      <select
                        value={selectedComponent.styles?.alignment || 'left'}
                        onChange={(e) => updateStyle('alignment', e.target.value)}
                        className="w-full px-2 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                      >
                        <option value="left">Split Left</option>
                        <option value="center">Centered</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'theme' && (
          <div className="space-y-4">
            <p className="text-xs font-semibold text-white">Global Theme Tokens</p>
            {(
              [
                ['primaryColor', 'Primary Color'],
                ['accentColor', 'Accent Color'],
                ['backgroundColor', 'Canvas Background'],
                ['surfaceColor', 'Card Surface'],
                ['textColor', 'Body Text'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <span className="text-xs text-slate-300">{label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={website.theme[key] || '#6366f1'}
                    onChange={(e) => void onUpdateTheme({ ...website.theme, [key]: e.target.value })}
                    className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-slate-400 w-16">
                    {website.theme[key]}
                  </span>
                </div>
              </div>
            ))}

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">Corner Radius</label>
              <select
                value={website.theme.borderRadius || 'rounded'}
                onChange={(e) =>
                  void onUpdateTheme({
                    ...website.theme,
                    borderRadius: e.target.value as WebsiteTheme['borderRadius'],
                  })
                }
                className="w-full px-3 py-2 rounded bg-[#070912] border border-slate-800 text-xs text-white"
              >
                <option value="sharp">Sharp (4px)</option>
                <option value="rounded">Rounded (10px)</option>
                <option value="soft">Soft (16px)</option>
              </select>
            </div>
          </div>
        )}

        {tab === 'seo' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-white">Page SEO Audit</p>
              <button
                type="button"
                disabled={optimizingSeo}
                onClick={async () => {
                  setOptimizingSeo(true);
                  try {
                    const res = await onAiOptimizeSeo();
                    setSeoTips(res.suggestions || []);
                  } finally {
                    setOptimizingSeo(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600/25 border border-indigo-500/40 text-[11px] font-medium text-indigo-200 hover:bg-indigo-600/35"
              >
                {optimizingSeo ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                AI Optimize
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Meta Title</span>
                <span className="font-mono tabular-nums">{seoTitleLen}/60</span>
              </div>
              <input
                type="text"
                value={page.seoTitle || ''}
                onChange={(e) => void onUpdatePageSeo({ seoTitle: e.target.value })}
                className="w-full px-3 py-2 rounded bg-[#070912] border border-slate-800 text-xs text-white"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Meta Description</span>
                <span className="font-mono tabular-nums">{seoDescLen}/160</span>
              </div>
              <textarea
                rows={3}
                value={page.seoDescription || ''}
                onChange={(e) => void onUpdatePageSeo({ seoDescription: e.target.value })}
                className="w-full px-3 py-2 rounded bg-[#070912] border border-slate-800 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Public Site Slug</label>
              <input
                type="text"
                value={website.slug}
                onChange={(e) =>
                  void onUpdatePageSeo({
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                  })
                }
                className="w-full px-3 py-2 rounded bg-[#070912] border border-slate-800 text-xs font-mono text-white"
              />
              <p className="text-[11px] text-slate-500 mt-1">URL: /sites/{website.slug}</p>
            </div>

            <div className="p-3 rounded-lg bg-[#070912] border border-slate-800 space-y-2 text-[11px]">
              <p className="font-semibold text-slate-200">SEO Readiness</p>
              <div className="flex items-center gap-2 text-slate-400">
                <Check className={`w-3.5 h-3.5 ${seoTitleLen >= 15 ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>Descriptive meta title configured</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <Check className={`w-3.5 h-3.5 ${seoDescLen >= 50 ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span>Meta description length optimal</span>
              </div>
            </div>

            {seoTips.length > 0 && (
              <div className="p-3 rounded-lg bg-indigo-950/30 border border-indigo-500/30 space-y-1.5 text-[11px] text-slate-300">
                <p className="font-semibold text-indigo-300">AI SEO Recommendations</p>
                {seoTips.map((tip) => (
                  <p key={tip}>· {tip}</p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
