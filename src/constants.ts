import { BlueprintForm, EditorialProfile, SeoPack } from "./types";

export const STORAGE_KEYS = {
  CALENDAR_POSTS: "ds_studio_calendar_posts_v2",
  SAVED_KEYWORDS: "ds_studio_saved_keywords_v2",
  ARTICLE_REPOSITORY: "ds_studio_article_repository_v2",
  WP_CONFIG: "ds_studio_wp_config_v2",
  PREFERRED_MODEL: "ds_studio_gemini_model_v2",
};

export const CATEGORY_OPTIONS = [
  "Lifestyle & Everyday Hacks",
  "Productivity & Focus",
  "Digital Tools & Tech Made Simple",
  "South African How-To Guides",
  "Health & Practical Wellness",
  "Everyday Science & Space",
  "Personal Finance & Side Hustles",
];

export const ARTICLE_TYPE_OPTIONS = [
  "How-To Guide",
  "Listicle",
  "Explainer / Deep Dive",
  "Opinion / Story",
  "Comparison / Buying Guide",
  "Local Spotlight",
  "Myth-Buster / Fact vs. Fiction",
  "Weekend Routine / Micro-Challenge",
];

export const TONE_OPTIONS = [
  "Friendly & Conversational",
  "Witty & Relatable",
  "Practical & No-Nonsense",
  "Curious & Inspiring",
  "Warm & Encouraging",
];

export const AUDIENCE_OPTIONS = [
  "Everyday South Africans",
  "Busy Parents & Professionals",
  "Curious Beginners",
  "Tech-Shy Readers",
  "Budget-Conscious Households",
];

export const REGION_OPTIONS = [
  { value: "South Africa - National", label: "South Africa — National" },
  { value: "Cape Town & Western Cape", label: "Cape Town & Western Cape" },
  { value: "Johannesburg & Gauteng", label: "Johannesburg & Gauteng" },
  { value: "Global / International", label: "Global / International" },
];

export const LENGTH_OPTIONS = [
  { value: "700 words", label: "700" },
  { value: "1000 words", label: "1,000" },
  { value: "1400 words", label: "1,400" },
  { value: "1800 words", label: "1,800" },
];

export const EDITORIAL_PROFILES: Record<string, EditorialProfile> = {
  "How-To Guide": {
    defaultTone: "Practical & No-Nonsense",
    tag: "Action Steps",
    outlineRules:
      "Structure as: 1) Relatable Pain-Point Hook, 2) Quick Prep, 3) Numbered H2 action steps starting with imperative verbs, 4) Common Mistake to Skip, 5) Next Action.",
    writingRules:
      "Start every H2 step with an action verb. Give realistic time/cost upfront. Include one blockquote warning about the #1 mistake.",
  },
  Listicle: {
    defaultTone: "Witty & Relatable",
    tag: "Punchy List",
    outlineRules:
      "Structure as: 1) Curiosity Hook, 2) Numbered H2 benefit mini-headlines (5 or 7 items), 3) Wrap-up with reader question.",
    writingRules:
      "Make each numbered H2 a mini-headline promising a clear benefit. Inside each item, follow Hook -> Real-Life Example -> bolded 'Best For:' or 'Quick Tip:'.",
  },
  "Explainer / Deep Dive": {
    defaultTone: "Curious & Inspiring",
    tag: "Plain-English",
    outlineRules:
      "Structure as: 1) Why This Matters Now, 2) Plain-English Breakdown using everyday analogies, 3) What Most People Get Wrong, 4) Everyday Impact.",
    writingRules:
      "Include a 30-Second Plain-English Summary blockquote early on. Explain every technical idea using a familiar coffee-table analogy first.",
  },
  "Opinion / Story": {
    defaultTone: "Friendly & Conversational",
    tag: "Human Story",
    outlineRules:
      "Structure as: 1) Vivid Scene Hook, 2) Turning Point, 3) 2-4 Relatable Everyday Observations, 4) Honest Takeaway.",
    writingRules:
      "Write in warm first-person ('I' / 'we') grounded in an everyday moment. Take a clear, relatable stance.",
  },
  "Comparison / Buying Guide": {
    defaultTone: "Practical & No-Nonsense",
    tag: "Smart Buyer",
    outlineRules:
      "Structure as: 1) Buying Dilemma Hook, 2) TL;DR Quick Verdict, 3) Side-by-Side Breakdown H2s (Price, Ease of Use, Hidden Costs), 4) Decision Checklist.",
    writingRules:
      "Open after the intro with a 'TL;DR Quick Verdict' blockquote. Compare choices by real-life use cases and note who should skip each option.",
  },
  "Local Spotlight": {
    defaultTone: "Friendly & Conversational",
    tag: "Local Gem",
    outlineRules:
      "Structure as: 1) Local Vibe Hook, 2) Curated Spotlight Picks, 3) Practical Insider Logistics (parking, best time, realistic spend).",
    writingRules:
      "Describe places using warm sensory language without cliches. Include The Vibe, What to Try, and Insider Tip for each pick.",
  },
  "Myth-Buster / Fact vs. Fiction": {
    defaultTone: "Witty & Relatable",
    tag: "Myth vs. Fact",
    outlineRules:
      "Structure as: 1) Surprising Hook, 2) Numbered H2s formatted as 'Myth #X: [Common Belief]', 3) Practical Rule-of-Thumb Conclusion.",
    writingRules:
      "Contrast 'The Myth' vs. 'The Reality' in each section using plain-English proof and everyday numbers.",
  },
  "Weekend Routine / Micro-Challenge": {
    defaultTone: "Warm & Encouraging",
    tag: "48h Reset",
    outlineRules:
      "Structure as: 1) Overwhelm Hook, 2) Simple 5-Min Prep, 3) Phase-by-Phase Action Blocks, 4) Momentum Wrap-Up.",
    writingRules:
      "Keep steps small, realistic, and guilt-free. Give exact time estimates for each block.",
  },
};

