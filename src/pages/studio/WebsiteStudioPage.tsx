import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Code2,
  Eye,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Lock,
  Monitor,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  LayoutGrid,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import {
  addWebsiteComponent,
  addWebsitePage,
  deleteWebsiteComponent,
  deleteWebsitePage,
  getWebsiteBundle,
  listMediaAssets,
  logAiGeneration,
  publishWebsite,
  updateWebsiteComponent,
  updateWebsiteMeta,
  updateWebsitePage,
} from '../../lib/firestoreService.ts';
import { compilePageHtml } from '../../lib/siteCompiler.ts';
import { StudioMonacoView } from '../../components/studio/StudioMonacoView.tsx';
import { StudioInspector } from '../../components/studio/StudioInspector.tsx';
import type {
  MediaAsset,
  SectionType,
  Website,
  WebsiteComponent,
  WebsitePage,
  WebsiteTheme,
  WebsiteVersion,
} from '../../types/builder.ts';

const COMPONENT_PALETTE: Array<{
  type: SectionType;
  label: string;
  description: string;
  defaultProps: Record<string, any>;
}> = [
  {
    type: 'hero',
    label: 'Hero Banner',
    description: 'Headline, value prop, CTA buttons & visual',
    defaultProps: {
      kicker: 'New Release',
      headline: 'Build high-converting web experiences faster',
      subheadline: 'Describe your product and launch responsive pages with complete code ownership.',
      primaryCta: 'Get Started',
      secondaryCta: 'Learn More',
      imageUrl: '/src/assets/images/hero_auraforge_studio_1797571514461.jpg',
    },
  },
  {
    type: 'metrics',
    label: 'Metrics Strip',
    description: '4-column tabular performance KPIs',
    defaultProps: {
      items: [
        { value: '99.9%', label: 'Uptime SLA' },
        { value: '12ms', label: 'Edge Latency' },
        { value: '45k+', label: 'Active Users' },
        { value: '24/7', label: 'Global Support' },
      ],
    },
  },
  {
    type: 'features',
    label: 'Features Grid',
    description: '3-column numbered capability grid',
    defaultProps: {
      kicker: 'Capabilities',
      title: 'Core Platform Features',
      subtitle: 'Designed for speed, clarity, and reliability.',
      items: [
        { title: 'Instant Architecture', description: 'Generate responsive sections cleanly.' },
        { title: 'Visual Precision', description: 'Customize typography, spacing, and palettes.' },
        { title: 'Clean Export', description: 'Download portable HTML, CSS, and React code.' },
      ],
    },
  },
  {
    type: 'showcase',
    label: 'Media Showcase',
    description: 'Split visual + narrative spotlight',
    defaultProps: {
      kicker: 'Spotlight',
      title: 'Engineered for modern teams',
      description: 'Inspect every component visually and deploy with confidence.',
      ctaText: 'Explore Studio',
      imageUrl: '/src/assets/images/template_saas_analytics_1797571514110.jpg',
    },
  },
  {
    type: 'pricing',
    label: 'Pricing Table',
    description: '3-tier subscription comparison cards',
    defaultProps: {
      kicker: 'Pricing',
      title: 'Simple, scalable plans',
      subtitle: 'Start free and upgrade as your traffic grows.',
      tiers: [
        { name: 'Starter', price: '$0', description: 'Solo projects', cta: 'Start Free', features: ['3 Sites', 'Community support'] },
        { name: 'Pro', price: '$29/mo', description: 'Growing teams', cta: 'Upgrade', features: ['25 Sites', 'Analytics & SEO'] },
        { name: 'Scale', price: '$99/mo', description: 'Organizations', cta: 'Contact Sales', features: ['Unlimited Sites', 'Dedicated SLA'] },
      ],
    },
  },
  {
    type: 'testimonials',
    label: 'Testimonials',
    description: 'Attributable customer quotes',
    defaultProps: {
      title: 'Trusted by product builders',
      items: [
        { quote: 'We launched our marketing site in one afternoon instead of three weeks.', author: 'Sora Takahashi', role: 'Founder, Kinetix' },
        { quote: 'Having both visual editing and full Monaco code access changed our workflow.', author: 'David Mercer', role: 'VP Design, Linearis' },
      ],
    },
  },
  {
    type: 'faq',
    label: 'FAQ Accordion',
    description: 'Interactive expandable questions',
    defaultProps: {
      title: 'Frequently Asked Questions',
      items: [
        { q: 'Can I export my website source code?', a: 'Yes, download complete HTML, CSS, and React TSX files as a ZIP anytime.' },
        { q: 'Are published websites mobile responsive?', a: 'Every section adapts seamlessly across desktop, tablet, and mobile viewports.' },
      ],
    },
  },
  {
    type: 'cta',
    label: 'CTA Banner',
    description: 'Focused conversion callout',
    defaultProps: {
      title: 'Ready to launch your next website?',
      subtitle: 'Start building visually and publish live in seconds.',
      ctaText: 'Launch Now',
    },
  },
  {
    type: 'contact',
    label: 'Contact Form',
    description: 'Validated inquiry form with confirmation',
    defaultProps: {
      title: 'Get in touch',
      subtitle: 'Tell us about your project and our team will respond shortly.',
      submitLabel: 'Send Message',
    },
  },
];

