import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

interface PagesContext {
  request: Request;
  env: {
    GEMINI_API_KEY?: string;
  };
  params: {
    action?: string;
  };
}

const ALLOWED_TEXT_MODELS = new Set([
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
]);

function resolveModel(requested?: unknown): string {
  if (typeof requested === "string" && ALLOWED_TEXT_MODELS.has(requested)) {
    return requested;
  }
  return "gemini-4-hydrogen";
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function generateStructuredJson<T>(
  apiKey: string,
  prompt: string,
  responseSchema: Record<string, unknown>,
  requestedModel?: unknown
): Promise<T> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const model = resolveModel(requestedModel);
  const maxRetries = 2;
  let attempt = 0;
  let delayMs = 900;

  while (true) {
    try {
      const config: Record<string, unknown> = {
        responseMimeType: "application/json",
        responseSchema,
      };

      if (model === "gemini-4-hydrogen") {
        config.thinkingConfig = {
          thinkingLevel: ThinkingLevel.LOW,
        };
      }

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config,
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        throw new Error("Model returned an empty response.");
      }

      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      return JSON.parse(cleaned) as T;
    } catch (err: unknown) {
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: number }).status)
          : 0;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable =
        [429, 500, 502, 503, 504].includes(status) ||
        /429|503|502|504|overloaded|temporarily/i.test(msg);

      if (!retryable || attempt >= maxRetries) {
        throw err;
      }

      await new Promise((resolve) => setTimeout(resolve, delayMs));
      delayMs *= 2;
      attempt++;
    }
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const apiKey = (context.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            "GEMINI_API_KEY is not configured in Cloudflare Pages Environment Variables.",
        },
        400
      );
    }

    const action = context.params.action || "";
    const body = (await context.request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (action === "titles") {
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      if (!topic) {
        return jsonResponse({ error: "Topic is required." }, 400);
      }

      const prompt = `You are the lead editor for dailyscatter.co.za, a warm, relatable, everyday-friendly publication.
Generate 5 distinct, curiosity-driven blog post titles based on this brief:
- Topic: ${topic}
- Category: ${body.niche || "Lifestyle & Everyday Hacks"}
- Format: ${body.articleType || "How-To Guide"}
- Tone of Voice: ${body.tone || "Practical & No-Nonsense"}
- Target Audience: ${body.audience || "Everyday South Africans"}
- Target Region: ${body.location || "South Africa - National"}
- Local Flavor: ${body.localFlavor || "Balanced SA Context"}
- Extra Notes: ${body.extraNotes || "None"}

Rules:
- Keep vocabulary simple, natural, and conversational with zero academic buzzwords or misleading clickbait.
- Make each of the 5 titles use a clearly different angle.
- Keep titles punchy (45-68 characters ideal).`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          titles: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                angleTag: { type: Type.STRING },
                whyItHooks: { type: Type.STRING },
              },
              required: ["headline", "angleTag", "whyItHooks"],
            },
          },
        },
        required: ["titles"],
      };

      const result = await generateStructuredJson<{
        titles: Array<{ headline: string; angleTag: string; whyItHooks: string }>;
      }>(apiKey, prompt, schema, body.model);

      return jsonResponse({ titles: (result.titles || []).slice(0, 5) });
    }

    if (action === "outline") {
      const workingTitle =
        typeof body.workingTitle === "string" ? body.workingTitle.trim() : "";
      if (!workingTitle) {
        return jsonResponse({ error: "Working title is required." }, 400);
      }

      const safeWords = Number(body.targetWords) || 1000;
      const safeSections = Number(body.sectionCount) || 5;

      const prompt = `Create a structured, reader-friendly blog outline for dailyscatter.co.za.
- Approved Title: ${workingTitle}
- Topic Brief: ${body.topic || workingTitle}
- Category: ${body.niche || "Lifestyle & Everyday Hacks"}
- Format: ${body.articleType || "How-To Guide"}
- Editorial Structure Blueprint: ${body.outlineRules || "Clear actionable H2 sections"}
- Tone of Voice: ${body.tone || "Practical & No-Nonsense"}
- Target Audience: ${body.audience || "Everyday South Africans"}
- Target Region: ${body.location || "South Africa - National"} (${
        body.localFlavor || "Balanced SA Context"
      })
- Target Word Count: ${safeWords} words -> Generate EXACTLY ${safeSections} H2 sections with 2 to 4 concrete sub-points per section so the final post hits ${safeWords} words naturally.
- Extra Notes: ${body.extraNotes || "None"}`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          hook: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                h2: { type: Type.STRING },
                points: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["h2", "points"],
            },
          },
          conclusion: { type: Type.STRING },
        },
        required: ["hook", "sections", "conclusion"],
      };

      const result = await generateStructuredJson(
        apiKey,
        prompt,
        schema,
        body.model
      );
      return jsonResponse(result);
    }

    if (action === "article") {
      const outline = (body.outline || {}) as {
        hook?: string;
        conclusion?: string;
        sections?: Array<{ h2: string; points?: string[] }>;
      };
      const sections = Array.isArray(outline.sections) ? outline.sections : [];
      if (!sections.length) {
        return jsonResponse({ error: "Outline sections are required." }, 400);
      }

      const words = Number(body.targetWords) || 1000;
      const minAcceptable = Math.round(words * 0.85);
      const maxAcceptable = Math.round(words * 1.15);
      const sectionBudget = Math.max(
        120,
        Math.round((words * 0.8) / Math.max(1, sections.length))
      );

      const outlineFormatted = [
        `Opening Hook: ${outline.hook || ""}`,
        ...sections.map(
          (s, i) =>
            `H2 #${i + 1}: ${s.h2}\n  - ${(s.points || []).join("\n  - ")}`
        ),
        `Conclusion Takeaway: ${outline.conclusion || ""}`,
      ].join("\n\n");

      const prompt = `Write the complete blog article for dailyscatter.co.za in clean Markdown.

BRIEF & AUDIENCE:
- Headline (use as # H1 at top): ${body.selectedTitle}
- Category: ${body.niche}
- Format: ${body.articleType}
- Editorial Structure & Voice Rules: ${body.writingRules || ""}
- Tone of Voice: ${body.tone}
- Target Audience: ${body.audience}
- Target Region: ${body.location} | Local Flavor: ${body.localFlavor}
- Jargon Strictness: ${body.jargonFilter}
- Extra Notes: ${body.extraNotes || "None"}

STRICT WORD-COUNT BUDGET:
- Target Total Length: ${words} words (MUST stay between ${minAcceptable} and ${maxAcceptable} words).
- Intro: ~90-120 words.
- Each of the ${sections.length} H2 sections: ~${sectionBudget} words with concrete everyday examples.
- Conclusion: ~80-110 words.

WRITING STYLE:
- Keep paragraphs short (2-4 sentences max).
- Use simple, everyday vocabulary. Explain any technical term in plain English.
- Include at least one > blockquote callout tip.
- BANNED AI CLICHES: Never use "delve", "tapestry", "landscape", "paramount", "unlock the power of", "game-changer", "in today's fast-paced world", "moreover", "furthermore", or "in conclusion".

APPROVED OUTLINE TO FOLLOW:
${outlineFormatted}`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          articleMarkdown: { type: Type.STRING },
        },
        required: ["articleMarkdown"],
      };

      const result = await generateStructuredJson<{ articleMarkdown: string }>(
        apiKey,
        prompt,
        schema,
        body.model
      );

      let md = (result.articleMarkdown || "").trim();
      const countWords = (text: string) => {
        const cleaned = text.replace(/[#>*_`~-]+/g, " ").trim();
        return cleaned ? cleaned.split(/\s+/).length : 0;
      };

      const initialCount = countWords(md);
      if (
        initialCount > 0 &&
        (initialCount < Math.round(words * 0.8) ||
          initialCount > Math.round(words * 1.22))
      ) {
        const direction = initialCount < words ? "expand" : "tighten";
        const calibratePrompt =
          direction === "expand"
            ? `Expand each H2 section with realistic everyday examples so this Markdown article lands between ${minAcceptable} and ${maxAcceptable} words without fluff or AI cliches:\n\n${md}`
            : `Tighten repetition so this Markdown article lands between ${minAcceptable} and ${maxAcceptable} words while keeping every H2 section and key tip intact:\n\n${md}`;

        const calibrated = await generateStructuredJson<{
          articleMarkdown: string;
        }>(apiKey, calibratePrompt, schema, body.model);
        if (calibrated.articleMarkdown?.trim()) {
          md = calibrated.articleMarkdown.trim();
        }
      }

      return jsonResponse({ articleMarkdown: md });
    }

    if (action === "adjust-length") {
      const articleMarkdown =
        typeof body.articleMarkdown === "string" ? body.articleMarkdown : "";
      if (!articleMarkdown) {
        return jsonResponse({ error: "Article Markdown is required." }, 400);
      }

      const words = Number(body.currentWords) || 800;
      const isExpand = body.mode === "expand";
      const goalWords = isExpand ? words + 300 : Math.max(350, words - 250);

      const prompt = isExpand
        ? `Expand this dailyscatter.co.za Markdown blog post from ${words} words to ~${goalWords} words with concrete everyday examples, keeping 2-4 sentence paragraphs and zero AI cliches:\n\n${articleMarkdown}`
        : `Tighten this dailyscatter.co.za Markdown blog post from ${words} words down to ~${goalWords} words by trimming repetition while keeping every H2 and key insight:\n\n${articleMarkdown}`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          articleMarkdown: { type: Type.STRING },
        },
        required: ["articleMarkdown"],
      };

      const result = await generateStructuredJson<{ articleMarkdown: string }>(
        apiKey,
        prompt,
        schema,
        body.model
      );
      return jsonResponse({
        articleMarkdown: (result.articleMarkdown || "").trim(),
      });
    }

    if (action === "seo") {
      const articleMarkdown =
        typeof body.articleMarkdown === "string" ? body.articleMarkdown : "";
      if (!articleMarkdown) {
        return jsonResponse({ error: "Article draft is required." }, 400);
      }

      const prompt = `Generate a complete WordPress SEO and Image Metadata publishing pack for this dailyscatter.co.za article.
- Title: ${body.selectedTitle}
- Category: ${body.niche}
- Audience: ${body.audience}
- Region: ${body.location}
- Article Excerpt: ${articleMarkdown.slice(0, 2800)}

Requirements:
- focusKeyphrase: Natural 2-4 word search phrase.
- secondaryKeywords: 5 related long-tail search phrases.
- slug: Clean lowercase hyphenated URL slug.
- metaTitle: Compelling SEO title strictly <= 60 characters.
- metaDescription: Curiosity-driven summary strictly <= 155 characters.
- featuredImageAlt: Descriptive alt text including focus keyphrase.
- featuredImagePrompt: Detailed photography/illustration prompt for a warm, realistic 16:9 editorial hero image.
- inArticleImages: Array of 2 or 3 visual ideas (each with placementHint, visualIdea, and altText).
- socialCaption: Engaging social teaser caption with 3 hashtags.`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          focusKeyphrase: { type: Type.STRING },
          secondaryKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          slug: { type: Type.STRING },
          metaTitle: { type: Type.STRING },
          metaDescription: { type: Type.STRING },
          featuredImageAlt: { type: Type.STRING },
          featuredImagePrompt: { type: Type.STRING },
          inArticleImages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                placementHint: { type: Type.STRING },
                visualIdea: { type: Type.STRING },
                altText: { type: Type.STRING },
              },
              required: ["placementHint", "visualIdea", "altText"],
            },
          },
          socialCaption: { type: Type.STRING },
        },
        required: [
          "focusKeyphrase",
          "secondaryKeywords",
          "slug",
          "metaTitle",
          "metaDescription",
          "featuredImageAlt",
          "featuredImagePrompt",
          "inArticleImages",
          "socialCaption",
        ],
      };

      const result = await generateStructuredJson(
        apiKey,
        prompt,
        schema,
        body.model
      );
      return jsonResponse(result);
    }

    if (action === "keywords") {
      const seed = typeof body.seed === "string" ? body.seed.trim() : "";
      if (!seed) {
        return jsonResponse({ error: "Seed topic is required." }, 400);
      }

      const prompt = `You are an SEO keyword strategist for dailyscatter.co.za.
Research 8 high-opportunity, everyday-friendly blog keyword ideas around:
- Seed Topic: "${seed}"
- Target Market: ${body.region || "South Africa (.co.za)"}

Return 8 distinct keyword opportunities with realistic search intent (one of: How-To, Informational, Listicle, Commercial), estimated monthly search volume label (e.g., "1.4K / mo"), keyword difficulty score (1-100, favoring low-to-medium competition <= 45), a catchy blog headline idea, and a 1-sentence editorial angle.`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          keywords: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                keyword: { type: Type.STRING },
                intent: { type: Type.STRING },
                monthlyVolume: { type: Type.STRING },
                difficulty: { type: Type.INTEGER },
                suggestedTitle: { type: Type.STRING },
                angle: { type: Type.STRING },
              },
              required: [
                "keyword",
                "intent",
                "monthlyVolume",
                "difficulty",
                "suggestedTitle",
                "angle",
              ],
            },
          },
        },
        required: ["keywords"],
      };

      const result = await generateStructuredJson(
        apiKey,
        prompt,
        schema,
        body.model
      );
      return jsonResponse(result);
    }

    if (action === "calendar-fill") {
      const prompt = `Suggest 4 high-engagement, everyday-friendly blog post ideas for dailyscatter.co.za for ${
        body.monthLabel || "this month"
      }.
Mix South African practical how-tos, everyday lifestyle hacks, and simple tech/productivity guides.`;

      const schema = {
        type: Type.OBJECT,
        properties: {
          posts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                keyword: { type: Type.STRING },
                category: { type: Type.STRING },
              },
              required: ["title", "keyword", "category"],
            },
          },
        },
        required: ["posts"],
      };

      const result = await generateStructuredJson(
        apiKey,
        prompt,
        schema,
        body.model
      );
      return jsonResponse(result);
    }

    return jsonResponse({ error: `Unknown Gemini route: ${action}` }, 404);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Gemini request failed.";
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: number }).status) || 500
        : 500;
    return jsonResponse(
      { error: message },
      status >= 400 && status < 600 ? status : 500
    );
  }
}
