import { GoogleGenAI } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY')) {
    return { status: 503, message: msg };
  }
  if (msg.includes('free tier is not available') || msg.includes('set up billing')) {
    return {
      status: 403,
      message:
        'Gemini API free tier is not available for this project. Please select a billing-enabled API key in Settings > Secrets or enable billing at https://aistudio.google.com/billing.',
    };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid')) {
    return {
      status: 400,
      message: 'Gemini API key is invalid. Please check or select a valid key in Settings > Secrets.',
    };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: `Gemini API permission denied: ${msg}`,
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI generation quota limit reached. Please try again shortly or upgrade your key.' };
  }
  return { status: 500, message: `AI generation failed: ${msg}` };
}

const SECTION_SCHEMA = {
  type: 'object',
  properties: {
    type: {
      type: 'string',
      description: 'One of: navbar, hero, metrics, features, showcase, pricing, testimonials, faq, cta, contact, footer',
    },
    label: { type: 'string', description: 'Short human-readable section label' },
    props: {
      type: 'object',
      properties: {
        brand: { type: 'string' },
        kicker: { type: 'string' },
        headline: { type: 'string' },
        subheadline: { type: 'string' },
        title: { type: 'string' },
        subtitle: { type: 'string' },
        description: { type: 'string' },
        primaryCta: { type: 'string' },
        secondaryCta: { type: 'string' },
        ctaText: { type: 'string' },
        copyright: { type: 'string' },
        submitLabel: { type: 'string' },
        links: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              href: { type: 'string' },
            },
            required: ['label', 'href'],
          },
        },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
              value: { type: 'string' },
              label: { type: 'string' },
              q: { type: 'string' },
              a: { type: 'string' },
              quote: { type: 'string' },
              author: { type: 'string' },
              role: { type: 'string' },
            },
          },
        },
        tiers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              price: { type: 'string' },
              description: { type: 'string' },
              cta: { type: 'string' },
              features: { type: 'array', items: { type: 'string' } },
            },
            required: ['name', 'price', 'description', 'cta', 'features'],
          },
        },
      },
    },
  },
  required: ['type', 'label', 'props'],
};

export interface GenerateWebsiteInput {
  prompt: string;
  brandName?: string;
  industry?: string;
  styleTone?: string;
  pageCount?: number;
}

