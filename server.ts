import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireFirebaseAuth, type AuthedRequest } from './server/auth.ts';
import {
  assistantEditWithGemini,
  generateCopyWithGemini,
  generateWebsiteWithGemini,
  optimizeSeoWithGemini,
} from './server/gemini.ts';
import { detectDeviceType, fetchPublishedSite, recordAnalyticsEvent } from './server/published.ts';
import { sanitizeSiteHtml } from './server/sanitize.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'auraforge-api' });
  });

  app.post('/api/ai/generate-website', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    const { prompt, brandName, industry, styleTone, pageCount } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 5) {
      res.status(400).json({ error: 'Please provide a website prompt of at least 5 characters.' });
      return;
    }
    try {
      const result = await generateWebsiteWithGemini({
        prompt: prompt.trim().slice(0, 2000),
        brandName: typeof brandName === 'string' ? brandName.trim().slice(0, 100) : undefined,
        industry: typeof industry === 'string' ? industry.trim().slice(0, 80) : undefined,
        styleTone: typeof styleTone === 'string' ? styleTone.trim().slice(0, 80) : undefined,
        pageCount: Number(pageCount) || 2,
      });
      res.json({ website: result });
    } catch (err: any) {
      res.status(err?.status || 500).json({ error: err?.message || 'Failed to generate website.' });
    }
  });

  app.post('/api/ai/assistant-edit', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    const { instruction, websiteName, pageTitle, sections, selectedSectionId } = req.body ?? {};
    if (!instruction || typeof instruction !== 'string' || !Array.isArray(sections)) {
      res.status(400).json({ error: 'Instruction and current page sections are required.' });
      return;
    }
    try {
      const result = await assistantEditWithGemini({
        instruction: instruction.trim().slice(0, 2000),
        websiteName: String(websiteName || 'Website').slice(0, 120),
        pageTitle: String(pageTitle || 'Home').slice(0, 100),
        sections,
        selectedSectionId: typeof selectedSectionId === 'string' ? selectedSectionId : undefined,
      });
      res.json(result);
    } catch (err: any) {
      res.status(err?.status || 500).json({ error: err?.message || 'Failed to edit website.' });
    }
  });

  app.post('/api/ai/optimize-seo', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    const { websiteName, pageTitle, description, headings } = req.body ?? {};
    if (!websiteName || !pageTitle) {
      res.status(400).json({ error: 'Website name and page title are required.' });
      return;
    }
    try {
      const result = await optimizeSeoWithGemini({
        websiteName: String(websiteName).slice(0, 120),
        pageTitle: String(pageTitle).slice(0, 100),
        description: String(description || '').slice(0, 600),
        headings: Array.isArray(headings) ? headings.map(String).slice(0, 20) : [],
      });
      res.json(result);
    } catch (err: any) {
      res.status(err?.status || 500).json({ error: err?.message || 'Failed to optimize SEO.' });
    }
  });

  app.post('/api/ai/generate-copy', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    const { sectionType, topic, tone } = req.body ?? {};
    if (!sectionType || !topic) {
      res.status(400).json({ error: 'Section type and topic are required.' });
      return;
    }
    try {
      const result = await generateCopyWithGemini({
        sectionType: String(sectionType).slice(0, 60),
        topic: String(topic).slice(0, 500),
        tone: String(tone || 'Professional SaaS').slice(0, 60),
      });
      res.json(result);
    } catch (err: any) {
      res.status(err?.status || 500).json({ error: err?.message || 'Failed to generate copy.' });
    }
  });

  app.post('/api/sanitize-html', requireFirebaseAuth, (req: AuthedRequest, res) => {
    const { html } = req.body ?? {};
    if (typeof html !== 'string') {
      res.status(400).json({ error: 'HTML string is required.' });
      return;
    }
    res.json({ sanitizedHtml: sanitizeSiteHtml(html, { allowAuraForgeRuntime: true }) });
  });

  // Isolated live published site hosting endpoint
  app.get('/sites/:slug', async (req, res) => {
    const slug = req.params.slug;
    const site = await fetchPublishedSite(slug);
    if (!site) {
      res
        .status(404)
        .setHeader('Content-Type', 'text/html; charset=utf-8')
        .send(`<!doctype html><html><head><title>Site Not Found</title><style>body{background:#070912;color:#e2e8f0;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center}a{color:#818cf8;text-decoration:none}</style></head><body><div><h1>Site not published</h1><p style="color:#94a3b8;margin:12px 0 20px">This AuraForge site has not been published yet or does not exist.</p><a href="/">Return to AuraForge</a></div></body></html>`);
      return;
    }

    const ua = String(req.headers['user-agent'] || '');
    const referrer = String(req.headers['referer'] || 'direct');
    void recordAnalyticsEvent({
      websiteId: site.websiteId,
      ownerId: site.ownerId,
      slug: site.slug,
      pagePath: '/',
      deviceType: detectDeviceType(ua),
      referrer,
    });

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "sandbox allow-scripts allow-forms allow-popups; default-src 'self' https: data:; script-src 'unsafe-inline'; style-src 'unsafe-inline' https:;"
    );
    res.send(site.sanitizedHtml);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AuraForge server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AuraForge server:', err);
  process.exit(1);
});
