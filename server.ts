import express, { Request, Response } from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_TEXT_MODELS = new Set([
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
]);

function resolveModel(requested?: string): string {
  if (requested && ALLOWED_TEXT_MODELS.has(requested)) {
    return requested;
  }
  return "gemini-4-hydrogen";
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function generateStructuredJson<T>(
  prompt: string,
  responseSchema: Record<string, unknown>,
  options: { model?: string; systemInstruction?: string; maxRetries?: number } = {}
): Promise<T> {
  const ai = getGeminiClient();
  const model = resolveModel(options.model);
  const maxRetries = options.maxRetries ?? 2;

  let attempt = 0;
  let delayMs = 900;

  while (true) {
    try {
      const config: Record<string, unknown> = {
        responseMimeType: "application/json",
        responseSchema,
      };

      if (options.systemInstruction) {
        config.systemInstruction = options.systemInstruction;
      }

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

function validatePublicHttpUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const parsed = new URL(withScheme);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Site URL must start with https:// or http://");
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    throw new Error("Private or local WordPress URLs are not permitted.");
  }
  return parsed;
}

function handleApiError(res: Response, err: unknown, fallback: string) {
  const message = err instanceof Error ? err.message : fallback;
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: number }).status) || 500
      : message.includes("GEMINI_API_KEY")
      ? 400
      : 500;
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // 1. Step 1 — Headline Candidates
  app.post("/api/gemini/titles", async (req: Request, res: Response) => {
    try {
      const {
        topic,
        niche,
        articleType,
        tone,
        audience,
        location,
        localFlavor,
        extraNotes,
        model,
      } = req.body ?? {};

      if (!topic || typeof topic !== "string" || !topic.trim()) {
        res.status(400).json({ error: "Topic is required." });
        return;
      }

      const prompt = `You are the lead editor for dailyscatter.co.za, a warm, relatable, everyday-friendly publication.
Generate 5 distinct, curiosity-driven blog post titles based on this brief:
- Topic: ${topic.trim()}
- Category: ${niche || "Lifestyle & Everyday Hacks"}
- Format: ${articleType || "How-To Guide"}
- Tone of Voice: ${tone || "Practical & No-Nonsense"}
- Target Audience: ${audience || "Everyday South Africans"}
- Target Region: ${location || "South Africa - National"}
- Local Flavor: ${localFlavor || "Balanced SA Context"}
- Extra Notes: ${extraNotes || "None"}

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
      }>(prompt, schema, { model });

      res.json({ titles: (result.titles || []).slice(0, 5) });
    } catch (err) {
      handleApiError(res, err, "Failed to generate titles.");
    }
  });

  // 2. Step 2 — Structured Outline
  app.post("/api/gemini/outline", async (req: Request, res: Response) => {
    try {
      const {
        workingTitle,
        topic,
        niche,
        articleType,
        outlineRules,
        tone,
        audience,
        location,
        localFlavor,
        targetWords,
        sectionCount,
        extraNotes,
        model,
      } = req.body ?? {};

      if (!workingTitle || typeof workingTitle !== "string") {
        res.status(400).json({ error: "Working title is required." });
        return;
      }

      const safeWords = Number(targetWords) || 1000;
      const safeSections = Number(sectionCount) || 5;

      const prompt = `Create a structured, reader-friendly blog outline for dailyscatter.co.za.
- Approved Title: ${workingTitle}
- Topic Brief: ${topic || workingTitle}
- Category: ${niche || "Lifestyle & Everyday Hacks"}
- Format: ${articleType || "How-To Guide"}
- Editorial Structure Blueprint: ${outlineRules || "Clear actionable H2 sections"}
- Tone of Voice: ${tone || "Practical & No-Nonsense"}
- Target Audience: ${audience || "Everyday South Africans"}
- Target Region: ${location || "South Africa - National"} (${localFlavor || "Balanced SA Context"})
- Target Word Count: ${safeWords} words -> Generate EXACTLY ${safeSections} H2 sections with 2 to 4 concrete sub-points per section so the final post hits ${safeWords} words naturally.
- Extra Notes: ${extraNotes || "None"}`;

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
                points: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["h2", "points"],
            },
          },
          conclusion: { type: Type.STRING },
        },
        required: ["hook", "sections", "conclusion"],
      };

      const result = await generateStructuredJson(prompt, schema, { model });
      res.json(result);
    } catch (err) {
      handleApiError(res, err, "Failed to generate outline.");
    }
  });

  // 3. Step 3 — Full Article Draft
  app.post("/api/gemini/article", async (req: Request, res: Response) => {
    try {
      const {
        selectedTitle,
        niche,
        articleType,
        writingRules,
        tone,
        audience,
        location,
        localFlavor,
        jargonFilter,
        extraNotes,
        targetWords,
        outline,
        model,
      } = req.body ?? {};

      const sections = Array.isArray(outline?.sections) ? outline.sections : [];
      if (!sections.length) {
        res.status(400).json({ error: "Outline sections are required." });
        return;
      }

      const words = Number(targetWords) || 1000;
      const minAcceptable = Math.round(words * 0.85);
      const maxAcceptable = Math.round(words * 1.15);
      const sectionBudget = Math.max(
        120,
        Math.round((words * 0.8) / Math.max(1, sections.length))
      );

      const outlineFormatted = [
        `Opening Hook: ${outline.hook || ""}`,
        ...sections.map(
          (s: { h2: string; points?: string[] }, i: number) =>
            `H2 #${i + 1}: ${s.h2}\n  - ${(s.points || []).join("\n  - ")}`
        ),
        `Conclusion Takeaway: ${outline.conclusion || ""}`,
      ].join("\n\n");

      const prompt = `Write the complete blog article for dailyscatter.co.za in clean Markdown.

BRIEF & AUDIENCE:
- Headline (use as # H1 at top): ${selectedTitle}
- Category: ${niche}
- Format: ${articleType}
- Editorial Structure & Voice Rules: ${writingRules || ""}
- Tone of Voice: ${tone}
- Target Audience: ${audience}
- Target Region: ${location} | Local Flavor: ${localFlavor}
- Jargon Strictness: ${jargonFilter}
- Extra Notes: ${extraNotes || "None"}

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
        prompt,
        schema,
        { model }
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
        }>(calibratePrompt, schema, { model });
        if (calibrated.articleMarkdown?.trim()) {
          md = calibrated.articleMarkdown.trim();
        }
      }

      res.json({ articleMarkdown: md });
    } catch (err) {
      handleApiError(res, err, "Failed to draft article.");
    }
  });

  // 4. Step 3 — Adjust Article Length
  app.post("/api/gemini/adjust-length", async (req: Request, res: Response) => {
    try {
      const { articleMarkdown, mode, currentWords, model } = req.body ?? {};
      if (!articleMarkdown || typeof articleMarkdown !== "string") {
        res.status(400).json({ error: "Article Markdown is required." });
        return;
      }

      const words = Number(currentWords) || 800;
      const isExpand = mode === "expand";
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
        prompt,
        schema,
        { model }
      );
      res.json({ articleMarkdown: (result.articleMarkdown || "").trim() });
    } catch (err) {
      handleApiError(res, err, "Failed to adjust article length.");
    }
  });

  // 5. Step 4 — SEO & Meta Pack
  app.post("/api/gemini/seo", async (req: Request, res: Response) => {
    try {
      const { selectedTitle, niche, audience, location, articleMarkdown, model } =
        req.body ?? {};
      if (!articleMarkdown || typeof articleMarkdown !== "string") {
        res.status(400).json({ error: "Article draft is required." });
        return;
      }

      const prompt = `Generate a complete WordPress SEO and Image Metadata publishing pack for this dailyscatter.co.za article.
- Title: ${selectedTitle}
- Category: ${niche}
- Audience: ${audience}
- Region: ${location}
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
          secondaryKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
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

      const result = await generateStructuredJson(prompt, schema, { model });
      res.json(result);
    } catch (err) {
      handleApiError(res, err, "Failed to generate SEO pack.");
    }
  });

  // 6. Keyword Planner — Research
  app.post("/api/gemini/keywords", async (req: Request, res: Response) => {
    try {
      const { seed, region, model } = req.body ?? {};
      if (!seed || typeof seed !== "string" || !seed.trim()) {
        res.status(400).json({ error: "Seed topic is required." });
        return;
      }

      const prompt = `You are an SEO keyword strategist for dailyscatter.co.za.
Research 8 high-opportunity, everyday-friendly blog keyword ideas around:
- Seed Topic: "${seed.trim()}"
- Target Market: ${region || "South Africa (.co.za)"}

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

      const result = await generateStructuredJson(prompt, schema, { model });
      res.json(result);
    } catch (err) {
      handleApiError(res, err, "Keyword research failed.");
    }
  });

  // 7. Calendar — AI Fill 4 Slots
  app.post("/api/gemini/calendar-fill", async (req: Request, res: Response) => {
    try {
      const { monthLabel, model } = req.body ?? {};
      const prompt = `Suggest 4 high-engagement, everyday-friendly blog post ideas for dailyscatter.co.za for ${
        monthLabel || "this month"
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

      const result = await generateStructuredJson(prompt, schema, { model });
      res.json(result);
    } catch (err) {
      handleApiError(res, err, "Failed to generate calendar ideas.");
    }
  });

  // 8. WordPress REST API Server Proxy (avoids browser CORS issues)
  app.post("/api/wordpress/test", async (req: Request, res: Response) => {
    try {
      const { siteUrl, username, appPassword } = req.body ?? {};
      if (!siteUrl || !username || !appPassword) {
        res
          .status(400)
          .json({ error: "Site URL, Username, and Application Password are required." });
        return;
      }
      const parsed = validatePublicHttpUrl(siteUrl);
      const base = parsed.origin + parsed.pathname.replace(/\/+$/, "");
      const authHeader =
        "Basic " + Buffer.from(`${username}:${appPassword}`).toString("base64");

      const wpRes = await fetch(`${base}/wp-json/wp/v2/users/me`, {
        method: "GET",
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
      });
      const data = (await wpRes.json().catch(() => ({}))) as Record<string, unknown>;
      if (!wpRes.ok) {
        const errMsg =
          data.code === "rest_not_logged_in"
            ? "WordPress did not receive your Basic Auth credentials (rest_not_logged_in). Check that .htaccess forwards HTTP_AUTHORIZATION and wp-config.php maps it to PHP_AUTH_USER."
            : String(data.message || `HTTP ${wpRes.status}`);
        res.status(wpRes.status).json({ error: errMsg });
        return;
      }
      res.json({ name: data.name || username, id: data.id });
    } catch (err) {
      handleApiError(res, err, "WordPress connection check failed.");
    }
  });

  app.post("/api/wordpress/publish", async (req: Request, res: Response) => {
    try {
      const {
        siteUrl,
        username,
        appPassword,
        status,
        title,
        content,
        slug,
        excerpt,
      } = req.body ?? {};
      if (!siteUrl || !username || !appPassword) {
        res
          .status(400)
          .json({ error: "WordPress credentials are incomplete." });
        return;
      }
      const parsed = validatePublicHttpUrl(siteUrl);
      const base = parsed.origin + parsed.pathname.replace(/\/+$/, "");
      const authHeader =
        "Basic " + Buffer.from(`${username}:${appPassword}`).toString("base64");

      const postPayload: Record<string, string> = {
        title: String(title || "Untitled Post"),
        content: String(content || ""),
        status: status === "publish" ? "publish" : "draft",
      };
      if (slug) postPayload.slug = String(slug);
      if (excerpt) postPayload.excerpt = String(excerpt);

      const wpRes = await fetch(`${base}/wp-json/wp/v2/posts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify(postPayload),
      });
      const data = (await wpRes.json().catch(() => ({}))) as Record<string, unknown>;
      if (!wpRes.ok) {
        const errMsg =
          data.code === "rest_not_logged_in"
            ? "WordPress did not receive your Basic Auth credentials (rest_not_logged_in). Check that .htaccess forwards HTTP_AUTHORIZATION and wp-config.php maps it to PHP_AUTH_USER."
            : String(data.message || `HTTP ${wpRes.status}`);
        res.status(wpRes.status).json({ error: errMsg });
        return;
      }
      res.json({
        id: data.id,
        status: data.status,
        link: data.link,
        editUrl: `${base}/wp-admin/post.php?post=${data.id}&action=edit`,
      });
    } catch (err) {
      handleApiError(res, err, "WordPress publish failed.");
    }
  });

  // Vite Dev Middleware or Static Production Serving
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Daily Scatter Studio running on http://localhost:${PORT}`);
  });
}

startServer();
