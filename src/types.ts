export type WorkspaceTab = "builder" | "planner" | "repository" | "settings";

export type ArticleViewTab = "preview" | "markdown" | "html";

export type CalendarStatus = "idea" | "drafted" | "scheduled" | "published";

export type RepoStatus = "Drafted" | "SEO Ready" | "Synced to WP";

export type GeminiModelOption = "gemini-4-hydrogen" | "gemini-3.1-flash-lite";

export interface EditorialProfile {
  defaultTone: string;
  tag: string;
  outlineRules: string;
  writingRules: string;
}

export interface BlueprintForm {
  topic: string;
  niche: string;
  customNiche: string;
  articleType: string;
  tone: string;
  manualToneOverride: boolean;
  audience: string;
  customAudience: string;
  location: string;
  customLocation: string;
  localFlavor: string;
  jargonFilter: string;
  selectedLength: string;
  extraNotes: string;
}

export interface TitleCandidate {
  headline: string;
  angleTag: string;
  whyItHooks: string;
}

export interface OutlineSection {
  h2: string;
  points: string[];
}

export interface ArticleOutline {
  hook: string;
  sections: OutlineSection[];
  conclusion: string;
}

export interface InArticleImageIdea {
  placementHint: string;
  visualIdea: string;
  altText: string;
}

export interface SeoPack {
  focusKeyphrase: string;
  secondaryKeywords: string[];
  slug: string;
  metaTitle: string;
  metaDescription: string;
  featuredImageAlt: string;
  featuredImagePrompt: string;
  inArticleImages: InArticleImageIdea[];
  socialCaption: string;
}

export interface CalendarPost {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  category: string;
  status: CalendarStatus;
  keyword: string;
  notes: string;
}

export interface KeywordIdea {
  keyword: string;
  intent: string;
  monthlyVolume: string;
  difficulty: number;
  suggestedTitle: string;
  angle: string;
}

export interface RepoArticle {
  id: string;
  title: string;
  topic: string;
  niche: string;
  articleType: string;
  tone: string;
  audience: string;
  location: string;
  length: string;
  wordCount: number;
  status: RepoStatus;
  updatedAt: string;
  outline: ArticleOutline;
  article: {
    markdown: string;
    wpHtml: string;
  };
  seo: SeoPack;
}

export interface WordPressConfig {
  siteUrl: string;
  username: string;
  appPassword: string;
  status: "draft" | "publish";
}

export interface WordPressSyncResult {
  id: number | string;
  status: string;
  editUrl: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}
