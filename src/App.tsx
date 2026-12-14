import { useCallback, useEffect, useRef, useState } from "react";
import { BlueprintSidebar } from "./components/BlueprintSidebar";
import { BuilderWorkspace } from "./components/BuilderWorkspace";
import { ResetModal, ScheduleModal, ToastContainer } from "./components/Modals";
import { PlannerWorkspace } from "./components/PlannerWorkspace";
import { RepositoryWorkspace } from "./components/RepositoryWorkspace";
import { SettingsWorkspace } from "./components/SettingsWorkspace";
import { TopNav } from "./components/TopNav";
import {
  DEFAULT_BLUEPRINT,
  EDITORIAL_PROFILES,
  EMPTY_SEO_PACK,
  SAMPLE_TOPICS,
  STORAGE_KEYS,
} from "./constants";
import {
  ArticleOutline,
  ArticleViewTab,
  BlueprintForm,
  CalendarPost,
  GeminiModelOption,
  KeywordIdea,
  RepoArticle,
  RepoStatus,
  SeoPack,
  TitleCandidate,
  ToastItem,
  WordPressConfig,
  WordPressSyncResult,
  WorkspaceTab,
} from "./types";
import {
  buildExportMarkdownBundle,
  copyToClipboard,
  countWords,
  downloadTextFile,
  formatDateISO,
  getRecommendedSectionPlan,
  markdownToCleanHtml,
  resolveBlueprintValues,
} from "./utils/editorial";

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceTab>("builder");

  // Blueprint & Pipeline state
  const [form, setForm] = useState<BlueprintForm>(DEFAULT_BLUEPRINT);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState<number>(1);
  const [activeRepoId, setActiveRepoId] = useState<string | null>(null);

  const [titles, setTitles] = useState<TitleCandidate[]>([]);
  const [selectedTitleIndex, setSelectedTitleIndex] = useState<number>(0);
  const [selectedTitle, setSelectedTitle] = useState<string>("");

  const [outline, setOutline] = useState<ArticleOutline>({
    hook: "",
    sections: [],
    conclusion: "",
  });

  const [articleMarkdown, setArticleMarkdown] = useState<string>("");
  const [articleHtml, setArticleHtml] = useState<string>("");
  const [articleTab, setArticleTab] = useState<ArticleViewTab>("preview");

  const [seo, setSeo] = useState<SeoPack>(EMPTY_SEO_PACK);
  const [wpSyncResult, setWpSyncResult] = useState<WordPressSyncResult | null>(
    null
  );

  // Loading & Error tracking
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingTitle, setLoadingTitle] = useState<string>("");
  const [loadingSub, setLoadingSub] = useState<string>("");
  const [loadingElapsedSec, setLoadingElapsedSec] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<
    "step1" | "step2" | "step3" | "step4"
  >("step1");

  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<number | null>(null);

  // Planner & Keywords
  const [calendarPosts, setCalendarPosts] = useState<CalendarPost[]>(() =>
    readStorageJson<CalendarPost[]>(STORAGE_KEYS.CALENDAR_POSTS, [])
  );
  const [savedKeywords, setSavedKeywords] = useState<KeywordIdea[]>(() =>
    readStorageJson<KeywordIdea[]>(STORAGE_KEYS.SAVED_KEYWORDS, [])
  );
  const [keywordResults, setKeywordResults] = useState<KeywordIdea[]>([]);
  const [isSearchingKeywords, setIsSearchingKeywords] = useState(false);
  const [isAutoFillingMonth, setIsAutoFillingMonth] = useState(false);

  const now = new Date();
  const [calendarYear, setCalendarYear] = useState(now.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(formatDateISO(now));

  // Repository
  const [repositoryArticles, setRepositoryArticles] = useState<RepoArticle[]>(
    () => readStorageJson<RepoArticle[]>(STORAGE_KEYS.ARTICLE_REPOSITORY, [])
  );

  // Settings
  const [preferredModel, setPreferredModel] = useState<GeminiModelOption>(() => {
    const saved = window.localStorage.getItem(STORAGE_KEYS.PREFERRED_MODEL);
    return saved === "gemini-3.1-flash-lite"
      ? "gemini-3.1-flash-lite"
      : "gemini-4-hydrogen";
  });

  const [wpConfig, setWpConfig] = useState<WordPressConfig>(() =>
    readStorageJson<WordPressConfig>(STORAGE_KEYS.WP_CONFIG, {
      siteUrl: "https://dailyscatter.co.za",
      username: "",
      appPassword: "",
      status: "draft",
    })
  );
  const [isSendingToWp, setIsSendingToWp] = useState(false);

  // Modals & Toasts
  const [scheduleModalState, setScheduleModalState] = useState<{
    isOpen: boolean;
    date: string;
    prefill?: Partial<CalendarPost>;
    editingPost?: CalendarPost | null;
  }>({
    isOpen: false,
    date: formatDateISO(now),
  });
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Persist Storage
  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.CALENDAR_POSTS,
      JSON.stringify(calendarPosts)
    );
  }, [calendarPosts]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.SAVED_KEYWORDS,
      JSON.stringify(savedKeywords)
    );
  }, [savedKeywords]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.ARTICLE_REPOSITORY,
      JSON.stringify(repositoryArticles)
    );
  }, [repositoryArticles]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.PREFERRED_MODEL, preferredModel);
  }, [preferredModel]);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEYS.WP_CONFIG,
      JSON.stringify(wpConfig)
    );
  }, [wpConfig]);

  const notify = useCallback(
    (message: string, type: ToastItem["type"] = "info") => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      const ok = await copyToClipboard(text);
      if (ok) notify(`${label} copied!`, "success");
      else notify(`Nothing to copy for ${label}.`, "error");
    },
    [notify]
  );

  const startLoader = (title: string, sub: string) => {
    setErrorMessage(null);
    setIsLoading(true);
    setLoadingTitle(title);
    setLoadingSub(sub);
    setLoadingElapsedSec(0);
    abortRef.current = new AbortController();

    if (timerRef.current) window.clearInterval(timerRef.current);
    const startMs = Date.now();
    timerRef.current = window.setInterval(() => {
      setLoadingElapsedSec(Math.floor((Date.now() - startMs) / 1000));
    }, 300);
  };

  const stopLoader = () => {
    setIsLoading(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    abortRef.current = null;
  };

  const cancelGeneration = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    stopLoader();
    notify("Cancelled.", "info");
  };

  const postApi = async <T,>(
    url: string,
    body: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<T> => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data as T;
  };

  const saveArticleToRepo = useCallback(
    (
      md: string,
      html: string,
      titleVal: string,
      outlineVal: ArticleOutline,
      seoVal: SeoPack,
      notifyUser = true,
      overrideStatus?: RepoStatus
    ) => {
      if (!md.trim()) {
        if (notifyUser) notify("Nothing to archive yet.", "error");
        return;
      }

      const bp = resolveBlueprintValues(form);
      const id = activeRepoId || `repo_${Date.now()}`;
      setActiveRepoId(id);

      setRepositoryArticles((prev) => {
        const existing = prev.find((a) => a.id === id);
        const status: RepoStatus =
          overrideStatus ||
          existing?.status ||
          (seoVal.focusKeyphrase ? "SEO Ready" : "Drafted");

        const record: RepoArticle = {
          id,
          title: titleVal || bp.topic || "Untitled Post",
          topic: bp.topic,
          niche: bp.resolvedNiche,
          articleType: bp.articleType,
          tone: bp.tone,
          audience: bp.resolvedAudience,
          location: bp.resolvedLocation,
          length: bp.selectedLength,
          wordCount: countWords(md),
          status,
          updatedAt: new Date().toISOString(),
          outline: JSON.parse(JSON.stringify(outlineVal)),
          article: {
            markdown: md,
            wpHtml: html || markdownToCleanHtml(md),
          },
          seo: JSON.parse(JSON.stringify(seoVal)),
        };

        const idx = prev.findIndex((a) => a.id === id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = record;
          return copy;
        }
        return [record, ...prev];
      });

      if (notifyUser) notify("Saved to Article Repository!", "success");
    },
    [activeRepoId, form, notify]
  );

  // Step 1: Generate Titles
  const generateTitles = async (overrideForm?: BlueprintForm) => {
    const targetForm = overrideForm || form;
    const bp = resolveBlueprintValues(targetForm);
    if (!bp.topic.trim()) {
      notify("Enter a working topic or choose a sample.", "error");
      return;
    }

    setLastAction("step1");
    setActiveWorkspace("builder");
    setCurrentStep(1);
    startLoader(
      "Generating 5 Headlines...",
      `${bp.resolvedAudience} (${bp.resolvedLocation}) · ${bp.tone}`
    );

    try {
      const data = await postApi<{ titles: TitleCandidate[] }>(
        "/api/gemini/titles",
        {
          topic: bp.topic,
          niche: bp.resolvedNiche,
          articleType: bp.articleType,
          tone: bp.tone,
          audience: bp.resolvedAudience,
          location: bp.resolvedLocation,
          localFlavor: bp.localFlavor,
          extraNotes: bp.extraNotes,
          model: preferredModel,
        },
        abortRef.current?.signal
      );

      const list = Array.isArray(data.titles) ? data.titles.slice(0, 5) : [];
      if (!list.length) throw new Error("No headlines returned.");

      setTitles(list);
      setSelectedTitleIndex(0);
      setSelectedTitle(list[0].headline);
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setErrorMessage(err.message || "Failed to generate titles.");
      }
    } finally {
      stopLoader();
    }
  };

  // Step 2: Generate Outline
  const generateOutline = async () => {
    const bp = resolveBlueprintValues(form);
    const workingTitle = (selectedTitle || bp.topic).trim();
    if (!workingTitle) {
      notify("Enter a working title first.", "error");
      return;
    }

    const profile =
      EDITORIAL_PROFILES[bp.articleType] || EDITORIAL_PROFILES["How-To Guide"];
    const plan = getRecommendedSectionPlan(bp.targetWords);

    setSelectedTitle(workingTitle);
    setLastAction("step2");
    startLoader(
      "Structuring Outline...",
      `${plan.desc} · ${bp.targetWords.toLocaleString()}w target`
    );

    try {
      const data = await postApi<ArticleOutline>(
        "/api/gemini/outline",
        {
          workingTitle,
          topic: bp.topic,
          niche: bp.resolvedNiche,
          articleType: bp.articleType,
          outlineRules: profile.outlineRules,
          tone: bp.tone,
          audience: bp.resolvedAudience,
          location: bp.resolvedLocation,
          localFlavor: bp.localFlavor,
          targetWords: bp.targetWords,
          sectionCount: plan.sectionCount,
          extraNotes: bp.extraNotes,
          model: preferredModel,
        },
        abortRef.current?.signal
      );

      setOutline({
        hook: data.hook || "",
        sections: Array.isArray(data.sections) ? data.sections : [],
        conclusion: data.conclusion || "",
      });
      setMaxUnlockedStep((prev) => Math.max(prev, 2));
      setCurrentStep(2);
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setErrorMessage(err.message || "Failed to generate outline.");
      }
    } finally {
      stopLoader();
    }
  };

  // Step 3: Write Full Article
  const generateArticle = async () => {
    if (!outline.sections.length) {
      notify("Build your outline in Step 2 first.", "error");
      return;
    }

    const bp = resolveBlueprintValues(form);
    const profile =
      EDITORIAL_PROFILES[bp.articleType] || EDITORIAL_PROFILES["How-To Guide"];
    const sectionBudget = Math.max(
      120,
      Math.round((bp.targetWords * 0.8) / Math.max(1, outline.sections.length))
    );

    setLastAction("step3");
    startLoader(
      `Drafting ${bp.targetWords.toLocaleString()}-Word Article...`,
      `~${sectionBudget} words per section · ${bp.tone}`
    );

    try {
      const data = await postApi<{ articleMarkdown: string }>(
        "/api/gemini/article",
        {
          selectedTitle,
          niche: bp.resolvedNiche,
          articleType: bp.articleType,
          writingRules: profile.writingRules,
          tone: bp.tone,
          audience: bp.resolvedAudience,
          location: bp.resolvedLocation,
          localFlavor: bp.localFlavor,
          jargonFilter: bp.jargonFilter,
          extraNotes: bp.extraNotes,
          targetWords: bp.targetWords,
          outline,
          model: preferredModel,
        },
        abortRef.current?.signal
      );

      const md = (data.articleMarkdown || "").trim();
      if (!md) throw new Error("Empty article returned.");
      const html = markdownToCleanHtml(md);

      setArticleMarkdown(md);
      setArticleHtml(html);
      setMaxUnlockedStep((prev) => Math.max(prev, 3));
      setCurrentStep(3);
      saveArticleToRepo(md, html, selectedTitle, outline, seo, false, "Drafted");
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setErrorMessage(err.message || "Failed to draft article.");
      }
    } finally {
      stopLoader();
    }
  };

  // Step 3: Adjust Article Length
  const adjustArticleLength = async (mode: "expand" | "tighten") => {
    if (!articleMarkdown) return;
    const currentWords = countWords(articleMarkdown);
    const goalWords =
      mode === "expand"
        ? currentWords + 300
        : Math.max(350, currentWords - 250);

    startLoader(
      mode === "expand" ? "Expanding (+300w)..." : "Tightening (-250w)...",
      `${currentWords.toLocaleString()}w -> ~${goalWords.toLocaleString()}w`
    );

    try {
      const data = await postApi<{ articleMarkdown: string }>(
        "/api/gemini/adjust-length",
        {
          articleMarkdown,
          mode,
          currentWords,
          model: preferredModel,
        },
        abortRef.current?.signal
      );

      const md = (data.articleMarkdown || "").trim();
      if (md) {
        const html = markdownToCleanHtml(md);
        setArticleMarkdown(md);
        setArticleHtml(html);
        saveArticleToRepo(md, html, selectedTitle, outline, seo, false);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setErrorMessage(err.message || "Could not adjust length.");
      }
    } finally {
      stopLoader();
    }
  };

  // Step 4: SEO & Meta Pack
  const generateSeoPack = async () => {
    if (!articleMarkdown) {
      notify("Draft your article in Step 3 first.", "error");
      return;
    }

    const bp = resolveBlueprintValues(form);
    setLastAction("step4");
    startLoader(
      "Generating SEO & Meta Pack...",
      "Slug, meta tags, alt text & visual briefs"
    );

    try {
      const data = await postApi<SeoPack>(
        "/api/gemini/seo",
        {
          selectedTitle,
          niche: bp.resolvedNiche,
          audience: bp.resolvedAudience,
          location: bp.resolvedLocation,
          articleMarkdown,
          model: preferredModel,
        },
        abortRef.current?.signal
      );

      const nextSeo: SeoPack = {
        focusKeyphrase: data.focusKeyphrase || "",
        secondaryKeywords: Array.isArray(data.secondaryKeywords)
          ? data.secondaryKeywords
          : [],
        slug: (data.slug || "")
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-+|-+$/g, ""),
        metaTitle: data.metaTitle || selectedTitle,
        metaDescription: data.metaDescription || "",
        featuredImageAlt: data.featuredImageAlt || "",
        featuredImagePrompt: data.featuredImagePrompt || "",
        inArticleImages: Array.isArray(data.inArticleImages)
          ? data.inArticleImages
          : [],
        socialCaption: data.socialCaption || "",
      };

      setSeo(nextSeo);
      setMaxUnlockedStep(4);
      setCurrentStep(4);
      saveArticleToRepo(
        articleMarkdown,
        articleHtml,
        selectedTitle,
        outline,
        nextSeo,
        false,
        "SEO Ready"
      );
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setErrorMessage(err.message || "Failed to generate SEO pack.");
      }
    } finally {
      stopLoader();
    }
  };

  const handleRetry = () => {
    setErrorMessage(null);
    if (lastAction === "step1") generateTitles();
    else if (lastAction === "step2") generateOutline();
    else if (lastAction === "step3") generateArticle();
    else generateSeoPack();
  };

  const applySamplePreset = (idx: number, autoGenerate = false) => {
    const pick = SAMPLE_TOPICS[idx % SAMPLE_TOPICS.length];
    const profile =
      EDITORIAL_PROFILES[pick.articleType] || EDITORIAL_PROFILES["How-To Guide"];
    const nextForm: BlueprintForm = {
      ...form,
      topic: pick.topic,
      niche: pick.niche,
      articleType: pick.articleType,
      tone: profile.defaultTone,
      manualToneOverride: false,
      audience: pick.audience,
      location: pick.location,
      extraNotes: pick.notes,
    };
    setForm(nextForm);
    if (autoGenerate) {
      generateTitles(nextForm);
    }
  };

  // WordPress Actions
  const handleTestWordPress = async (cfg: WordPressConfig) => {
    if (!cfg.siteUrl || !cfg.username || !cfg.appPassword) {
      return {
        ok: false,
        title: "Missing Credentials",
        detail: "Enter Site URL, Username, and Application Password.",
      };
    }

    try {
      const data = await postApi<{ name: string }>("/api/wordpress/test", cfg as unknown as Record<string, unknown>);
      notify(`Connected as ${data.name}!`, "success");
      return {
        ok: true,
        title: `Connected as ${data.name} (200 OK)`,
        detail: `Target: ${cfg.siteUrl} (${cfg.status})`,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Connection failed.";
      notify("WordPress check failed.", "error");
      return {
        ok: false,
        title: "Connection Warning",
        detail: msg,
      };
    }
  };

  const handleSendToWordPress = async () => {
    if (!wpConfig.siteUrl || !wpConfig.username || !wpConfig.appPassword) {
      notify("Link WordPress in Settings first.", "info");
      setActiveWorkspace("settings");
      return;
    }

    if (!articleMarkdown && !articleHtml) {
      notify("Draft your article in Step 3 first.", "error");
      return;
    }

    setIsSendingToWp(true);
    notify("Sending to WordPress...", "info");

    try {
      const data = await postApi<WordPressSyncResult>("/api/wordpress/publish", {
        ...wpConfig,
        title: selectedTitle || "Untitled Post",
        content: articleHtml || markdownToCleanHtml(articleMarkdown),
        slug: seo.slug,
        excerpt: seo.metaDescription,
      });

      setWpSyncResult(data);
      saveArticleToRepo(
        articleMarkdown,
        articleHtml,
        selectedTitle,
        outline,
        seo,
        false,
        "Synced to WP"
      );
      if (maxUnlockedStep >= 4) setCurrentStep(4);
      notify(`Synced to WordPress (#${data.id})!`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Publish failed.";
      notify(`WordPress error: ${msg}`, "error");
    } finally {
      setIsSendingToWp(false);
    }
  };

  // Planner Actions
  const handleRunKeywordResearch = async (seed: string, region: string) => {
    if (!seed.trim()) {
      notify("Enter a seed topic first.", "error");
      return;
    }
    setIsSearchingKeywords(true);
    try {
      const data = await postApi<{ keywords: KeywordIdea[] }>(
        "/api/gemini/keywords",
        {
          seed,
          region,
          model: preferredModel,
        }
      );
      setKeywordResults(Array.isArray(data.keywords) ? data.keywords : []);
    } catch (err: unknown) {
      notify(
        err instanceof Error ? err.message : "Keyword research failed.",
        "error"
      );
    } finally {
      setIsSearchingKeywords(false);
    }
  };

  const handleToggleSaveKeyword = (kw: KeywordIdea) => {
    setSavedKeywords((prev) => {
      const exists = prev.some(
        (k) => k.keyword.toLowerCase() === kw.keyword.toLowerCase()
      );
      if (exists) {
        return prev.filter(
          (k) => k.keyword.toLowerCase() !== kw.keyword.toLowerCase()
        );
      }
      return [kw, ...prev];
    });
  };

  const handleSaveCalendarSlot = (
    postData: Omit<CalendarPost, "id">,
    existingId?: string
  ) => {
    if (existingId) {
      setCalendarPosts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...postData, id: existingId } : p))
      );
    } else {
      setCalendarPosts((prev) => [
        ...prev,
        { ...postData, id: `cal_${Date.now()}` },
      ]);
    }
    setSelectedDate(postData.date);
    setScheduleModalState((prev) => ({ ...prev, isOpen: false }));
    notify("Calendar slot saved!", "success");
  };

  const handleDeleteCalendarSlot = (id: string) => {
    setCalendarPosts((prev) => prev.filter((p) => p.id !== id));
    setScheduleModalState((prev) => ({ ...prev, isOpen: false }));
    notify("Calendar slot deleted.", "info");
  };

  const handleAiFillMonth = async (monthLabel: string) => {
    setIsAutoFillingMonth(true);
    try {
      const data = await postApi<{
        posts: Array<{ title: string; keyword: string; category: string }>;
      }>("/api/gemini/calendar-fill", {
        monthLabel,
        model: preferredModel,
      });

      const ideas = Array.isArray(data.posts) ? data.posts.slice(0, 4) : [];
      const targetDays = [4, 11, 18, 25];
      const newSlots: CalendarPost[] = ideas.map((idea, idx) => {
        const day = targetDays[idx] || 7 + idx * 6;
        return {
          id: `cal_${Date.now()}_${idx}`,
          title: idea.title,
          date: formatDateISO(new Date(calendarYear, calendarMonth, day)),
          time: "08:00",
          category: idea.category || "Lifestyle & Everyday Hacks",
          status: "idea",
          keyword: idea.keyword || "",
          notes: "",
        };
      });

      setCalendarPosts((prev) => [...prev, ...newSlots]);
      notify("Added 4 post ideas to calendar!", "success");
    } catch (err: unknown) {
      notify(
        err instanceof Error ? err.message : "Could not generate ideas.",
        "error"
      );
    } finally {
      setIsAutoFillingMonth(false);
    }
  };

  const handleSendTopicToBuilder = (
    titleText: string,
    keywordText?: string,
    categoryText?: string,
    notesText?: string
  ) => {
    setForm((prev) => ({
      ...prev,
      topic: titleText || keywordText || "",
      niche: categoryText || prev.niche,
      extraNotes: [
        keywordText ? `Target SEO keyphrase: "${keywordText}".` : "",
        notesText || "",
      ]
        .filter(Boolean)
        .join(" "),
    }));
    setActiveWorkspace("builder");
    setCurrentStep(1);
    notify("Topic loaded into Builder!", "success");
  };

  // Repository Load
  const handleLoadRepoIntoBuilder = (item: RepoArticle) => {
    setActiveRepoId(item.id);
    setSelectedTitle(item.title);
    setTitles([
      {
        headline: item.title,
        angleTag: "Archived",
        whyItHooks: "Loaded from repository",
      },
    ]);
    setSelectedTitleIndex(0);
    setOutline(
      JSON.parse(
        JSON.stringify(item.outline || { hook: "", sections: [], conclusion: "" })
      )
    );
    const md = item.article?.markdown || "";
    setArticleMarkdown(md);
    setArticleHtml(item.article?.wpHtml || markdownToCleanHtml(md));
    setSeo(JSON.parse(JSON.stringify(item.seo || EMPTY_SEO_PACK)));
    setForm((prev) => ({
      ...prev,
      topic: item.topic || item.title,
      niche: item.niche || prev.niche,
    }));

    setMaxUnlockedStep(item.seo?.focusKeyphrase ? 4 : 3);
    setActiveWorkspace("builder");
    setCurrentStep(3);
    notify("Loaded into Article Builder!", "success");
  };

  // Export & Reset
  const handleExportActiveMarkdown = () => {
    if (!articleMarkdown) {
      notify("Draft an article first.", "error");
      return;
    }
    const bundle = buildExportMarkdownBundle(selectedTitle, seo, articleMarkdown);
    const filename = `${seo.slug || "dailyscatter-post"}.md`;
    downloadTextFile(filename, bundle);
    notify(`Exported ${filename}`, "success");
  };

  const handleConfirmReset = () => {
    setActiveRepoId(null);
    setCurrentStep(1);
    setMaxUnlockedStep(1);
    setTitles([]);
    setSelectedTitleIndex(0);
    setSelectedTitle("");
    setOutline({ hook: "", sections: [], conclusion: "" });
    setArticleMarkdown("");
    setArticleHtml("");
    setSeo(EMPTY_SEO_PACK);
    setWpSyncResult(null);
    setErrorMessage(null);
    setForm((prev) => ({ ...prev, topic: "", extraNotes: "" }));
    setIsResetModalOpen(false);
    setActiveWorkspace("builder");
    notify("Started a fresh post.", "info");
  };

  const activeCalendarCount = calendarPosts.filter(
    (p) => p.status !== "published"
  ).length;

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav
        activeTab={activeWorkspace}
        onSelectTab={setActiveWorkspace}
        calendarQueueCount={activeCalendarCount}
        repoCount={repositoryArticles.length}
        onNewPost={() => setIsResetModalOpen(true)}
      />

      {activeWorkspace === "builder" && (
        <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <BlueprintSidebar
              form={form}
              onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
              onGenerateTitles={() => generateTitles()}
              onFillSample={() =>
                applySamplePreset(
                  Math.floor(Math.random() * SAMPLE_TOPICS.length),
                  false
                )
              }
              onOpenPlanner={() => setActiveWorkspace("planner")}
              isGenerating={isLoading}
            />

            <BuilderWorkspace
              form={form}
              currentStep={currentStep}
              maxUnlockedStep={maxUnlockedStep}
              onSelectStep={(step) => {
                if (step <= maxUnlockedStep) setCurrentStep(step);
              }}
              isLoading={isLoading}
              loadingTitle={loadingTitle}
              loadingSub={loadingSub}
              loadingElapsedSec={loadingElapsedSec}
              onCancelGeneration={cancelGeneration}
              errorMessage={errorMessage}
              onRetry={handleRetry}
              titles={titles}
              selectedTitleIndex={selectedTitleIndex}
              selectedTitle={selectedTitle}
              onSelectTitleCard={(idx) => {
                setSelectedTitleIndex(idx);
                if (titles[idx]) setSelectedTitle(titles[idx].headline);
              }}
              onChangeWorkingTitle={setSelectedTitle}
              onRegenerateTitles={() => generateTitles()}
              onApplySamplePreset={(idx) => applySamplePreset(idx, true)}
              onOpenPlanner={() => setActiveWorkspace("planner")}
              onBuildOutline={generateOutline}
              outline={outline}
              onChangeOutline={setOutline}
              onRegenerateOutline={generateOutline}
              onWriteArticle={generateArticle}
              articleMarkdown={articleMarkdown}
              articleHtml={articleHtml}
              articleActiveTab={articleTab}
              onChangeArticleTab={setArticleTab}
              onEditMarkdown={(val) => {
                setArticleMarkdown(val);
                setArticleHtml(markdownToCleanHtml(val));
              }}
              onEditHtml={setArticleHtml}
              onAdjustLength={adjustArticleLength}
              onRegenerateArticle={generateArticle}
              onSaveToRepo={() =>
                saveArticleToRepo(
                  articleMarkdown,
                  articleHtml,
                  selectedTitle,
                  outline,
                  seo,
                  true
                )
              }
              onCopyText={handleCopyText}
              onOpenScheduleCurrent={() => {
                const bp = resolveBlueprintValues(form);
                setScheduleModalState({
                  isOpen: true,
                  date: selectedDate,
                  prefill: {
                    title: selectedTitle || bp.topic,
                    category: bp.resolvedNiche,
                    keyword: seo.focusKeyphrase,
                    status: articleMarkdown ? "drafted" : "idea",
                  },
                });
              }}
              onSendToWordPress={handleSendToWordPress}
              isSendingToWp={isSendingToWp}
              onBuildSeoPack={generateSeoPack}
              seo={seo}
              onChangeSeo={setSeo}
              onRegenerateSeo={generateSeoPack}
              wpSyncResult={wpSyncResult}
              onExportMarkdown={handleExportActiveMarkdown}
            />
          </div>
        </main>
      )}

      {activeWorkspace === "planner" && (
        <PlannerWorkspace
          posts={calendarPosts}
          savedKeywords={savedKeywords}
          keywordResults={keywordResults}
          isSearchingKeywords={isSearchingKeywords}
          isAutoFillingMonth={isAutoFillingMonth}
          selectedDate={selectedDate}
          currentYear={calendarYear}
          currentMonth={calendarMonth}
          onSelectDate={setSelectedDate}
          onChangeMonth={(delta) => {
            let m = calendarMonth + delta;
            let y = calendarYear;
            if (m < 0) {
              m = 11;
              y--;
            } else if (m > 11) {
              m = 0;
              y++;
            }
            setCalendarMonth(m);
            setCalendarYear(y);
          }}
          onJumpToday={() => {
            const d = new Date();
            setCalendarYear(d.getFullYear());
            setCalendarMonth(d.getMonth());
            setSelectedDate(formatDateISO(d));
          }}
          onRunKeywordResearch={handleRunKeywordResearch}
          onToggleSaveKeyword={handleToggleSaveKeyword}
          onClearSavedKeywords={() => setSavedKeywords([])}
          onSendKeywordToBuilder={(titleText, kw) =>
            handleSendTopicToBuilder(titleText, kw)
          }
          onOpenScheduleModal={(isoDate, prefill, existingId) => {
            const editingPost = existingId
              ? calendarPosts.find((p) => p.id === existingId) || null
              : null;
            setScheduleModalState({
              isOpen: true,
              date: isoDate,
              prefill,
              editingPost,
            });
          }}
          onLaunchPostInBuilder={(post) =>
            handleSendTopicToBuilder(
              post.title,
              post.keyword,
              post.category,
              post.notes
            )
          }
          onAiFillMonth={handleAiFillMonth}
        />
      )}

      {activeWorkspace === "repository" && (
        <RepositoryWorkspace
          articles={repositoryArticles}
          onLoadIntoBuilder={handleLoadRepoIntoBuilder}
          onDeleteArticle={(id) => {
            setRepositoryArticles((prev) => prev.filter((a) => a.id !== id));
            if (activeRepoId === id) setActiveRepoId(null);
            notify("Article removed from repository.", "info");
          }}
          onOpenBuilder={() => setActiveWorkspace("builder")}
          onCopyText={handleCopyText}
          onNotify={notify}
        />
      )}

      {activeWorkspace === "settings" && (
        <SettingsWorkspace
          preferredModel={preferredModel}
          onChangePreferredModel={setPreferredModel}
          wpConfig={wpConfig}
          onSaveWpConfig={(cfg) => {
            setWpConfig(cfg);
            notify("WordPress settings saved!", "success");
          }}
          onTestWordPress={handleTestWordPress}
          onClearWordPress={() => {
            setWpConfig({
              siteUrl: "https://dailyscatter.co.za",
              username: "",
              appPassword: "",
              status: "draft",
            });
            notify("WordPress credentials cleared.", "info");
          }}
          canExportActive={Boolean(articleMarkdown)}
          onExportActiveMarkdown={handleExportActiveMarkdown}
          onOpenResetModal={() => setIsResetModalOpen(true)}
          onCopyText={handleCopyText}
        />
      )}

      <footer className="bg-white border-t border-stone-200/90 mt-10 py-4">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between text-xs text-zinc-500">
          <span className="font-semibold text-zinc-800">
            Daily Scatter Studio
          </span>
          <span>dailyscatter.co.za</span>
        </div>
      </footer>

      <ScheduleModal
        isOpen={scheduleModalState.isOpen}
        initialDate={scheduleModalState.date}
        prefill={scheduleModalState.prefill}
        editingPost={scheduleModalState.editingPost}
        onClose={() =>
          setScheduleModalState((prev) => ({ ...prev, isOpen: false }))
        }
        onSave={handleSaveCalendarSlot}
        onDelete={handleDeleteCalendarSlot}
      />

      <ResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />

      <ToastContainer toasts={toasts} />
    </div>
  );
}
