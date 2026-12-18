import type { TemplateItem } from '../types/builder.ts';

export const STARTER_TEMPLATES: TemplateItem[] = [
  {
    id: 'tpl_nebula_saas',
    name: 'Nebula Telemetry',
    category: 'SaaS',
    description: 'Enterprise observability platform landing page with live metrics strip, pricing matrix, and dark glass surfaces.',
    thumbnailUrl: '/src/assets/images/template_saas_analytics_1797571514110.jpg',
    featured: true,
    theme: {
      primaryColor: '#6366f1',
      accentColor: '#8b5cf6',
      backgroundColor: '#070912',
      surfaceColor: '#0f1629',
      textColor: '#f8fafc',
      mutedColor: '#94a3b8',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Manrope',
      borderRadius: 'rounded',
    },
    pages: [
      {
        title: 'Home',
        path: '/',
        seoTitle: 'Nebula Telemetry — Distributed Cloud Observability',
        seoDescription: 'Trace every microservice request across clusters in milliseconds.',
        sections: [
          {
            type: 'navbar',
            label: 'Top Navigation',
            props: {
              brand: 'Nebula Telemetry',
              ctaText: 'Book Demo',
              ctaHref: '#contact',
              links: [
                { label: 'Platform', href: '#features' },
                { label: 'Pricing', href: '#pricing' },
                { label: 'FAQ', href: '#faq' },
                { label: 'Contact', href: '#contact' },
              ],
            },
          },
          {
            type: 'hero',
            label: 'Hero Section',
            props: {
              kicker: 'Cloud Observability',
              headline: 'Pinpoint production latency before customers feel it',
              subheadline: 'Unified traces, structured logs, and anomaly alerts across Kubernetes and serverless workloads.',
              primaryCta: 'Start Free Trial',
              secondaryCta: 'Explore Architecture',
              imageUrl: '/src/assets/images/template_saas_analytics_1797571514110.jpg',
            },
          },
          {
            type: 'metrics',
            label: 'Performance Metrics',
            props: {
              items: [
                { value: '1.8M', label: 'Events ingested per second' },
                { value: '99.99%', label: 'Query SLA availability' },
                { value: '11ms', label: 'P95 trace lookup speed' },
                { value: '64%', label: 'Lower log storage overhead' },
              ],
            },
          },
          {
            type: 'features',
            label: 'Capabilities Grid',
            props: {
              kicker: 'Capabilities',
              title: 'Built for high-throughput engineering teams',
              subtitle: 'Zero sampling blind spots with instant correlation from API edge to database query.',
              items: [
                { title: 'Distributed Flamegraphs', description: 'Inspect cross-service spans with exact SQL query timing and payload metadata.' },
                { title: 'Automated Regression Alerts', description: 'Detect p99 latency spikes immediately after deployments and route to Slack or PagerDuty.' },
                { title: 'OpenTelemetry Native', description: 'Drop-in ingestion for OTLP collectors without proprietary vendor lock-in.' },
              ],
            },
          },
          {
            type: 'pricing',
            label: 'Pricing Tiers',
            props: {
              kicker: 'Pricing',
              title: 'Predictable ingestion pricing',
              subtitle: 'Scale telemetry volume without surprise per-seat penalties.',
              tiers: [
                { name: 'Developer', price: '$0', description: 'For side projects and staging clusters', cta: 'Start Free', features: ['50 GB monthly ingestion', '7-day retention', '3 team members'] },
                { name: 'Growth', price: '$79/mo', description: 'For production SaaS teams', cta: 'Start Trial', features: ['500 GB monthly ingestion', '30-day retention', 'Unlimited seats'] },
                { name: 'Enterprise', price: 'Custom', description: 'Dedicated VPC & compliance', cta: 'Contact Sales', features: ['Multi-region clusters', '365-day retention', 'SOC2 & SAML SSO'] },
              ],
            },
          },
          {
            type: 'faq',
            label: 'FAQ Accordion',
            props: {
              title: 'Common Questions',
              items: [
                { q: 'How quickly can we instrument an existing Node or Go service?', a: 'Point your existing OpenTelemetry SDK exporter to our regional endpoint in under five minutes.' },
                { q: 'Do you charge extra per dashboard or alert rule?', a: 'No. Every plan includes unlimited dashboards, team viewers, and alert routing.' },
              ],
            },
          },
          {
            type: 'contact',
            label: 'Contact Section',
            props: {
              title: 'Schedule an engineering walkthrough',
              subtitle: 'Share your cluster scale and our solutions engineers will configure a sandbox.',
              submitLabel: 'Request Walkthrough',
            },
          },
          {
            type: 'footer',
            label: 'Footer',
            props: {
              copyright: '© 2026 Nebula Telemetry Inc.',
              links: [
                { label: 'Privacy', href: '#privacy' },
                { label: 'Terms', href: '#terms' },
                { label: 'Status', href: '#status' },
              ],
            },
          },
        ],
      },
      {
        title: 'About',
        path: '/about',
        seoTitle: 'About Nebula Telemetry',
        seoDescription: 'Meet the distributed systems engineers behind Nebula Telemetry.',
        sections: [
          {
            type: 'navbar',
            label: 'Top Navigation',
            props: { brand: 'Nebula Telemetry', ctaText: 'Book Demo', ctaHref: '#contact' },
          },
          {
            type: 'hero',
            label: 'About Hero',
            props: {
              kicker: 'Our Mission',
              headline: 'Clarity for complex distributed software',
              subheadline: 'Founded by infrastructure engineers who were tired of debugging production outages across five disconnected tools.',
              primaryCta: 'Read Architecture',
              imageUrl: '/src/assets/images/hero_auraforge_studio_1797571514461.jpg',
            },
          },
          {
            type: 'footer',
            label: 'Footer',
            props: { copyright: '© 2026 Nebula Telemetry Inc.', links: [] },
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_monolith_agency',
    name: 'Monolith Architecture',
    category: 'Agency',
    description: 'Editorial architectural and digital product studio portfolio with bold typography and asymmetric project showcase.',
    thumbnailUrl: '/src/assets/images/template_agency_portfolio_1797571515404.jpg',
    featured: true,
    theme: {
      primaryColor: '#eab308',
      accentColor: '#f59e0b',
      backgroundColor: '#0b0c10',
      surfaceColor: '#14171f',
      textColor: '#f8fafc',
      mutedColor: '#a1a1aa',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Manrope',
      borderRadius: 'sharp',
    },
    pages: [
      {
        title: 'Home',
        path: '/',
        seoTitle: 'Monolith Architecture — Spatial & Digital Design Studio',
        seoDescription: 'We design enduring physical spaces and digital flagships.',
        sections: [
          {
            type: 'navbar',
            label: 'Navigation',
            props: {
              brand: 'Monolith Studio',
              ctaText: 'Start a Project',
              ctaHref: '#contact',
              links: [
                { label: 'Practice', href: '#features' },
                { label: 'Selected Work', href: '#showcase' },
                { label: 'Inquire', href: '#contact' },
              ],
            },
          },
          {
            type: 'hero',
            label: 'Hero',
            props: {
              kicker: 'Zurich · Kyoto · New York',
              headline: 'Spatial discipline translated into digital flagships',
              subheadline: 'A multidisciplinary studio crafting architectural interiors, cultural pavilions, and bespoke web experiences.',
              primaryCta: 'Commission a Project',
              secondaryCta: 'View Monographs',
              imageUrl: '/src/assets/images/template_agency_portfolio_1797571515404.jpg',
            },
          },
          {
            type: 'features',
            label: 'Disciplines',
            props: {
              kicker: 'Practice Areas',
              title: 'Three integrated studio disciplines',
              subtitle: 'Every commission pairs material rigor with calm, functional clarity.',
              items: [
                { title: 'Architectural Direction', description: 'Commercial pavilions, galleries, and acoustic workspaces shaped by natural light.' },
                { title: 'Brand Architecture', description: 'Editorial identity systems, typographic standards, and physical signage.' },
                { title: 'Interactive Flagships', description: 'High-craft digital showrooms and archival web experiences.' },
              ],
            },
          },
          {
            type: 'testimonials',
            label: 'Client Voices',
            props: {
              title: 'Client Perspectives',
              items: [
                { quote: 'Monolith transformed our Milan showroom and online archive into one seamless spatial story.', author: 'Elena Rossi', role: 'Creative Director, Fonderia' },
                { quote: 'Their restraint and attention to proportion elevated every touchpoint of our launch.', author: 'Marcus Vance', role: 'Principal, Vance Partners' },
              ],
            },
          },
          {
            type: 'contact',
            label: 'Inquiry Form',
            props: { title: 'Discuss a 2026 commission', subtitle: 'Tell us about your timeline, location, and architectural goals.', submitLabel: 'Send Inquiry' },
          },
          {
            type: 'footer',
            label: 'Footer',
            props: { copyright: '© 2026 Monolith Studio AG', links: [{ label: 'Press', href: '#press' }, { label: 'Instagram', href: '#ig' }] },
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_kinetix_hardware',
    name: 'Kinetix Core',
    category: 'AI & Hardware',
    description: 'Precision edge-AI hardware product launch template with technical specs, benchmarks, and pre-order inquiry.',
    thumbnailUrl: '/src/assets/images/template_ai_product_1797571515714.jpg',
    featured: true,
    theme: {
      primaryColor: '#3b82f6',
      accentColor: '#6366f1',
      backgroundColor: '#06080f',
      surfaceColor: '#101522',
      textColor: '#f8fafc',
      mutedColor: '#94a3b8',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Manrope',
      borderRadius: 'rounded',
    },
    pages: [
      {
        title: 'Home',
        path: '/',
        seoTitle: 'Kinetix Core — Edge Neural Compute Module',
        seoDescription: 'Run deterministic multimodal inference directly on industrial edge hardware.',
        sections: [
          {
            type: 'navbar',
            label: 'Header',
            props: { brand: 'Kinetix Core', ctaText: 'Order Dev Kit', ctaHref: '#contact' },
          },
          {
            type: 'hero',
            label: 'Product Hero',
            props: {
              kicker: 'Edge Neural Silicon',
              headline: 'Sub-millisecond vision inference in 12 watts',
              subheadline: 'Machined anodized aluminum compute module engineered for robotics, inspection lines, and autonomous fleets.',
              primaryCta: 'Reserve Dev Kit',
              secondaryCta: 'Read Datasheet',
              imageUrl: '/src/assets/images/template_ai_product_1797571515714.jpg',
            },
          },
          {
            type: 'metrics',
            label: 'Hardware Specs',
            props: {
              items: [
                { value: '180 TOPS', label: 'INT8 sparse neural throughput' },
                { value: '12W', label: 'Sustained thermal envelope' },
                { value: '0.4ms', label: 'Sensor-to-actuator latency' },
                { value: '-40°C', label: 'Industrial operating rating' },
              ],
            },
          },
          {
            type: 'features',
            label: 'Engineering Highlights',
            props: {
              title: 'Engineered for zero-cloud reliability',
              items: [
                { title: 'Deterministic Memory Bus', description: 'Zero-copy DMA pipelines feed MIPI CSI-2 cameras directly into tensor cores.' },
                { title: 'CNC Thermal Chassis', description: 'Passive finless heat dissipation sealed to IP67 dust and moisture specs.' },
                { title: 'One-Command Deployment', description: 'Package ONNX or PyTorch graphs into signed OTA firmware images.' },
              ],
            },
          },
          {
            type: 'cta',
            label: 'Call to Action',
            props: { title: 'Evaluate Kinetix Core in your lab', subtitle: 'Developer kits ship worldwide in 5 business days with full SDK access.', ctaText: 'Request Evaluation Unit' },
          },
          {
            type: 'contact',
            label: 'Order Inquiry',
            props: { title: 'Hardware Allocation Request', submitLabel: 'Submit Request' },
          },
          {
            type: 'footer',
            label: 'Footer',
            props: { copyright: '© 2026 Kinetix Silicon Systems', links: [] },
          },
        ],
      },
    ],
  },
  {
    id: 'tpl_atelier_noir',
    name: 'Atelier Nocturne',
    category: 'Hospitality',
    description: 'Atmospheric fine-dining restaurant and tasting menu reservation website with editorial photography.',
    thumbnailUrl: '/src/assets/images/template_culinary_atelier_1797571518834.jpg',
    featured: false,
    theme: {
      primaryColor: '#d97706',
      accentColor: '#f59e0b',
      backgroundColor: '#0c0a09',
      surfaceColor: '#1c1917',
      textColor: '#fafaf9',
      mutedColor: '#a8a29e',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Manrope',
      borderRadius: 'soft',
    },
    pages: [
      {
        title: 'Home',
        path: '/',
        seoTitle: 'Atelier Nocturne — Seasonal Tasting Room',
        seoDescription: 'Twelve-course wood-fired seasonal tasting menu in Copenhagen.',
        sections: [
          { type: 'navbar', label: 'Header', props: { brand: 'Atelier Nocturne', ctaText: 'Reserve Table', ctaHref: '#contact' } },
          {
            type: 'hero',
            label: 'Hero',
            props: {
              kicker: 'Autumn / Winter Menu',
              headline: 'Open-hearth Nordic ingredients, served at dusk',
              subheadline: 'An intimate 24-seat tasting room celebrating coastal foraging, aged grains, and cellar pairings.',
              primaryCta: 'Book a Seating',
              imageUrl: '/src/assets/images/template_culinary_atelier_1797571518834.jpg',
            },
          },
          {
            type: 'features',
            label: 'Tasting Experiences',
            props: {
              title: 'Evening Seatings',
              items: [
                { title: '12-Course Chef Counter', description: 'Front-row seating overlooking the birch-fired hearth with curated cellar pairings.' },
                { title: 'Private Cellar Table', description: 'Dedicated sommelier service for groups of 6 to 10 guests.' },
                { title: 'Botanical Non-Alcoholic Flight', description: 'House-fermented teas, infusions, and wild berry reductions.' },
              ],
            },
          },
          { type: 'contact', label: 'Reservations', props: { title: 'Request a Reservation', submitLabel: 'Request Table' } },
          { type: 'footer', label: 'Footer', props: { copyright: '© 2026 Atelier Nocturne', links: [] } },
        ],
      },
    ],
  },
  {
    id: 'tpl_aether_studio',
    name: 'Aether Creative AI',
    category: 'Startup',
    description: 'Modern dark product launch site for creative technology startups with clear value proposition and waitlist capture.',
    thumbnailUrl: '/src/assets/images/hero_auraforge_studio_1797571514461.jpg',
    featured: false,
    theme: {
      primaryColor: '#8b5cf6',
      accentColor: '#6366f1',
      backgroundColor: '#070912',
      surfaceColor: '#0e1324',
      textColor: '#f8fafc',
      mutedColor: '#94a3b8',
      fontDisplay: 'Plus Jakarta Sans',
      fontBody: 'Manrope',
      borderRadius: 'rounded',
    },
    pages: [
      {
        title: 'Home',
        path: '/',
        seoTitle: 'Aether Creative — Collaborative Motion Engine',
        seoDescription: 'Browser-native timeline and real-time render pipeline for design teams.',
        sections: [
          { type: 'navbar', label: 'Navbar', props: { brand: 'Aether', ctaText: 'Join Waitlist', ctaHref: '#contact' } },
          {
            type: 'hero',
            label: 'Hero',
            props: {
              kicker: 'Collaborative Motion',
              headline: 'Ship interactive brand motion at 120 frames per second',
              subheadline: 'Designers and engineers collaborate on the same timeline and export zero-bloat WebGL components.',
              primaryCta: 'Request Early Access',
              imageUrl: '/src/assets/images/hero_auraforge_studio_1797571514461.jpg',
            },
          },
          { type: 'contact', label: 'Waitlist', props: { title: 'Get Early Access', submitLabel: 'Join Waitlist' } },
          { type: 'footer', label: 'Footer', props: { copyright: '© 2026 Aether Labs', links: [] } },
        ],
      },
    ],
  },
];
