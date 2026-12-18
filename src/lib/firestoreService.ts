import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase.ts';
import { STARTER_TEMPLATES } from '../data/templates.ts';
import { handleFirestoreError, OperationType } from './firestoreErrors.ts';
import { compilePageHtml } from './siteCompiler.ts';
import {
  PLAN_CATALOG,
  type AiGenerationLog,
  type AnalyticsEvent,
  type BillingCycle,
  type InvitationRecord,
  type MediaAsset,
  type NotificationRecord,
  type PaymentRecord,
  type PlanTier,
  type PlatformSettings,
  type SubscriptionRecord,
  type SupportTicket,
  type TeamMember,
  type TemplateItem,
  type UserProfile,
  type Website,
  type WebsiteComponent,
  type WebsitePage,
  type WebsiteTheme,
  type WebsiteVersion,
} from '../types/builder.ts';

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function slugify(input: string): string {
  const s = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 56);
  const suffix = Math.random().toString(36).slice(2, 6);
  return s.length >= 2 ? `${s}-${suffix}` : `site-${suffix}`;
}

export async function createNotification(params: {
  uid: string;
  title: string;
  message: string;
  category: NotificationRecord['category'];
}) {
  const id = makeId('notif');
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      id,
      uid: params.uid,
      title: params.title.slice(0, 140),
      message: params.message.slice(0, 500),
      category: params.category,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listUserWebsites(uid: string): Promise<Website[]> {
  try {
    const q = query(
      collection(db, 'websites'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Website)
      .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'websites');
  }
}

export async function getWebsiteBundle(websiteId: string): Promise<{
  website: Website;
  pages: WebsitePage[];
  components: WebsiteComponent[];
  versions: WebsiteVersion[];
  members: TeamMember[];
} | null> {
  try {
    const wSnap = await getDoc(doc(db, 'websites', websiteId));
    if (!wSnap.exists()) return null;
    const website = wSnap.data() as Website;

    const [pagesSnap, compSnap, verSnap, memSnap] = await Promise.all([
      getDocs(query(collection(db, 'websites', websiteId, 'pages'), limit(50))),
      getDocs(query(collection(db, 'websites', websiteId, 'components'), limit(250))),
      getDocs(query(collection(db, 'websites', websiteId, 'versions'), limit(50))),
      getDocs(query(collection(db, 'websites', websiteId, 'members'), limit(50))),
    ]);

    return {
      website,
      pages: pagesSnap.docs
        .map((d) => d.data() as WebsitePage)
        .sort((a, b) => a.orderIndex - b.orderIndex),
      components: compSnap.docs
        .map((d) => d.data() as WebsiteComponent)
        .sort((a, b) => a.orderIndex - b.orderIndex),
      versions: verSnap.docs
        .map((d) => d.data() as WebsiteVersion)
        .sort((a, b) => b.versionNumber - a.versionNumber),
      members: memSnap.docs.map((d) => d.data() as TeamMember),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `websites/${websiteId}`);
  }
}

export async function createWebsiteFromSpec(params: {
  uid: string;
  email: string;
  spec: {
    name: string;
    description: string;
    industry: string;
    theme: WebsiteTheme;
    seo: { title: string; description: string; keywords?: string };
    pages: Array<{
      title: string;
      path: string;
      seoTitle?: string;
      seoDescription?: string;
      sections: Array<{
        type: any;
        label: string;
        props: Record<string, any>;
        styles?: Record<string, any>;
      }>;
    }>;
  };
}): Promise<string> {
  const projectId = `proj_${params.uid.slice(0, 24)}`;
  const websiteId = makeId('site');
  const slug = slugify(params.spec.name);

  try {
    // Ensure default project exists
    const projRef = doc(db, 'projects', projectId);
    const projSnap = await getDoc(projRef);
    if (!projSnap.exists()) {
      await setDoc(projRef, {
        id: projectId,
        ownerId: params.uid,
        name: 'Default Workspace',
        description: 'Primary workspace for AI-generated websites',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, 'websites', websiteId), {
      id: websiteId,
      ownerId: params.uid,
      ownerEmail: params.email.slice(0, 200),
      projectId,
      name: params.spec.name.slice(0, 120) || 'Untitled Website',
      slug,
      status: 'draft',
      description: (params.spec.description || '').slice(0, 600),
      industry: (params.spec.industry || 'Technology').slice(0, 80),
      theme: params.spec.theme,
      seo: params.spec.seo || { title: params.spec.name, description: params.spec.description || '' },
      visitorCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Add owner as member
    await setDoc(doc(db, 'websites', websiteId, 'members', params.uid), {
      websiteId,
      ownerId: params.uid,
      memberUid: params.uid,
      email: params.email,
      role: 'owner',
      createdAt: serverTimestamp(),
    });

    // Create pages and components
    const pages = params.spec.pages || [];
    for (let pIdx = 0; pIdx < pages.length; pIdx++) {
      const p = pages[pIdx];
      const pageId = makeId('pg');
      await setDoc(doc(db, 'websites', websiteId, 'pages', pageId), {
        id: pageId,
        websiteId,
        ownerId: params.uid,
        title: (p.title || `Page ${pIdx + 1}`).slice(0, 100),
        path: (p.path || (pIdx === 0 ? '/' : `/page-${pIdx + 1}`)).slice(0, 120),
        orderIndex: pIdx,
        seoTitle: (p.seoTitle || p.title || params.spec.name).slice(0, 160),
        seoDescription: (p.seoDescription || params.spec.description || '').slice(0, 320),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const sections = p.sections || [];
      for (let sIdx = 0; sIdx < sections.length; sIdx++) {
        const s = sections[sIdx];
        const compId = makeId('cmp');
        await setDoc(doc(db, 'websites', websiteId, 'components', compId), {
          id: compId,
          websiteId,
          pageId,
          ownerId: params.uid,
          type: String(s.type || 'features').slice(0, 60),
          label: String(s.label || s.type || 'Section').slice(0, 100),
          orderIndex: sIdx,
          locked: false,
          props: s.props || {},
          styles: s.styles || {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    return websiteId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `websites/${websiteId}`);
  }
}

export async function cloneTemplateToWebsite(params: {
  uid: string;
  email: string;
  template: TemplateItem;
}): Promise<string> {
  return createWebsiteFromSpec({
    uid: params.uid,
    email: params.email,
    spec: {
      name: `${params.template.name}`,
      description: params.template.description,
      industry: params.template.category,
      theme: params.template.theme,
      seo: {
        title: params.template.name,
        description: params.template.description,
      },
      pages: params.template.pages,
    },
  });
}

export async function duplicateWebsite(uid: string, email: string, sourceWebsiteId: string): Promise<string> {
  const bundle = await getWebsiteBundle(sourceWebsiteId);
  if (!bundle) throw new Error('Source website not found.');
  return createWebsiteFromSpec({
    uid,
    email,
    spec: {
      name: `${bundle.website.name} Copy`,
      description: bundle.website.description || '',
      industry: bundle.website.industry || 'General',
      theme: bundle.website.theme,
      seo: bundle.website.seo,
      pages: bundle.pages.map((p) => ({
        title: p.title,
        path: p.path,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        sections: bundle.components
          .filter((c) => c.pageId === p.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((c) => ({
            type: c.type,
            label: c.label,
            props: c.props,
            styles: c.styles,
          })),
      })),
    },
  });
}

export async function updateWebsiteMeta(
  websiteId: string,
  patch: Partial<Pick<Website, 'name' | 'slug' | 'status' | 'description' | 'industry' | 'theme' | 'seo'>>
) {
  try {
    await updateDoc(doc(db, 'websites', websiteId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `websites/${websiteId}`);
  }
}

export async function deleteWebsite(websiteId: string) {
  try {
    const wSnap = await getDoc(doc(db, 'websites', websiteId));
    const slug = wSnap.exists() ? (wSnap.data() as Website).slug : null;
    if (slug) {
      try {
        await deleteDoc(doc(db, 'publishedSites', slug));
      } catch {
        // ignore if not published
      }
    }
    await deleteDoc(doc(db, 'websites', websiteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `websites/${websiteId}`);
  }
}

export async function addWebsitePage(params: {
  websiteId: string;
  ownerId: string;
  title: string;
  path: string;
  orderIndex: number;
}): Promise<WebsitePage> {
  const id = makeId('pg');
  const pageData = {
    id,
    websiteId: params.websiteId,
    ownerId: params.ownerId,
    title: params.title.slice(0, 100),
    path: params.path.slice(0, 120),
    orderIndex: params.orderIndex,
    seoTitle: params.title.slice(0, 160),
    seoDescription: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'websites', params.websiteId, 'pages', id), pageData);
    return pageData;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `websites/${params.websiteId}/pages/${id}`);
  }
}

export async function updateWebsitePage(
  websiteId: string,
  pageId: string,
  patch: Partial<Pick<WebsitePage, 'title' | 'path' | 'orderIndex' | 'seoTitle' | 'seoDescription' | 'ogImage' | 'customHtml' | 'customCss' | 'customTsx'>>
) {
  try {
    await updateDoc(doc(db, 'websites', websiteId, 'pages', pageId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `websites/${websiteId}/pages/${pageId}`);
  }
}

export async function deleteWebsitePage(websiteId: string, pageId: string) {
  try {
    await deleteDoc(doc(db, 'websites', websiteId, 'pages', pageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `websites/${websiteId}/pages/${pageId}`);
  }
}

export async function addWebsiteComponent(params: {
  websiteId: string;
  pageId: string;
  ownerId: string;
  type: WebsiteComponent['type'];
  label: string;
  orderIndex: number;
  props: Record<string, any>;
  styles?: Record<string, any>;
}): Promise<WebsiteComponent> {
  const id = makeId('cmp');
  const data = {
    id,
    websiteId: params.websiteId,
    pageId: params.pageId,
    ownerId: params.ownerId,
    type: params.type,
    label: params.label.slice(0, 100),
    orderIndex: params.orderIndex,
    locked: false,
    props: params.props || {},
    styles: params.styles || {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'websites', params.websiteId, 'components', id), data);
    return data;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `websites/${params.websiteId}/components/${id}`);
  }
}

export async function updateWebsiteComponent(
  websiteId: string,
  componentId: string,
  patch: Partial<Pick<WebsiteComponent, 'label' | 'orderIndex' | 'locked' | 'props' | 'styles' | 'type' | 'pageId'>>
) {
  try {
    await updateDoc(doc(db, 'websites', websiteId, 'components', componentId), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `websites/${websiteId}/components/${componentId}`);
  }
}

export async function deleteWebsiteComponent(websiteId: string, componentId: string) {
  try {
    await deleteDoc(doc(db, 'websites', websiteId, 'components', componentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `websites/${websiteId}/components/${componentId}`);
  }
}

export async function publishWebsite(params: {
  website: Website;
  homePage: WebsitePage;
  allPages: WebsitePage[];
  components: WebsiteComponent[];
  sanitizedHtmlOverride?: string;
  versionNumber: number;
  label?: string;
}): Promise<{ slug: string; versionId: string }> {
  const { website, homePage, allPages, components } = params;
  const rawHtml =
    params.sanitizedHtmlOverride ||
    compilePageHtml(website, homePage, components, allPages);

  const versionId = makeId('ver');
  try {
    const pubRef = doc(db, 'publishedSites', website.slug);
    const pubSnap = await getDoc(pubRef);

    if (!pubSnap.exists()) {
      await setDoc(pubRef, {
        slug: website.slug,
        websiteId: website.id,
        ownerId: website.ownerId,
        name: website.name.slice(0, 120),
        seoTitle: (homePage.seoTitle || website.seo?.title || website.name).slice(0, 160),
        seoDescription: (homePage.seoDescription || website.seo?.description || '').slice(0, 320),
        ogImage: (homePage.ogImage || website.seo?.ogImage || '').slice(0, 1000),
        sanitizedHtml: rawHtml.slice(0, 390000),
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(pubRef, {
        name: website.name.slice(0, 120),
        seoTitle: (homePage.seoTitle || website.seo?.title || website.name).slice(0, 160),
        seoDescription: (homePage.seoDescription || website.seo?.description || '').slice(0, 320),
        ogImage: (homePage.ogImage || website.seo?.ogImage || '').slice(0, 1000),
        sanitizedHtml: rawHtml.slice(0, 390000),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(doc(db, 'websites', website.id, 'versions', versionId), {
      id: versionId,
      websiteId: website.id,
      ownerId: website.ownerId,
      versionNumber: params.versionNumber,
      label: (params.label || `Publish v${params.versionNumber}`).slice(0, 120),
      snapshotSummary: `${allPages.length} pages, ${components.length} sections published to /sites/${website.slug}`,
      createdAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'websites', website.id), {
      status: 'published',
      publishedVersionId: versionId,
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      uid: website.ownerId,
      title: `${website.name} is live`,
      message: `Published version ${params.versionNumber} is accessible at /sites/${website.slug}.`,
      category: 'publish',
    });

    return { slug: website.slug, versionId };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `publishedSites/${website.slug}`);
  }
}

export async function listTemplates(): Promise<TemplateItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'templates'), limit(60)));
    if (snap.empty) {
      return STARTER_TEMPLATES;
    }
    return snap.docs.map((d) => d.data() as TemplateItem);
  } catch (err) {
    console.warn('Falling back to bundled templates:', err);
    return STARTER_TEMPLATES;
  }
}

export async function upsertTemplate(tpl: TemplateItem, adminUid: string) {
  try {
    const ref = doc(db, 'templates', tpl.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...tpl,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...tpl,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `templates/${tpl.id}`);
  }
}

export async function deleteTemplate(templateId: string) {
  try {
    await deleteDoc(doc(db, 'templates', templateId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `templates/${templateId}`);
  }
}

export async function listMediaAssets(uid: string): Promise<MediaAsset[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'mediaAssets'), where('ownerId', '==', uid), limit(100))
    );
    return snap.docs
      .map((d) => d.data() as MediaAsset)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'mediaAssets');
  }
}

export async function addMediaAsset(params: {
  ownerId: string;
  websiteId?: string;
  title: string;
  url: string;
  mimeType: string;
  sourceType: MediaAsset['sourceType'];
}): Promise<MediaAsset> {
  const id = makeId('ast');
  const data = {
    id,
    ownerId: params.ownerId,
    ...(params.websiteId ? { websiteId: params.websiteId } : {}),
    title: params.title.slice(0, 120),
    url: params.url.slice(0, 490000),
    mimeType: params.mimeType.slice(0, 80),
    sourceType: params.sourceType,
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'mediaAssets', id), data);
    return data;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `mediaAssets/${id}`);
  }
}

export async function deleteMediaAsset(assetId: string) {
  try {
    await deleteDoc(doc(db, 'mediaAssets', assetId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `mediaAssets/${assetId}`);
  }
}

export async function logAiGeneration(params: {
  ownerId: string;
  ownerEmail?: string;
  websiteId?: string;
  prompt: string;
  model: string;
  actionType: AiGenerationLog['actionType'];
  summary?: string;
  status: 'success' | 'error';
  durationMs?: number;
}) {
  const id = makeId('aig');
  try {
    await setDoc(doc(db, 'aiGenerations', id), {
      id,
      ownerId: params.ownerId,
      ...(params.ownerEmail ? { ownerEmail: params.ownerEmail.slice(0, 200) } : {}),
      ...(params.websiteId ? { websiteId: params.websiteId } : {}),
      prompt: params.prompt.slice(0, 4000),
      model: params.model.slice(0, 80),
      actionType: params.actionType,
      ...(params.summary ? { summary: params.summary.slice(0, 1000) } : {}),
      status: params.status,
      ...(typeof params.durationMs === 'number' ? { durationMs: params.durationMs } : {}),
      createdAt: serverTimestamp(),
    });
    if (params.status === 'success') {
      await updateDoc(doc(db, 'users', params.ownerId), {
        aiCreditsUsed: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `aiGenerations/${id}`);
  }
}

export async function listAiGenerations(uid: string): Promise<AiGenerationLog[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'aiGenerations'), where('ownerId', '==', uid), limit(50))
    );
    return snap.docs
      .map((d) => d.data() as AiGenerationLog)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'aiGenerations');
  }
}

export async function listAnalyticsForOwner(uid: string): Promise<AnalyticsEvent[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'analyticsEvents'), where('ownerId', '==', uid), limit(250))
    );
    return snap.docs
      .map((d) => d.data() as AnalyticsEvent)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'analyticsEvents');
  }
}