export function WebsiteStudioPage() {
  const { websiteId } = useParams<{ websiteId: string }>();
  const { user, authFetch } = useAuth();

  const [website, setWebsite] = useState<Website | null>(null);
  const [pages, setPages] = useState<WebsitePage[]>([]);
  const [components, setComponents] = useState<WebsiteComponent[]>([]);
  const [versions, setVersions] = useState<WebsiteVersion[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  const [activePageId, setActivePageId] = useState<string>('');
  const [selectedCompId, setSelectedCompId] = useState<string>('');
  const [leftTab, setLeftTab] = useState<'layers' | 'components' | 'assets' | 'ai'>('layers');
  const [centerMode, setCenterMode] = useState<'visual' | 'code' | 'preview'>('visual');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // AI Assistant state
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);

  // Publish modal state
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishLabel, setPublishLabel] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);

  // New page input
  const [newPageTitle, setNewPageTitle] = useState('');

  useEffect(() => {
    if (!websiteId || !user) return;
    setLoading(true);
    Promise.all([getWebsiteBundle(websiteId), listMediaAssets(user.uid)])
      .then(([bundle, assets]) => {
        if (!bundle) {
          setError('Website not found or access denied.');
          return;
        }
        setWebsite(bundle.website);
        setPages(bundle.pages);
        setComponents(bundle.components);
        setVersions(bundle.versions);
        setMediaAssets(assets);
        if (bundle.pages[0]) {
          setActivePageId(bundle.pages[0].id);
          const firstComp = bundle.components.find((c) => c.pageId === bundle.pages[0].id);
          if (firstComp) setSelectedCompId(firstComp.id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load website.'))
      .finally(() => setLoading(false));
  }, [websiteId, user]);

  const activePage = pages.find((p) => p.id === activePageId) || pages[0] || null;
  const pageComponents = useMemo(
    () =>
      components
        .filter((c) => c.pageId === activePage?.id)
        .sort((a, b) => a.orderIndex - b.orderIndex),
    [components, activePage?.id]
  );
  const selectedComponent = pageComponents.find((c) => c.id === selectedCompId) || null;

  const previewHtml = useMemo(() => {
    if (!website || !activePage) return '';
    return compilePageHtml(website, activePage, components, pages);
  }, [website, activePage, components, pages]);

  const handleUpdateComponent = async (id: string, patch: Partial<WebsiteComponent>) => {
    if (!website) return;
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    await updateWebsiteComponent(website.id, id, patch);
  };

  const handleMoveComponent = async (compId: string, dir: -1 | 1) => {
    if (!website) return;
    const idx = pageComponents.findIndex((c) => c.id === compId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= pageComponents.length) return;
    const reordered = [...pageComponents];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);

    const updatedMap = new Map<string, number>();
    reordered.forEach((c, i) => updatedMap.set(c.id, i));
    setComponents((prev) =>
      prev.map((c) => (updatedMap.has(c.id) ? { ...c, orderIndex: updatedMap.get(c.id)! } : c))
    );
    await Promise.all(
      reordered.map((c, i) => updateWebsiteComponent(website.id, c.id, { orderIndex: i }))
    );
  };

  const handleDropOnComponent = async (targetId: string) => {
    if (!website || !draggedId || draggedId === targetId) return;
    const fromIdx = pageComponents.findIndex((c) => c.id === draggedId);
    const toIdx = pageComponents.findIndex((c) => c.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const reordered = [...pageComponents];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    const updatedMap = new Map<string, number>();
    reordered.forEach((c, i) => updatedMap.set(c.id, i));
    setComponents((prev) =>
      prev.map((c) => (updatedMap.has(c.id) ? { ...c, orderIndex: updatedMap.get(c.id)! } : c))
    );
    setDraggedId(null);
    await Promise.all(
      reordered.map((c, i) => updateWebsiteComponent(website.id, c.id, { orderIndex: i }))
    );
  };

  const handleAddBlock = async (tpl: (typeof COMPONENT_PALETTE)[number]) => {
    if (!website || !activePage || !user) return;
    const created = await addWebsiteComponent({
      websiteId: website.id,
      pageId: activePage.id,
      ownerId: user.uid,
      type: tpl.type,
      label: tpl.label,
      orderIndex: pageComponents.length,
      props: tpl.defaultProps,
    });
    setComponents((prev) => [...prev, created]);
    setSelectedCompId(created.id);
    setCenterMode('visual');
  };

  const handleDeleteBlock = async (compId: string) => {
    if (!website) return;
    await deleteWebsiteComponent(website.id, compId);
    setComponents((prev) => prev.filter((c) => c.id !== compId));
    if (selectedCompId === compId) setSelectedCompId('');
  };

  const handleAddPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!website || !user || !newPageTitle.trim()) return;
    const slugPath = '/' + newPageTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created = await addWebsitePage({
      websiteId: website.id,
      ownerId: user.uid,
      title: newPageTitle.trim(),
      path: slugPath,
      orderIndex: pages.length,
    });
    const heroBlock = await addWebsiteComponent({
      websiteId: website.id,
      pageId: created.id,
      ownerId: user.uid,
      type: 'hero',
      label: `${created.title} Hero`,
      orderIndex: 0,
      props: {
        kicker: website.name,
        headline: created.title,
        subheadline: `Learn more about ${website.name}.`,
        primaryCta: 'Contact Us',
      },
    });
    setPages((prev) => [...prev, created]);
    setComponents((prev) => [...prev, heroBlock]);
    setActivePageId(created.id);
    setSelectedCompId(heroBlock.id);
    setNewPageTitle('');
  };

  const handleDeletePage = async (pageId: string) => {
    if (!website || pages.length <= 1) return;
    await deleteWebsitePage(website.id, pageId);
    const remaining = pages.filter((p) => p.id !== pageId);
    setPages(remaining);
    if (activePageId === pageId && remaining[0]) {
      setActivePageId(remaining[0].id);
    }
  };

  const handleAiAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!website || !activePage || !user || !aiInput.trim()) return;
    const instruction = aiInput.trim();
    setAiInput('');
    setAiMessages((prev) => [...prev, { role: 'user', text: instruction }]);
    setAiBusy(true);
    const started = Date.now();

    try {
      const resp = await authFetch('/api/ai/assistant-edit', {
        method: 'POST',
        body: JSON.stringify({
          instruction,
          websiteName: website.name,
          pageTitle: activePage.title,
          selectedSectionId: selectedCompId || undefined,
          sections: pageComponents.map((c) => ({
            id: c.id,
            type: c.type,
            label: c.label,
            locked: c.locked,
            props: c.props,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'AI Assistant failed.');

      const nextSections: Array<{ id: string; type: SectionType; label: string; props: Record<string, any> }> =
        data.sections || [];

      const updatedComponents: WebsiteComponent[] = [];
      const existingById = new Map<string, WebsiteComponent>(pageComponents.map((c) => [c.id, c]));

      for (let i = 0; i < nextSections.length; i++) {
        const s = nextSections[i];
        const existing = existingById.get(s.id);
        if (existing) {
          if (existing.locked) {
            updatedComponents.push({ ...existing, orderIndex: i });
          } else {
            await updateWebsiteComponent(website.id, existing.id, {
              label: s.label,
              props: s.props,
              orderIndex: i,
            });
            updatedComponents.push({ ...existing, label: s.label, props: s.props, orderIndex: i });
          }
        } else {
          const added = await addWebsiteComponent({
            websiteId: website.id,
            pageId: activePage.id,
            ownerId: user.uid,
            type: s.type,
            label: s.label,
            orderIndex: i,
            props: s.props,
          });
          updatedComponents.push(added);
        }
      }

      setComponents((prev) => [
        ...prev.filter((c) => c.pageId !== activePage.id),
        ...updatedComponents,
      ]);

      await logAiGeneration({
        ownerId: user.uid,
        ownerEmail: user.email || '',
        websiteId: website.id,
        prompt: instruction,
        model: 'gemini-4-hydrogen',
        actionType: 'edit_section',
        summary: data.summary || 'Updated page sections.',
        status: 'success',
        durationMs: Date.now() - started,
      });

      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.summary || 'Applied your updates while preserving locked sections.' },
      ]);
    } catch (err: any) {
      setAiMessages((prev) => [
        ...prev,
        { role: 'assistant', text: err?.message || 'Could not apply changes.' },
      ]);
    } finally {
      setAiBusy(false);
    }
  };

  const handleAiRewriteCopy = async (comp: WebsiteComponent) => {
    if (!website || !user) return;
    const resp = await authFetch('/api/ai/generate-copy', {
      method: 'POST',
      body: JSON.stringify({
        sectionType: comp.type,
        topic: `${website.name} (${website.description || website.industry || 'SaaS'}) — ${comp.label}`,
        tone: 'Clear, modern commercial SaaS',
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || 'Copy rewrite failed.');
    await handleUpdateComponent(comp.id, {
      props: {
        ...comp.props,
        ...(data.kicker ? { kicker: data.kicker } : {}),
        ...(data.headline ? { headline: data.headline, title: data.headline } : {}),
        ...(data.subheadline ? { subheadline: data.subheadline, subtitle: data.subheadline } : {}),
        ...(data.primaryCta ? { primaryCta: data.primaryCta } : {}),
        ...(data.secondaryCta ? { secondaryCta: data.secondaryCta } : {}),
      },
    });
  };

  const handleAiOptimizeSeo = async () => {
    if (!website || !activePage) return { suggestions: [] };
    const headings = pageComponents
      .map((c) => c.props?.headline || c.props?.title)
      .filter(Boolean)
      .map(String);
    const resp = await authFetch('/api/ai/optimize-seo', {
      method: 'POST',
      body: JSON.stringify({
        websiteName: website.name,
        pageTitle: activePage.title,
        description: website.description || '',
        headings,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data?.error || 'SEO optimization failed.');
    await updateWebsitePage(website.id, activePage.id, {
      seoTitle: data.seoTitle,
      seoDescription: data.seoDescription,
    });
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id ? { ...p, seoTitle: data.seoTitle, seoDescription: data.seoDescription } : p
      )
    );
    return { suggestions: data.suggestions || [] };
  };

  const handlePublish = async () => {
    if (!website || !activePage) return;
    setPublishing(true);
    try {
      const homePage = pages[0] || activePage;
      const compiled = compilePageHtml(website, homePage, components, pages);
      const sanResp = await authFetch('/api/sanitize-html', {
        method: 'POST',
        body: JSON.stringify({ html: compiled }),
      });
      const sanData = await sanResp.json();
      const sanitizedHtml = sanResp.ok ? sanData.sanitizedHtml : compiled;

      const nextVer = (versions[0]?.versionNumber || 0) + 1;
      const res = await publishWebsite({
        website,
        homePage,
        allPages: pages,
        components,
        sanitizedHtmlOverride: sanitizedHtml,
        versionNumber: nextVer,
        label: publishLabel.trim() || `Release v${nextVer}`,
      });
      setWebsite({ ...website, status: 'published', publishedVersionId: res.versionId });
      setPublishedUrl(`/sites/${res.slug}`);
      const refreshed = await getWebsiteBundle(website.id);
      if (refreshed) setVersions(refreshed.versions);
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070912] text-slate-300 flex items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
        <span className="text-sm">Loading AuraForge Studio...</span>
      </div>
    );
  }

  if (error || !website || !activePage) {
    return (
      <div className="min-h-screen bg-[#070912] text-slate-200 flex items-center justify-center p-6">
        <div className="bg-[#0e1324] border border-slate-800 rounded-xl p-6 max-w-md w-full space-y-4">
          <h1 className="font-display text-lg font-bold text-white">Studio Unavailable</h1>
          <p className="text-sm text-slate-400">{error || 'Website could not be loaded.'}</p>
          <Link
            to="/dashboard/websites"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-xs font-semibold text-white"
          >
            Back to Websites
          </Link>
        </div>
      </div>
    );
  }

  const previewWidthClass =
    viewport === 'mobile' ? 'w-[390px]' : viewport === 'tablet' ? 'w-[768px]' : 'w-full';

  return (
    <div className="h-screen bg-[#070912] text-slate-100 flex flex-col overflow-hidden">
      {/* Studio Top Bar */}
      <header className="h-14 px-4 border-b border-slate-800 bg-[#0a0e1a] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/dashboard/websites"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            title="Back to My Websites"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm font-semibold text-white truncate">{website.name}</h1>
            <p className="text-[11px] text-slate-400 truncate">
              {activePage.title} ({activePage.path}) · {website.status}
            </p>
          </div>
        </div>

        {/* Center Mode Switch */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070912] border border-slate-800">
          <button
            type="button"
            onClick={() => setCenterMode('visual')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
              centerMode === 'visual' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Visual Editor
          </button>
          <button
            type="button"
            onClick={() => setCenterMode('code')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
              centerMode === 'code' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Code Editor
          </button>
          <button
            type="button"
            onClick={() => setCenterMode('preview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-colors ${
              centerMode === 'preview' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {centerMode === 'preview' && (
            <div className="hidden md:flex items-center gap-1 bg-[#070912] p-1 rounded-lg border border-slate-800 mr-2">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`p-1 rounded ${viewport === 'desktop' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                aria-label="Desktop preview"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport('tablet')}
                className={`p-1 rounded ${viewport === 'tablet' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                aria-label="Tablet preview"
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`p-1 rounded ${viewport === 'mobile' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                aria-label="Mobile preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {website.status === 'published' && (
            <a
              href={`/sites/${website.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Live Site
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              setPublishedUrl(website.status === 'published' ? `/sites/${website.slug}` : null);
              setPublishOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            Publish
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {/* Left Rail: Layers / Components / Assets / AI Assistant */}
        <aside className="w-full lg:w-[290px] bg-[#0a0e1a] border-r border-slate-800/80 flex flex-col shrink-0">
          <div className="p-2 border-b border-slate-800/80 grid grid-cols-4 gap-1">
            {([
              { id: 'layers', label: 'Layers', icon: Layers },
              { id: 'components', label: 'Blocks', icon: Plus },
              { id: 'assets', label: 'Assets', icon: ImageIcon },
              { id: 'ai', label: 'AI Chat', icon: Sparkles },
            ] as const).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id)}
                  className={`flex flex-col items-center gap-1 py-1.5 rounded text-[11px] font-medium transition-colors ${
                    leftTab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {leftTab === 'layers' && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Pages ({pages.length})</span>
                  </div>
                  <div className="space-y-1">
                    {pages.map((p) => (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                          p.id === activePage.id
                            ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30'
                            : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                        }`}
                        onClick={() => setActivePageId(p.id)}
                      >
                        <span className="truncate">
                          {p.title} <span className="text-slate-500 font-mono">{p.path}</span>
                        </span>
                        {pages.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDeletePage(p.id);
                            }}
                            className="p-1 text-slate-500 hover:text-red-400"
                            title="Delete page"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={(e) => void handleAddPage(e)} className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={newPageTitle}
                      onChange={(e) => setNewPageTitle(e.target.value)}
                      placeholder="New page title..."
                      className="flex-1 px-2.5 py-1.5 rounded bg-[#070912] border border-slate-800 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-white"
                    >
                      Add
                    </button>
                  </form>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-slate-300">Section Layers</p>
                  <div className="space-y-1.5">
                    {pageComponents.map((c) => (
                      <div
                        key={c.id}
                        draggable
                        onDragStart={() => setDraggedId(c.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => void handleDropOnComponent(c.id)}
                        onClick={() => setSelectedCompId(c.id)}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer border ${
                          selectedCompId === c.id
                            ? 'bg-indigo-600/20 border-indigo-500/40 text-white'
                            : 'bg-[#070912] border-slate-800/80 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-1.5">
                          {c.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                          <span className="truncate">{c.label}</span>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveComponent(c.id, -1);
                            }}
                            className="p-1 text-slate-500 hover:text-white"
                            aria-label="Move section up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveComponent(c.id, 1);
                            }}
                            className="p-1 text-slate-500 hover:text-white"
                            aria-label="Move section down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {leftTab === 'components' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Add Section Block</p>
                {COMPONENT_PALETTE.map((tpl) => (
                  <button
                    key={tpl.type}
                    type="button"
                    onClick={() => void handleAddBlock(tpl)}
                    className="w-full text-left p-3 rounded-lg bg-[#070912] border border-slate-800 hover:border-indigo-500/60 transition-colors space-y-1"
                  >
                    <div className="text-xs font-semibold text-white">{tpl.label}</div>
                    <div className="text-[11px] text-slate-400">{tpl.description}</div>
                  </button>
                ))}
              </div>
            )}

            {leftTab === 'assets' && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-300">
                  Click an image to apply to selected Hero or Showcase block
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ...mediaAssets.map((a) => ({ title: a.title, url: a.url })),
                    { title: 'Studio Workspace', url: '/src/assets/images/hero_auraforge_studio_1797571514461.jpg' },
                    { title: 'SaaS Telemetry', url: '/src/assets/images/template_saas_analytics_1797571514110.jpg' },
                    { title: 'Agency Pavilion', url: '/src/assets/images/template_agency_portfolio_1797571515404.jpg' },
                    { title: 'AI Hardware', url: '/src/assets/images/template_ai_product_1797571515714.jpg' },
                  ].map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => {
                        if (selectedComponent && (selectedComponent.type === 'hero' || selectedComponent.type === 'showcase')) {
                          void handleUpdateComponent(selectedComponent.id, {
                            props: { ...selectedComponent.props, imageUrl: item.url },
                          });
                        } else {
                          void navigator.clipboard.writeText(item.url);
                        }
                      }}
                      className="rounded-lg overflow-hidden border border-slate-800 hover:border-indigo-500 text-left bg-[#070912]"
                    >
                      <img src={item.url} alt={item.title} className="w-full h-20 object-cover" />
                      <div className="p-1.5 text-[11px] text-slate-300 truncate">{item.title}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {leftTab === 'ai' && (
              <div className="flex flex-col h-full justify-between gap-3">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-white">AI Design Assistant</p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Request layout additions, copy rewrites, or section edits. Locked sections stay untouched.
                  </p>
                  <div className="space-y-2 max-h-[340px] overflow-y-auto">
                    {aiMessages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-lg text-xs leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-100'
                            : 'bg-[#070912] border border-slate-800 text-slate-300'
                        }`}
                      >
                        {m.text}
                      </div>
                    ))}
                  </div>
                </div>

                <form onSubmit={(e) => void handleAiAssistant(e)} className="space-y-2 pt-2 border-t border-slate-800">
                  <textarea
                    rows={3}
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="e.g. Make the hero headline punchier and add a 3-tier pricing section..."
                    className="w-full p-2.5 rounded-lg bg-[#070912] border border-slate-800 text-xs text-white placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    disabled={aiBusy || !aiInput.trim()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white"
                  >
                    {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    {aiBusy ? 'Applying...' : 'Apply AI Edit'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </aside>

        {/* Center Viewport */}
        <section className="flex-1 bg-[#070912] p-4 overflow-y-auto flex justify-center">
          {centerMode === 'code' ? (
            <div className="w-full h-full">
              <StudioMonacoView
                website={website}
                page={activePage}
                allPages={pages}
                components={components}
                onSaveCustomCode={async (patch) => {
                  await updateWebsitePage(website.id, activePage.id, patch);
                  setPages((prev) => prev.map((p) => (p.id === activePage.id ? { ...p, ...patch } : p)));
                }}
              />
            </div>
          ) : centerMode === 'preview' ? (
            <iframe
              title={`${website.name} Sandboxed Preview`}
              srcDoc={previewHtml}
              sandbox="allow-scripts allow-forms"
              className={`${previewWidthClass} h-full min-h-[640px] rounded-xl border border-slate-800 bg-[#070912] transition-all`}
            />
          ) : (
            <div
              className="w-full max-w-5xl rounded-xl border border-slate-800 overflow-hidden h-fit"
              style={{
                backgroundColor: website.theme.backgroundColor || '#070912',
                color: website.theme.textColor || '#f8fafc',
              }}
            >
              {pageComponents.length === 0 ? (
                <div className="py-24 text-center space-y-3">
                  <p className="text-sm font-semibold">This page has no blocks yet</p>
                  <button
                    type="button"
                    onClick={() => setLeftTab('components')}
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-xs font-semibold text-white"
                  >
                    Open Blocks Palette
                  </button>
                </div>
              ) : (
                pageComponents.map((comp) => {
                  const selected = comp.id === selectedCompId;
                  return (
                    <div
                      key={comp.id}
                      draggable
                      onDragStart={() => setDraggedId(comp.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => void handleDropOnComponent(comp.id)}
                      onClick={() => setSelectedCompId(comp.id)}
                      className={`relative group border-b border-slate-800/40 cursor-pointer transition-all ${
                        selected ? 'ring-2 ring-inset ring-indigo-500' : 'hover:ring-1 hover:ring-inset hover:ring-indigo-500/40'
                      }`}
                    >
                      {/* Floating Section Controls */}
                      <div
                        className={`absolute top-2 right-2 z-20 flex items-center gap-1 bg-[#0a0e1a]/95 border border-slate-700 rounded-lg px-2 py-1 text-[11px] ${
                          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        } transition-opacity`}
                      >
                        <span className="text-slate-300 font-medium mr-1">{comp.label}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleMoveComponent(comp.id, -1);
                          }}
                          className="p-1 text-slate-400 hover:text-white"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleMoveComponent(comp.id, 1);
                          }}
                          className="p-1 text-slate-400 hover:text-white"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteBlock(comp.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-400"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Native React Block Visual Preview */}
                      <BlockVisualRenderer comp={comp} theme={website.theme} />
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>

        {/* Right Inspector */}
        <StudioInspector
          website={website}
          page={activePage}
          selectedComponent={selectedComponent}
          onUpdateComponent={handleUpdateComponent}
          onUpdateTheme={async (theme: WebsiteTheme) => {
            setWebsite({ ...website, theme });
            await updateWebsiteMeta(website.id, { theme });
          }}
          onUpdatePageSeo={async (patch) => {
            if (patch.slug) {
              setWebsite({ ...website, slug: patch.slug });
              await updateWebsiteMeta(website.id, { slug: patch.slug });
            }
            const pagePatch = {
              ...(patch.seoTitle !== undefined ? { seoTitle: patch.seoTitle } : {}),
              ...(patch.seoDescription !== undefined ? { seoDescription: patch.seoDescription } : {}),
            };
            if (Object.keys(pagePatch).length > 0) {
              setPages((prev) => prev.map((p) => (p.id === activePage.id ? { ...p, ...pagePatch } : p)));
              await updateWebsitePage(website.id, activePage.id, pagePatch);
            }
          }}
          onAiRewriteCopy={handleAiRewriteCopy}
          onAiOptimizeSeo={handleAiOptimizeSeo}
        />
      </div>

      {/* Publish Modal */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-[#0e1324] border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Publish Website</h2>
              <button
                type="button"
                onClick={() => setPublishOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Public Route</label>
                <div className="px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-xs font-mono text-indigo-300">
                  {window.location.origin}/sites/{website.slug}
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Version Snapshot Label</label>
                <input
                  type="text"
                  value={publishLabel}
                  onChange={(e) => setPublishLabel(e.target.value)}
                  placeholder={`Release v${(versions[0]?.versionNumber || 0) + 1}`}
                  className="w-full px-3 py-2 rounded-lg bg-[#070912] border border-slate-800 text-sm text-white"
                />
              </div>
            </div>

            {publishedUrl && (
              <div className="p-3.5 rounded-lg bg-emerald-950/40 border border-emerald-700/50 flex items-center justify-between gap-3">
                <span className="text-xs text-emerald-200">Published and live!</span>
                <a
                  href={publishedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:underline"
                >
                  Open Live Site
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {versions.length > 0 && (
              <div className="space-y-2 border-t border-slate-800 pt-3">
                <p className="text-xs font-semibold text-slate-300">Published Version History</p>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {versions.slice(0, 5).map((v) => (
                    <div key={v.id} className="flex items-center justify-between text-xs text-slate-400">
                      <span>{v.label}</span>
                      <span className="font-mono">v{v.versionNumber}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPublishOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handlePublish()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white"
              >
                {publishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                {publishing ? 'Publishing...' : 'Publish Live Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BlockVisualRenderer({ comp, theme }: { comp: WebsiteComponent; theme: WebsiteTheme }) {
  const p = comp.props || {};
  const pad =
    comp.styles?.paddingY === 'compact'
      ? 'py-8'
      : comp.styles?.paddingY === 'spacious'
      ? 'py-20'
      : 'py-14';
  const center = comp.styles?.alignment === 'center';

  switch (comp.type) {
    case 'navbar':
      return (
        <div className="px-8 py-4 border-b border-slate-800/60 flex items-center justify-between gap-6">
          <span className="font-bold text-base">{p.brand || 'Brand'}</span>
          <div className="hidden md:flex items-center gap-6 text-xs opacity-75">
            {(p.links || [{ label: 'Features' }, { label: 'Pricing' }, { label: 'Contact' }]).map(
              (l: any, i: number) => (
                <span key={i}>{l.label}</span>
              )
            )}
          </div>
          <span
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white"
            style={{ backgroundColor: theme.primaryColor }}
          >
            {p.ctaText || 'Get Started'}
          </span>
        </div>
      );

    case 'hero':
      return (
        <div className={`px-8 ${pad} grid grid-cols-1 md:grid-cols-12 gap-8 items-center`}>
          <div className={center ? 'md:col-span-12 text-center max-w-2xl mx-auto' : 'md:col-span-7'}>
            {p.kicker && (
              <p className="text-xs font-semibold mb-3" style={{ color: theme.primaryColor }}>
                {p.kicker}
              </p>
            )}
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-4 leading-tight">
              {p.headline || 'Hero Headline'}
            </h2>
            <p className="text-sm opacity-75 leading-relaxed mb-6">{p.subheadline || ''}</p>
            <div className={`flex flex-wrap gap-3 ${center ? 'justify-center' : ''}`}>
              <span
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: theme.primaryColor }}
              >
                {p.primaryCta || 'Get Started'}
              </span>
              {p.secondaryCta && (
                <span className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-700">
                  {p.secondaryCta}
                </span>
              )}
            </div>
          </div>
          {!center && (
            <div
              className="md:col-span-5 rounded-xl overflow-hidden border border-slate-800 aspect-[16/10] flex items-center justify-center"
              style={{ backgroundColor: theme.surfaceColor }}
            >
              {p.imageUrl ? (
                <img src={p.imageUrl} alt={p.headline || 'Hero'} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs opacity-60">Visual Frame</span>
              )}
            </div>
          )}
        </div>
      );

    case 'metrics':
      return (
        <div className="px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-4">
          {(p.items || []).map((m: any, i: number) => (
            <div
              key={i}
              className="p-4 rounded-xl border border-slate-800/70"
              style={{ backgroundColor: theme.surfaceColor }}
            >
              <div className="font-mono text-2xl font-bold tabular-nums">{m.value}</div>
              <div className="text-xs opacity-70 mt-1">{m.label}</div>
            </div>
          ))}
        </div>
      );

    case 'features':
      return (
        <div className={`px-8 ${pad} space-y-6`}>
          <div className="max-w-xl">
            {p.kicker && (
              <p className="text-xs font-semibold mb-1.5" style={{ color: theme.primaryColor }}>
                {p.kicker}
              </p>
            )}
            <h3 className="font-display text-2xl font-bold">{p.title || 'Features'}</h3>
            {p.subtitle && <p className="text-sm opacity-75 mt-1.5">{p.subtitle}</p>}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(p.items || []).map((f: any, i: number) => (
              <div
                key={i}
                className="p-5 rounded-xl border border-slate-800/70 space-y-2"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <span className="font-mono text-xs" style={{ color: theme.primaryColor }}>
                  0{i + 1}.
                </span>
                <h4 className="font-semibold text-sm">{f.title}</h4>
                <p className="text-xs opacity-75 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'showcase':
      return (
        <div className={`px-8 ${pad} grid grid-cols-1 md:grid-cols-2 gap-8 items-center`}>
          <div
            className="rounded-xl overflow-hidden border border-slate-800 aspect-[4/3]"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            {p.imageUrl && <img src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />}
          </div>
          <div className="space-y-3">
            {p.kicker && (
              <p className="text-xs font-semibold" style={{ color: theme.primaryColor }}>
                {p.kicker}
              </p>
            )}
            <h3 className="font-display text-2xl font-bold">{p.title || 'Showcase'}</h3>
            <p className="text-sm opacity-75 leading-relaxed">{p.description}</p>
          </div>
        </div>
      );

    case 'pricing':
      return (
        <div className={`px-8 ${pad} space-y-6`}>
          <div>
            <h3 className="font-display text-2xl font-bold">{p.title || 'Pricing'}</h3>
            {p.subtitle && <p className="text-sm opacity-75 mt-1">{p.subtitle}</p>}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(p.tiers || []).map((t: any, i: number) => (
              <div
                key={i}
                className="p-5 rounded-xl border border-slate-800/70 space-y-3"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <div className="font-semibold text-sm">{t.name}</div>
                <div className="font-mono text-2xl font-bold tabular-nums">{t.price}</div>
                <p className="text-xs opacity-70">{t.description}</p>
                <div className="space-y-1 text-xs opacity-80 pt-2 border-t border-slate-800">
                  {(t.features || []).map((ft: string, j: number) => (
                    <div key={j}>· {ft}</div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'testimonials':
      return (
        <div className={`px-8 ${pad} space-y-5`}>
          <h3 className="font-display text-2xl font-bold">{p.title || 'Testimonials'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(p.items || []).map((t: any, i: number) => (
              <div
                key={i}
                className="p-5 rounded-xl border border-slate-800/70 space-y-3"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <p className="text-sm leading-relaxed">“{t.quote}”</p>
                <p className="text-xs opacity-70">
                  {t.author} · {t.role}
                </p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'faq':
      return (
        <div className={`px-8 ${pad} space-y-4`}>
          <h3 className="font-display text-2xl font-bold">{p.title || 'FAQ'}</h3>
          <div className="divide-y divide-slate-800/70">
            {(p.items || []).map((item: any, i: number) => (
              <div key={i} className="py-3">
                <p className="text-sm font-semibold">{item.q}</p>
                <p className="text-xs opacity-75 mt-1">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'cta':
      return (
        <div className={`px-8 ${pad}`}>
          <div
            className="p-8 rounded-xl border border-slate-800/70 text-center space-y-3"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <h3 className="font-display text-2xl font-bold">{p.title}</h3>
            <p className="text-sm opacity-75 max-w-lg mx-auto">{p.subtitle}</p>
            <span
              className="inline-block px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: theme.primaryColor }}
            >
              {p.ctaText || 'Get Started'}
            </span>
          </div>
        </div>
      );

    case 'contact':
      return (
        <div className={`px-8 ${pad} grid grid-cols-1 md:grid-cols-2 gap-6 items-start`}>
          <div>
            <h3 className="font-display text-2xl font-bold">{p.title || 'Contact'}</h3>
            <p className="text-sm opacity-75 mt-2">{p.subtitle}</p>
          </div>
          <div className="space-y-2.5">
            <div className="h-9 rounded-lg border border-slate-700/70 bg-black/20 px-3 flex items-center text-xs opacity-60">
              Full Name
            </div>
            <div className="h-9 rounded-lg border border-slate-700/70 bg-black/20 px-3 flex items-center text-xs opacity-60">
              Work Email
            </div>
            <span
              className="inline-block px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: theme.primaryColor }}
            >
              {p.submitLabel || 'Send Message'}
            </span>
          </div>
        </div>
      );

    case 'footer':
      return (
        <div className="px-8 py-8 flex items-center justify-between text-xs opacity-70">
          <span>{p.copyright || '© 2026 All rights reserved.'}</span>
          <span>Footer Links</span>
        </div>
      );
  }
}