export async function generateWebsiteWithGemini(input: GenerateWebsiteInput) {
  const ai = getAiClient();
  const pageCount = Math.min(Math.max(Number(input.pageCount) || 2, 1), 4);

  const systemInstruction = `You are AuraForge's lead web architect and copywriter.
Design a cohesive, realistic, multi-page commercial website based on the user's brief.
Rules:
- Generate exactly ${pageCount} distinct pages (always include Home at "/" plus relevant pages like About, Pricing, Services, or Contact).
- Every page MUST begin with a "navbar" section and end with a "footer" section, with 4-6 well-paced content sections in between (e.g. hero, metrics, features, showcase, pricing, testimonials, faq, cta, contact).
- Write specific, domain-authentic copy—never placeholder "Lorem ipsum" or generic filler.
- Choose a cohesive, accessible high-contrast color palette matching the requested style tone.`;

  const userPrompt = `Build a complete ${pageCount}-page website for:
Prompt: ${input.prompt}
${input.brandName ? `Brand Name: ${input.brandName}` : ''}
${input.industry ? `Industry: ${input.industry}` : ''}
${input.styleTone ? `Visual Tone: ${input.styleTone}` : ''}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: userPrompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            industry: { type: 'string' },
            theme: {
              type: 'object',
              properties: {
                primaryColor: { type: 'string' },
                accentColor: { type: 'string' },
                backgroundColor: { type: 'string' },
                surfaceColor: { type: 'string' },
                textColor: { type: 'string' },
                mutedColor: { type: 'string' },
                fontDisplay: { type: 'string' },
                fontBody: { type: 'string' },
                borderRadius: { type: 'string' },
              },
              required: [
                'primaryColor',
                'accentColor',
                'backgroundColor',
                'surfaceColor',
                'textColor',
                'mutedColor',
                'fontDisplay',
                'fontBody',
                'borderRadius',
              ],
            },
            seo: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                keywords: { type: 'string' },
              },
              required: ['title', 'description'],
            },
            pages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  path: { type: 'string' },
                  seoTitle: { type: 'string' },
                  seoDescription: { type: 'string' },
                  sections: {
                    type: 'array',
                    items: SECTION_SCHEMA,
                  },
                },
                required: ['title', 'path', 'seoTitle', 'seoDescription', 'sections'],
              },
            },
          },
          required: ['name', 'description', 'industry', 'theme', 'seo', 'pages'],
        },
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new Error('Empty response returned from Gemini.');
    }
    return JSON.parse(text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function assistantEditWithGemini(input: {
  instruction: string;
  websiteName: string;
  pageTitle: string;
  sections: Array<{ id: string; type: string; label: string; locked: boolean; props: Record<string, any> }>;
  selectedSectionId?: string;
}) {
  const ai = getAiClient();

  const lockedIds = input.sections.filter((s) => s.locked).map((s) => s.id);
  const systemInstruction = `You are AuraForge's AI Design Assistant inside the Visual Studio.
Modify ONLY the sections relevant to the user's request while preserving existing content and structure everywhere else.
CRITICAL: Sections with locked=true (${lockedIds.join(', ') || 'none'}) MUST remain completely unchanged.
Return the complete updated array of sections (preserving each section's existing "id" whenever modifying an existing section, or using "new-1" for newly added sections) plus a concise summary of changes.`;

  const prompt = `Website: ${input.websiteName}
Page: ${input.pageTitle}
Selected Section ID: ${input.selectedSectionId || 'none'}
User Instruction: ${input.instruction}

Current Sections JSON:
${JSON.stringify(input.sections)}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  type: SECTION_SCHEMA.properties.type,
                  label: SECTION_SCHEMA.properties.label,
                  props: SECTION_SCHEMA.properties.props,
                },
                required: ['id', 'type', 'label', 'props'],
              },
            },
          },
          required: ['summary', 'sections'],
        },
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) throw new Error('Empty assistant response.');
    return JSON.parse(text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function optimizeSeoWithGemini(input: {
  websiteName: string;
  pageTitle: string;
  description: string;
  headings: string[];
}) {
  const ai = getAiClient();

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Optimize SEO metadata for website "${input.websiteName}", page "${input.pageTitle}".
Description: ${input.description}
Section headings: ${input.headings.join(' | ')}`,
      system_instruction:
        'Generate a compelling meta title (50-60 chars), meta description (140-158 chars), 5 comma-separated keywords, and 3 concrete SEO improvement tips.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            seoTitle: { type: 'string' },
            seoDescription: { type: 'string' },
            keywords: { type: 'string' },
            suggestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['seoTitle', 'seoDescription', 'keywords', 'suggestions'],
        },
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) throw new Error('Empty SEO response.');
    return JSON.parse(text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function generateCopyWithGemini(input: {
  sectionType: string;
  topic: string;
  tone: string;
}) {
  const ai = getAiClient();

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: `Write crisp, conversion-focused copy for a "${input.sectionType}" website section about: ${input.topic}. Tone: ${input.tone}.`,
      system_instruction: 'Return structured copy fields suitable for a website section block.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            kicker: { type: 'string' },
            headline: { type: 'string' },
            subheadline: { type: 'string' },
            primaryCta: { type: 'string' },
            secondaryCta: { type: 'string' },
          },
          required: ['headline', 'subheadline'],
        },
      },
    });

    const text = interaction.output_text?.trim();
    if (!text) throw new Error('Empty copy response.');
    return JSON.parse(text);
  } catch (err) {
    throw mapGeminiError(err);
  }
}