export async function recordSimulatedVisit(params: {
  website: Website;
  deviceType: AnalyticsEvent['deviceType'];
  referrer: string;
}) {
  const id = makeId('evt');
  try {
    await setDoc(doc(db, 'analyticsEvents', id), {
      id,
      websiteId: params.website.id,
      ownerId: params.website.ownerId,
      slug: params.website.slug,
      pagePath: '/',
      deviceType: params.deviceType,
      referrer: params.referrer.slice(0, 200),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `analyticsEvents/${id}`);
  }
}

export async function upgradeSubscriptionPlan(params: {
  uid: string;
  email: string;
  plan: PlanTier;
  billingCycle: BillingCycle;
  cardLast4: string;
}) {
  const spec = PLAN_CATALOG[params.plan];
  const amountUsd = params.billingCycle === 'annual' ? spec.annualUsd * 12 : spec.monthlyUsd;
  const paymentId = makeId('pay');
  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

  try {
    await updateDoc(doc(db, 'subscriptions', params.uid), {
      plan: params.plan,
      status: 'active',
      billingCycle: params.billingCycle,
      monthlyAiLimit: spec.monthlyAiLimit,
      siteLimit: spec.siteLimit,
      priceUsd: amountUsd,
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'users', params.uid), {
      plan: params.plan,
      aiCreditsLimit: spec.monthlyAiLimit,
      updatedAt: serverTimestamp(),
    });

    if (amountUsd > 0) {
      await setDoc(doc(db, 'payments', paymentId), {
        id: paymentId,
        uid: params.uid,
        email: params.email,
        plan: params.plan,
        amountUsd,
        currency: 'USD',
        status: 'paid',
        invoiceNumber,
        cardLast4: params.cardLast4.slice(-4).padStart(4, '4'),
        createdAt: serverTimestamp(),
      });
    }

    await createNotification({
      uid: params.uid,
      title: `Plan updated to ${spec.name}`,
      message: `Your workspace now includes ${spec.monthlyAiLimit} monthly AI credits and ${spec.siteLimit} websites.`,
      category: 'billing',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${params.uid}`);
  }
}

export async function listUserPayments(uid: string): Promise<PaymentRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'payments'), where('uid', '==', uid), limit(50))
    );
    return snap.docs
      .map((d) => d.data() as PaymentRecord)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'payments');
  }
}

export async function sendWebsiteInvitation(params: {
  website: Website;
  inviterEmail: string;
  inviteeEmail: string;
  role: 'editor' | 'viewer';
}) {
  const id = makeId('inv');
  try {
    await setDoc(doc(db, 'invitations', id), {
      id,
      websiteId: params.website.id,
      websiteName: params.website.name.slice(0, 120),
      ownerId: params.website.ownerId,
      inviterEmail: params.inviterEmail.slice(0, 200),
      inviteeEmail: params.inviteeEmail.trim().toLowerCase().slice(0, 200),
      role: params.role,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `invitations/${id}`);
  }
}

export async function listWorkspaceInvitations(uid: string, email: string): Promise<{
  sent: InvitationRecord[];
  received: InvitationRecord[];
}> {
  try {
    const [sentSnap, recSnap] = await Promise.all([
      getDocs(query(collection(db, 'invitations'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'invitations'), where('inviteeEmail', '==', email.toLowerCase()), limit(50))),
    ]);
    return {
      sent: sentSnap.docs.map((d) => d.data() as InvitationRecord),
      received: recSnap.docs.map((d) => d.data() as InvitationRecord),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'invitations');
  }
}

export async function respondToInvitation(params: {
  invitation: InvitationRecord;
  uid: string;
  email: string;
  accept: boolean;
}) {
  const { invitation, uid, email, accept } = params;
  try {
    await updateDoc(doc(db, 'invitations', invitation.id), {
      status: accept ? 'accepted' : 'declined',
      updatedAt: serverTimestamp(),
    });
    if (accept) {
      await setDoc(doc(db, 'websites', invitation.websiteId, 'members', uid), {
        websiteId: invitation.websiteId,
        ownerId: invitation.ownerId,
        memberUid: uid,
        email,
        role: invitation.role,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `invitations/${invitation.id}`);
  }
}

export async function listNotifications(uid: string): Promise<NotificationRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'notifications'), where('uid', '==', uid), limit(40))
    );
    return snap.docs
      .map((d) => d.data() as NotificationRecord)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(id: string) {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function createSupportTicket(params: {
  uid: string;
  email: string;
  subject: string;
  category: SupportTicket['category'];
  priority: SupportTicket['priority'];
  message: string;
}) {
  const id = makeId('tkt');
  try {
    await setDoc(doc(db, 'supportTickets', id), {
      id,
      uid: params.uid,
      email: params.email.slice(0, 200),
      subject: params.subject.slice(0, 160),
      category: params.category,
      priority: params.priority,
      message: params.message.slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `supportTickets/${id}`);
  }
}

export async function listUserTickets(uid: string): Promise<SupportTicket[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'supportTickets'), where('uid', '==', uid), limit(50))
    );
    return snap.docs
      .map((d) => d.data() as SupportTicket)
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'supportTickets');
  }
}

export async function updateUserProfileDetails(
  uid: string,
  patch: Partial<Pick<UserProfile, 'displayName' | 'company' | 'bio'>>
) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Admin Console Operations ---
export async function adminFetchOverview() {
  try {
    const [usersSnap, sitesSnap, aiSnap, subsSnap, paySnap, tktSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'websites'), limit(200))),
      getDocs(query(collection(db, 'aiGenerations'), orderBy('createdAt', 'desc'), limit(200))),
      getDocs(query(collection(db, 'subscriptions'), limit(200))),
      getDocs(query(collection(db, 'payments'), limit(200))),
      getDocs(query(collection(db, 'supportTickets'), limit(200))),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfile),
      websites: sitesSnap.docs.map((d) => d.data() as Website),
      aiGenerations: aiSnap.docs.map((d) => d.data() as AiGenerationLog),
      subscriptions: subsSnap.docs.map((d) => d.data() as SubscriptionRecord),
      payments: paySnap.docs.map((d) => d.data() as PaymentRecord),
      tickets: tktSnap.docs.map((d) => d.data() as SupportTicket),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin-overview');
  }
}

export async function adminUpdateUserRole(uid: string, role: 'user' | 'admin') {
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: serverTimestamp(),
    });
    if (role === 'admin') {
      const targetSnap = await getDoc(doc(db, 'users', uid));
      const email = targetSnap.exists() ? (targetSnap.data() as UserProfile).email : 'admin@auraforge.studio';
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminRespondTicket(
  ticketId: string,
  status: SupportTicket['status'],
  adminReply: string
) {
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status,
      adminReply: adminReply.slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `supportTickets/${ticketId}`);
  }
}

export async function adminGetPlatformSettings(): Promise<PlatformSettings> {
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'global'));
    if (snap.exists()) return snap.data() as PlatformSettings;
    return {
      id: 'global',
      maintenanceMode: false,
      defaultModel: 'gemini-4-hydrogen',
      freeAiQuota: 15,
      proAiQuota: 200,
      allowPublicSignups: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'platformSettings/global');
  }
}

export async function adminSavePlatformSettings(settings: PlatformSettings) {
  try {
    await setDoc(doc(db, 'platformSettings', 'global'), {
      ...settings,
      id: 'global',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'platformSettings/global');
  }
}