export const SAMPLE_TOPICS = [
  {
    label: "Electricity Savings",
    topic:
      "How to cut your monthly electricity bill in South Africa without buying solar",
    niche: "South African How-To Guides",
    articleType: "How-To Guide",
    audience: "Budget-Conscious Households",
    location: "South Africa - National",
    notes:
      "Focus on geyser timers, air fryer vs oven usage, and standby appliance drain in realistic Rand amounts.",
  },
  {
    label: "Cape Town Walks",
    topic:
      "7 hidden coffee spots and scenic weekend walks around Cape Town locals actually love",
    niche: "Lifestyle & Everyday Hacks",
    articleType: "Local Spotlight",
    audience: "Everyday South Africans",
    location: "Cape Town & Western Cape",
    notes:
      "Mention parking tips, approximate coffee + pastry spend, and best morning times.",
  },
  {
    label: "Phone AI Guide",
    topic:
      "What AI actually does on your phone (and 5 simple ways it saves you an hour every week)",
    niche: "Digital Tools & Tech Made Simple",
    articleType: "Explainer / Deep Dive",
    audience: "Tech-Shy Readers",
    location: "Global / International",
    notes:
      "Zero tech buzzwords. Compare AI tools to a helpful kitchen assistant or pocket notebook.",
  },
];

export const DEFAULT_BLUEPRINT: BlueprintForm = {
  topic: "",
  niche: "Lifestyle & Everyday Hacks",
  customNiche: "",
  articleType: "How-To Guide",
  tone: "Practical & No-Nonsense",
  manualToneOverride: false,
  audience: "Everyday South Africans",
  customAudience: "",
  location: "South Africa - National",
  customLocation: "",
  localFlavor: "Balanced SA Context",
  jargonFilter: "Standard Everyday",
  selectedLength: "1000 words",
  extraNotes: "",
};

export const EMPTY_SEO_PACK: SeoPack = {
  focusKeyphrase: "",
  secondaryKeywords: [],
  slug: "",
  metaTitle: "",
  metaDescription: "",
  featuredImageAlt: "",
  featuredImagePrompt: "",
  inArticleImages: [],
  socialCaption: "",
};

export const WP_CORS_PHP_SNIPPET = [
  "add_action( 'rest_api_init', function () {",
  "\tremove_filter( 'rest_pre_serve_request', 'rest_send_cors_headers' );",
  "\tadd_filter( 'rest_pre_serve_request', function ( $value ) {",
  "\t\theader( 'Access-Control-Allow-Origin: *' );",
  "\t\theader( 'Access-Control-Allow-Methods: POST, GET, OPTIONS' );",
  "\t\theader( 'Access-Control-Allow-Headers: Authorization, Content-Type' );",
  "\t\treturn $value;",
  "\t} );",
  "}, 15 );",
].join("\n");
