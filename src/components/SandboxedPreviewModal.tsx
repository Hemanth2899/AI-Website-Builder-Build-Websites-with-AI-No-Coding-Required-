import { useState } from 'react';
import { Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { compilePageHtml } from '../lib/siteCompiler.ts';
import type { TemplateItem, WebsiteComponent, WebsitePage } from '../types/builder.ts';

interface Props {
  template: TemplateItem | null;
  onClose: () => void;
  onUseTemplate: (tpl: TemplateItem) => void;
  cloning?: boolean;
}

export function SandboxedPreviewModal({ template, onClose, onUseTemplate, cloning }: Props) {
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  if (!template) return null;

  const firstPage = template.pages[0];
  const fakePage: WebsitePage = {
    id: 'preview_page',
    websiteId: template.id,
    ownerId: 'preview',
    title: firstPage?.title || 'Home',
    path: firstPage?.path || '/',
    orderIndex: 0,
    seoTitle: firstPage?.seoTitle || template.name,
    seoDescription: firstPage?.seoDescription || template.description,
  };
  const fakeComponents: WebsiteComponent[] = (firstPage?.sections || []).map((s, idx) => ({
    id: `preview_cmp_${idx}`,
    websiteId: template.id,
    pageId: 'preview_page',
    ownerId: 'preview',
    type: s.type,
    label: s.label,
    orderIndex: idx,
    locked: false,
    props: s.props || {},
    styles: s.styles || {},
  }));

  const html = compilePageHtml(
    { name: template.name, theme: template.theme, seo: { title: template.name, description: template.description } },
    fakePage,
    fakeComponents
  );

  const widthClass =
    viewport === 'mobile' ? 'w-[390px]' : viewport === 'tablet' ? 'w-[768px]' : 'w-full';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col p-4 md:p-6">
      <div className="bg-[#0e1324] border border-slate-800 rounded-xl flex flex-col flex-1 overflow-hidden max-w-7xl w-full mx-auto">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{template.name}</h3>
            <p className="text-xs text-slate-400 truncate">
              {template.category} · {template.pages.length} {template.pages.length === 1 ? 'page' : 'pages'}
            </p>
          </div>
          <div className="flex items-center gap-1 bg-[#070912] p-1 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`p-1.5 rounded ${viewport === 'desktop' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              aria-label="Desktop viewport"
            >
              <Monitor className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`p-1.5 rounded ${viewport === 'tablet' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              aria-label="Tablet viewport"
            >
              <Tablet className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`p-1.5 rounded ${viewport === 'mobile' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              aria-label="Mobile viewport"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onUseTemplate(template)}
              disabled={cloning}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              {cloning ? 'Cloning...' : 'Use Template'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 bg-[#070912] p-4 overflow-auto flex justify-center">
          <iframe
            title={`${template.name} Preview`}
            srcDoc={html}
            sandbox="allow-scripts allow-forms"
            className={`${widthClass} h-full min-h-[520px] bg-[#070912] border border-slate-800 rounded-lg transition-all`}
          />
        </div>
      </div>
    </div>
  );
}
