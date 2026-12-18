export type UserRole = 'user' | 'admin';
export type PlanTier = 'free' | 'pro' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';
export type WebsiteStatus = 'draft' | 'published';

export type SectionType =
  | 'navbar'
  | 'hero'
  | 'features'
  | 'metrics'
  | 'showcase'
  | 'pricing'
  | 'testimonials'
  | 'faq'
  | 'cta'
  | 'contact'
  | 'footer';

export interface WebsiteTheme {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedColor: string;
  fontDisplay: string;
  fontBody: string;
  borderRadius: 'sharp' | 'rounded' | 'soft';
}

export interface WebsiteSeo {
  title: string;
  description: string;
  ogImage?: string;
  keywords?: string;
}

export interface SectionStyles {
  background?: string;
  textColor?: string;
  paddingY?: 'compact' | 'normal' | 'spacious';
  alignment?: 'left' | 'center';
}

export interface WebsiteComponent {
  id: string;
  websiteId: string;
  pageId: string;
  ownerId: string;
  type: SectionType;
  label: string;
  orderIndex: number;
  locked: boolean;
  props: Record<string, any>;
  styles: SectionStyles;
  createdAt?: any;
  updatedAt?: any;
}

export interface WebsitePage {
  id: string;
  websiteId: string;
  ownerId: string;
  title: string;
  path: string;
  orderIndex: number;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  customHtml?: string;
  customCss?: string;
  customTsx?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface Website {
  id: string;
  ownerId: string;
  ownerEmail?: string;
  projectId: string;
  name: string;
  slug: string;
  status: WebsiteStatus;
  description?: string;
  industry?: string;
  theme: WebsiteTheme;
  seo: WebsiteSeo;
  publishedVersionId?: string;
  visitorCount?: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  company?: string;
  bio?: string;
  role: UserRole;
  plan: PlanTier;
  aiCreditsUsed: number;
  aiCreditsLimit: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface WebsiteVersion {
  id: string;
  websiteId: string;
  ownerId: string;
  versionNumber: number;
  label: string;
  snapshotSummary?: string;
  createdAt?: any;
}

export interface TemplateItem {
  id: string;
  name: string;
  category: string;
  description: string;
  thumbnailUrl?: string;
  featured: boolean;
  theme: WebsiteTheme;
  pages: Array<{
    title: string;
    path: string;
    seoTitle: string;
    seoDescription: string;
    sections: Array<{
      type: SectionType;
      label: string;
      props: Record<string, any>;
      styles?: SectionStyles;
    }>;
  }>;
  createdBy?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface MediaAsset {
  id: string;
  ownerId: string;
  websiteId?: string;
  title: string;
  url: string;
  mimeType: string;
  sourceType: 'upload' | 'url' | 'studio';
  createdAt?: any;
}

export interface AiGenerationLog {
  id: string;
  ownerId: string;
  ownerEmail?: string;
  websiteId?: string;
  prompt: string;
  model: string;
  actionType: 'generate_site' | 'edit_section' | 'generate_copy' | 'seo_optimize';
  summary?: string;
  status: 'success' | 'error';
  durationMs?: number;
  createdAt?: any;
}

export interface AnalyticsEvent {
  id: string;
  websiteId: string;
  ownerId: string;
  slug: string;
  pagePath: string;
  deviceType: 'desktop' | 'tablet' | 'mobile';
  referrer?: string;
  createdAt?: any;
}

export interface SubscriptionRecord {
  uid: string;
  email?: string;
  plan: PlanTier;
  status: 'active' | 'canceled' | 'past_due';
  billingCycle: BillingCycle;
  monthlyAiLimit: number;
  siteLimit: number;
  priceUsd: number;
  updatedAt?: any;
}

export interface PaymentRecord {
  id: string;
  uid: string;
  email?: string;
  plan: PlanTier;
  amountUsd: number;
  currency: string;
  status: 'paid' | 'refunded' | 'failed';
  invoiceNumber: string;
  cardLast4?: string;
  createdAt?: any;
}

export interface TeamMember {
  websiteId: string;
  ownerId: string;
  memberUid: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer';
  createdAt?: any;
}

export interface InvitationRecord {
  id: string;
  websiteId: string;
  websiteName: string;
  ownerId: string;
  inviterEmail: string;
  inviteeEmail: string;
  role: 'editor' | 'viewer';
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: any;
  updatedAt?: any;
}

export interface NotificationRecord {
  id: string;
  uid: string;
  title: string;
  message: string;
  category: 'publish' | 'ai' | 'team' | 'billing' | 'support' | 'system';
  read: boolean;
  createdAt?: any;
}

export interface SupportTicket {
  id: string;
  uid: string;
  email?: string;
  subject: string;
  category: 'builder' | 'ai' | 'publishing' | 'billing' | 'account';
  priority: 'low' | 'medium' | 'high';
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  adminReply?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface PlatformSettings {
  id: string;
  maintenanceMode: boolean;
  defaultModel: string;
  freeAiQuota: number;
  proAiQuota: number;
  allowPublicSignups: boolean;
  updatedAt?: any;
}

export const PLAN_CATALOG: Record<
  PlanTier,
  {
    name: string;
    audience: string;
    monthlyUsd: number;
    annualUsd: number;
    monthlyAiLimit: number;
    siteLimit: number;
    features: string[];
  }
> = {
  free: {
    name: 'Starter',
    audience: 'For solo creators and prototypes',
    monthlyUsd: 0,
    annualUsd: 0,
    monthlyAiLimit: 15,
    siteLimit: 3,
    features: [
      '3 active websites with live preview URLs',
      '15 AI website & copy generations / month',
      'Visual block editor & Monaco code view',
      'Complete HTML/CSS/React ZIP export',
    ],
  },
  pro: {
    name: 'Pro Studio',
    audience: 'For product teams and growing studios',
    monthlyUsd: 29,
    annualUsd: 24,
    monthlyAiLimit: 200,
    siteLimit: 25,
    features: [
      '25 websites with priority publishing',
      '200 AI generations & assistant edits / month',
      'Visitor analytics & SEO audit suite',
      'Team collaboration up to 10 seats',
    ],
  },
  enterprise: {
    name: 'Scale',
    audience: 'For agencies and multi-brand organizations',
    monthlyUsd: 99,
    annualUsd: 79,
    monthlyAiLimit: 2000,
    siteLimit: 200,
    features: [
      '200 websites with version history',
      '2,000 AI generations & priority model routing',
      'Unlimited team collaborators & role controls',
      'Dedicated support & custom export pipelines',
    ],
  },
};

export interface FutureModuleSpec {
  number: number;
  title: string;
  summary: string;
  targetRelease: string;
  extensionHook: string;
}

export const FUTURE_MODULES: FutureModuleSpec[] = [
  { number: 19, title: 'Voice-to-Website', summary: 'Dictate website requirements via live speech transcription directly into the Prompt Generator.', targetRelease: 'Release 2.0', extensionHook: 'prompt-input-adapter' },
  { number: 20, title: 'Screenshot-to-Website', summary: 'Upload wireframes or visual references and convert layout hierarchy into editable section blocks.', targetRelease: 'Release 2.0', extensionHook: 'multimodal-vision-importer' },
  { number: 21, title: 'Website Redesign AI', summary: 'Analyze an existing site structure and restyle typography, palette, and layout density automatically.', targetRelease: 'Release 2.0', extensionHook: 'theme-reconstructor' },
  { number: 22, title: 'Multi-language AI', summary: 'Translate multi-page websites into localized editions with route-level hreflang metadata.', targetRelease: 'Release 2.1', extensionHook: 'page-localization-pipeline' },
  { number: 23, title: 'AI Code Debugger', summary: 'Inspect custom HTML/CSS/React code in Monaco and resolve layout or syntax issues automatically.', targetRelease: 'Release 2.1', extensionHook: 'monaco-diagnostic-provider' },
  { number: 24, title: 'AI Logo Generator', summary: 'Generate cohesive brand wordmarks and SVG vector emblems matched to site color tokens.', targetRelease: 'Release 2.1', extensionHook: 'brand-asset-generator' },
  { number: 25, title: 'E-commerce Builder', summary: 'Add product catalogs, cart state, and checkout blocks natively to the component palette.', targetRelease: 'Release 2.2', extensionHook: 'commerce-section-registry' },
  { number: 26, title: 'AI SEO Writer', summary: 'Generate long-form editorial articles and structured schema markup for organic growth.', targetRelease: 'Release 2.2', extensionHook: 'seo-content-engine' },
  { number: 27, title: 'Website Version Control', summary: 'Visual diffing, branching, and instant one-click rollbacks across published site snapshots.', targetRelease: 'Release 2.3', extensionHook: 'version-diff-engine' },
  { number: 28, title: 'AI Accessibility Checker', summary: 'Automated WCAG AA contrast, heading order, and ARIA attribute audits inside the Visual Studio.', targetRelease: 'Release 2.3', extensionHook: 'a11y-inspector-plugin' },
];
