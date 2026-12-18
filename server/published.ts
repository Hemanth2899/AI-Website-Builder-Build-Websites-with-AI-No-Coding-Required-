import firebaseConfig from '../firebase-applet-config.json';
import { sanitizeSiteHtml, sanitizeSlug } from './sanitize.ts';

interface FirestoreDoc {
  fields?: Record<string, { stringValue?: string; integerValue?: string; timestampValue?: string }>;
}

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

export async function fetchPublishedSite(rawSlug: string): Promise<{
  slug: string;
  websiteId: string;
  ownerId: string;
  name: string;
  seoTitle: string;
  seoDescription: string;
  sanitizedHtml: string;
} | null> {
  const slug = sanitizeSlug(rawSlug);
  const url = `${FIRESTORE_BASE}/publishedSites/${encodeURIComponent(slug)}`;
  try {
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const doc = (await resp.json()) as FirestoreDoc;
    const f = doc.fields;
    if (!f?.sanitizedHtml?.stringValue) return null;
    return {
      slug,
      websiteId: f.websiteId?.stringValue || '',
      ownerId: f.ownerId?.stringValue || '',
      name: f.name?.stringValue || slug,
      seoTitle: f.seoTitle?.stringValue || f.name?.stringValue || slug,
      seoDescription: f.seoDescription?.stringValue || '',
      sanitizedHtml: sanitizeSiteHtml(f.sanitizedHtml.stringValue, { allowAuraForgeRuntime: true }),
    };
  } catch (err) {
    console.error('Failed to fetch published site:', err);
    return null;
  }
}

export async function recordAnalyticsEvent(params: {
  websiteId: string;
  ownerId: string;
  slug: string;
  pagePath: string;
  deviceType: 'desktop' | 'tablet' | 'mobile';
  referrer: string;
}): Promise<void> {
  if (!params.websiteId || !params.ownerId || !params.slug) return;
  const eventId = `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const commitUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:commit`;
  const docName = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/analyticsEvents/${eventId}`;

  try {
    await fetch(commitUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: [
          {
            update: {
              name: docName,
              fields: {
                id: { stringValue: eventId },
                websiteId: { stringValue: params.websiteId },
                ownerId: { stringValue: params.ownerId },
                slug: { stringValue: params.slug },
                pagePath: { stringValue: params.pagePath.slice(0, 120) },
                deviceType: { stringValue: params.deviceType },
                referrer: { stringValue: params.referrer.slice(0, 200) || 'direct' },
              },
            },
            updateTransforms: [
              {
                fieldPath: 'createdAt',
                setToServerValue: 'REQUEST_TIME',
              },
            ],
          },
        ],
      }),
    });
  } catch (err) {
    console.error('Analytics event write failed:', err);
  }
}

export function detectDeviceType(userAgent: string): 'desktop' | 'tablet' | 'mobile' {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android/.test(ua)) return 'mobile';
  return 'desktop';
}
