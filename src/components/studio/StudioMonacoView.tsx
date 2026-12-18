import { useEffect, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import JSZip from 'jszip';
import { Download, RotateCcw, Save } from 'lucide-react';
import { compilePageHtml, compilePageReactTsx, generateSiteCss } from '../../lib/siteCompiler.ts';
import type { Website, WebsiteComponent, WebsitePage } from '../../types/builder.ts';

loader.config({ monaco });

interface Props {
  website: Website;
  page: WebsitePage;
  allPages: WebsitePage[];
  components: WebsiteComponent[];
  onSaveCustomCode: (patch: { customHtml?: string; customCss?: string; customTsx?: string }) => Promise<void>;
}

export function StudioMonacoView({ website, page, allPages, components, onSaveCustomCode }: Props) {
  const [tab, setTab] = useState<'html' | 'css' | 'tsx'>('html');
  const [htmlCode, setHtmlCode] = useState('');
  const [cssCode, setCssCode] = useState('');
  const [tsxCode, setTsxCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    setHtmlCode(page.customHtml || compilePageHtml(website, page, components, allPages));
    setCssCode(page.customCss || generateSiteCss(website.theme));
    setTsxCode(page.customTsx || compilePageReactTsx(website, page, components));
  }, [page.id, website.id, components.length]);

  const activeValue = tab === 'html' ? htmlCode : tab === 'css' ? cssCode : tsxCode;
  const activeLang = tab === 'html' ? 'html' : tab === 'css' ? 'css' : 'typescript';

  const handleChange = (val: string | undefined) => {
    const v = val ?? '';
    if (tab === 'html') setHtmlCode(v);
    else if (tab === 'css') setCssCode(v);
    else setTsxCode(v);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      await onSaveCustomCode({
        customHtml: htmlCode,
        customCss: cssCode,
        customTsx: tsxCode,
      });
      setStatusMsg('Code saved to page.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToVisual = async () => {
    const freshHtml = compilePageHtml(website, { ...page, customHtml: '', customCss: '' }, components, allPages);
    const freshCss = generateSiteCss(website.theme);
    const freshTsx = compilePageReactTsx(website, { ...page, customTsx: '' }, components);
    setHtmlCode(freshHtml);
    setCssCode(freshCss);
    setTsxCode(freshTsx);
    await onSaveCustomCode({ customHtml: '', customCss: '', customTsx: '' });
    setStatusMsg('Synced code back to visual blocks.');
  };

  const handleExportZip = async () => {
    setExporting(true);
    try {
      const zip = new JSZip();
      zip.file('styles.css', cssCode);
      for (const p of allPages) {
        const fileName = p.path === '/' ? 'index.html' : `${p.path.replace(/^\//, '').replace(/[^a-z0-9-]/gi, '-')}.html`;
        const pHtml = p.id === page.id ? htmlCode : compilePageHtml(website, p, components, allPages);
        zip.file(fileName, pHtml);
      }
      zip.file('src/App.tsx', tsxCode);
      zip.file(
        'package.json',
        JSON.stringify(
          {
            name: website.slug,
            private: true,
            version: '1.0.0',
            type: 'module',
            scripts: { dev: 'vite', build: 'vite build' },
            dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
          },
          null,
          2
        )
      );
      zip.file(
        'README.md',
        `# ${website.name}\n\nExported from AuraForge Studio.\n\n- Open \`index.html\` directly in any browser for static hosting.\n- Or run \`npm install && npm run dev\` for the React project.\n`
      );
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${website.slug}-source.zip`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0b0f1d] border border-slate-800 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 bg-[#0e1324]">
        <div className="flex items-center gap-1 bg-[#070912] p-1 rounded-lg border border-slate-800">
          {([
            { id: 'html', label: 'index.html' },
            { id: 'css', label: 'styles.css' },
            { id: 'tsx', label: 'Page.tsx' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1 rounded text-xs font-mono transition-colors ${
                tab === t.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {statusMsg && <span className="text-xs text-emerald-400 mr-2">{statusMsg}</span>}
          <button
            type="button"
            onClick={() => void handleResetToVisual()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sync from Blocks
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Code'}
          </button>
          <button
            type="button"
            onClick={() => void handleExportZip()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-indigo-500 text-xs font-semibold text-white"
          >
            <Download className="w-3.5 h-3.5" />
            {exporting ? 'Exporting...' : 'Export ZIP'}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[500px]">
        <Editor
          height="100%"
          language={activeLang}
          theme="vs-dark"
          value={activeValue}
          onChange={handleChange}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: 'JetBrains Mono, monospace',
            wordWrap: 'on',
            padding: { top: 14 },
            scrollBeyondLastLine: false,
          }}
        />
      </div>
    </div>
  );
}
