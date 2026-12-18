import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Code2, Eye, Globe, Layers } from 'lucide-react';
import { PublicHeader } from '../components/PublicHeader.tsx';
import { PublicFooter } from '../components/PublicFooter.tsx';
import { SandboxedPreviewModal } from '../components/SandboxedPreviewModal.tsx';
import { STARTER_TEMPLATES } from '../data/templates.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { cloneTemplateToWebsite } from '../lib/firestoreService.ts';
import type { TemplateItem } from '../types/builder.ts';

export function PublicHome() {
  const [promptInput, setPromptInput] = useState('');
  const [previewTpl, setPreviewTpl] = useState<TemplateItem | null>(null);
  const [cloning, setCloning] = useState(false);
  const { user, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handlePromptLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = promptInput.trim();
    if (user) {
      navigate(q ? `/dashboard/create?prompt=${encodeURIComponent(q)}` : '/dashboard/create');
    } else {
      navigate(q ? `/login?next=${encodeURIComponent(`/dashboard/create?prompt=${encodeURIComponent(q)}`)}` : '/login');
    }
  };

  const handleUseTemplate = async (tpl: TemplateItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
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

  const capabilities = [
    {
      num: '01.',
      title: 'Natural-Language Multi-Page Architecture',
      desc: 'Describe your product, audience, and tone once. AuraForge generates structured pages, working forms, interactive FAQs, and domain copy.',
      icon: Layers,
      span: 'lg:col-span-2',
    },
    {
      num: '02.',
      title: 'Native Block Editor + Live Code Sync',
      desc: 'Reorder sections visually, adjust theme tokens, or switch directly to Monaco Editor to inspect HTML, CSS, and React TSX.',
      icon: Code2,
      span: 'lg:col-span-1',
    },
    {
      num: '03.',
      title: 'Responsive Sandboxed Preview',
      desc: 'Verify layouts at Desktop 1440px, Tablet 768px, and Mobile 390px inside an isolated viewport before publishing.',
      icon: Eye,
      span: 'lg:col-span-1',
    },
    {
      num: '04.',
      title: 'Hosted Publishing, SEO & Real Visitor Analytics',
      desc: 'Publish sanitized snapshots to live URLs, audit page metadata, and track visitor sessions, devices, and referrers.',
      icon: Globe,
      span: 'lg:col-span-2',
    },
  ];

  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-800/80 cosmic-grid">
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/30 via-transparent to-[#070912] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-6 py-20 lg:py-28 relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <p className="text-xs font-medium text-indigo-400 tracking-wide mb-4">
                  AI Website Architecture · Visual Studio · Clean Source Export
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight text-white leading-[1.08] mb-6">
                  Turn plain prompts into production websites you fully own
                </h1>
                <p className="text-base md:text-lg text-slate-400 leading-relaxed max-w-xl mb-8">
                  AuraForge pairs Gemini multi-page generation with a native block visual editor, Monaco source code studio, live hosted publishing, and real visitor analytics.
                </p>

                <form onSubmit={handlePromptLaunch} className="space-y-3 max-w-xl">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={promptInput}
                      onChange={(e) => setPromptInput(e.target.value)}
                      placeholder="Describe a website, e.g. SaaS security platform with pricing..."
                      className="flex-1 px-4 py-3 rounded-lg bg-[#0e1324] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      Generate Site
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                    <button
                      type="button"
                      onClick={() => setPromptInput('B2B climate analytics platform with pricing and FAQ')}
                      className="hover:text-indigo-300 transition-colors"
                    >
                      Try: Climate Analytics SaaS
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setPromptInput('Minimalist industrial design studio portfolio in Tokyo')}
                      className="hover:text-indigo-300 transition-colors"
                    >
                      Try: Design Studio Portfolio
                    </button>
                  </div>
                </form>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="lg:col-span-6"
              >
                <div className="relative h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-800 bg-[#0e1324]">
                  <img
                    src="/src/assets/images/hero_auraforge_studio_1797571514461.jpg"
                    alt="AuraForge dark creative engineering workspace"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070912]/90 via-[#070912]/25 to-transparent flex items-end p-6">
                    <div className="max-w-md">
                      <p className="text-xs text-indigo-300 font-medium mb-1">End-to-End Workflow</p>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        Prompt → Multi-Page Structure → Visual Block Customization → Live Hosted URL & ZIP Export
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section className="py-20 px-6 border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-medium text-indigo-400 mb-2">Studio Architecture</p>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-4">
                Built like a real engineering studio, accessible to anyone
              </h2>
              <p className="text-slate-400 text-base">
                No locked-in black boxes. Customize every section visually, inspect clean source code, collaborate with teammates, and ship live sites in minutes.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {capabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.num}
                    className={`${cap.span} bg-[#0e1324] border border-slate-800/90 rounded-xl p-7 flex flex-col justify-between gap-6`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-indigo-400">{cap.num}</span>
                      <Icon className="w-5 h-5 text-slate-400" />
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-semibold text-white mb-2.5">
                        {cap.title}
                      </h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{cap.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Featured Templates Showcase */}
        <section className="py-20 px-6 border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div>
                <p className="text-xs font-medium text-indigo-400 mb-2">Starter Templates</p>
                <h2 className="font-display text-3xl font-bold text-white">
                  Launch from curated industry foundations
                </h2>
              </div>
              <Link
                to="/templates"
                className="inline-flex items-center gap-2 text-sm font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
              >
                Browse All Templates
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STARTER_TEMPLATES.slice(0, 3).map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-[#0e1324] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                    <img
                      src={tpl.thumbnailUrl}
                      alt={tpl.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-400 mb-1.5">
                        {tpl.category} · {tpl.pages.length} {tpl.pages.length === 1 ? 'page' : 'pages'}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-white mb-2">{tpl.name}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{tpl.description}</p>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setPreviewTpl(tpl)}
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors"
                      >
                        Live Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUseTemplate(tpl)}
                        className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
                      >
                        Use Template
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Proof & CTA */}
        <section className="py-20 px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 border-b border-slate-800 pb-8">
                <div>
                  <div className="font-mono text-3xl font-bold text-white tabular-nums">18</div>
                  <p className="text-xs text-slate-400 mt-1">Integrated core SaaS modules</p>
                </div>
                <div>
                  <div className="font-mono text-3xl font-bold text-white tabular-nums">&lt;15s</div>
                  <p className="text-xs text-slate-400 mt-1">Multi-page AI site synthesis</p>
                </div>
                <div>
                  <div className="font-mono text-3xl font-bold text-white tabular-nums">100%</div>
                  <p className="text-xs text-slate-400 mt-1">Exportable HTML, CSS & TSX</p>
                </div>
              </div>
              <blockquote className="space-y-3">
                <p className="text-lg text-slate-200 leading-relaxed">
                  “We moved our product launch microsites from a three-week agency handoff to an afternoon in AuraForge—generating our multi-page draft, locking the pricing table, and exporting clean React code.”
                </p>
                <footer className="text-xs text-slate-400">
                  <span className="text-slate-200 font-medium">Nadia Chen</span> · Head of Product Marketing, Veridian Cloud
                </footer>
              </blockquote>
            </div>

            <div className="lg:col-span-5 bg-[#0e1324] border border-slate-800 rounded-xl p-8 space-y-5">
              <h2 className="font-display text-2xl font-bold text-white">
                Start building in AuraForge Studio
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Sign in with Google to generate your first multi-page website, customize every section, and publish to a live hosted URL.
              </p>
              {user ? (
                <Link
                  to="/dashboard/create"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors"
                >
                  Open AI Generator
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle().then(() => navigate('/dashboard'))}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors"
                >
                  Continue with Google
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />

      <SandboxedPreviewModal
        template={previewTpl}
        onClose={() => setPreviewTpl(null)}
        onUseTemplate={handleUseTemplate}
        cloning={cloning}
      />
    </div>
  );
}
