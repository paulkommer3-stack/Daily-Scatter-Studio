import React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { SAMPLE_TOPICS } from "../constants";
import {
  ArticleOutline,
  ArticleViewTab,
  BlueprintForm,
  SeoPack,
  TitleCandidate,
  WordPressSyncResult,
} from "../types";
import {
  countWords,
  getRecommendedSectionPlan,
  resolveBlueprintValues,
} from "../utils/editorial";
import { PipelineStepper } from "./PipelineStepper";

interface BuilderWorkspaceProps {
  form: BlueprintForm;
  currentStep: number;
  maxUnlockedStep: number;
  onSelectStep: (step: number) => void;
  isLoading: boolean;
  loadingTitle: string;
  loadingSub: string;
  loadingElapsedSec: number;
  onCancelGeneration: () => void;
  errorMessage: string | null;
  onRetry: () => void;
  // Step 1
  titles: TitleCandidate[];
  selectedTitleIndex: number;
  selectedTitle: string;
  onSelectTitleCard: (idx: number) => void;
  onChangeWorkingTitle: (val: string) => void;
  onRegenerateTitles: () => void;
  onApplySamplePreset: (presetIndex: number) => void;
  onOpenPlanner: () => void;
  onBuildOutline: () => void;
  // Step 2
  outline: ArticleOutline;
  onChangeOutline: (next: ArticleOutline) => void;
  onRegenerateOutline: () => void;
  onWriteArticle: () => void;
  // Step 3
  articleMarkdown: string;
  articleHtml: string;
  articleActiveTab: ArticleViewTab;
  onChangeArticleTab: (tab: ArticleViewTab) => void;
  onEditMarkdown: (val: string) => void;
  onEditHtml: (val: string) => void;
  onAdjustLength: (mode: "expand" | "tighten") => void;
  onRegenerateArticle: () => void;
  onSaveToRepo: () => void;
  onCopyText: (text: string, label: string) => void;
  onOpenScheduleCurrent: () => void;
  onSendToWordPress: () => void;
  isSendingToWp: boolean;
  onBuildSeoPack: () => void;
  // Step 4
  seo: SeoPack;
  onChangeSeo: (next: SeoPack) => void;
  onRegenerateSeo: () => void;
  wpSyncResult: WordPressSyncResult | null;
  onExportMarkdown: () => void;
}

export const BuilderWorkspace: React.FC<BuilderWorkspaceProps> = ({
  form,
  currentStep,
  maxUnlockedStep,
  onSelectStep,
  isLoading,
  loadingTitle,
  loadingSub,
  loadingElapsedSec,
  onCancelGeneration,
  errorMessage,
  onRetry,
  titles,
  selectedTitleIndex,
  selectedTitle,
  onSelectTitleCard,
  onChangeWorkingTitle,
  onRegenerateTitles,
  onApplySamplePreset,
  onOpenPlanner,
  onBuildOutline,
  outline,
  onChangeOutline,
  onRegenerateOutline,
  onWriteArticle,
  articleMarkdown,
  articleHtml,
  articleActiveTab,
  onChangeArticleTab,
  onEditMarkdown,
  onEditHtml,
  onAdjustLength,
  onRegenerateArticle,
  onSaveToRepo,
  onCopyText,
  onOpenScheduleCurrent,
  onSendToWordPress,
  isSendingToWp,
  onBuildSeoPack,
  seo,
  onChangeSeo,
  onRegenerateSeo,
  wpSyncResult,
  onExportMarkdown,
}) => {
  const bp = resolveBlueprintValues(form);
  const plan = getRecommendedSectionPlan(bp.targetWords);
  const sectionCount = outline.sections.length || plan.sectionCount;
  const bodyBudget = Math.max(
    120,
    Math.round((bp.targetWords * 0.82) / Math.max(1, sectionCount))
  );

  const wordCount = countWords(articleMarkdown);
  const readMins = Math.max(1, Math.round(wordCount / 215));
  const diff = wordCount - bp.targetWords;
  const pctDiff = bp.targetWords > 0 ? Math.abs(diff) / bp.targetWords : 0;
  const isOnTarget = wordCount > 0 && pctDiff <= 0.15;

  const progressPct = Math.min(
    92,
    Math.round(12 + 80 * (1 - Math.exp(-loadingElapsedSec / 5)))
  );

  const handleCopyAllSeo = () => {
    const bundle = [
      `TITLE: ${selectedTitle}`,
      `URL SLUG: https://dailyscatter.co.za/${seo.slug}`,
      `FOCUS KEYPHRASE: ${seo.focusKeyphrase}`,
      `SECONDARY KEYWORDS: ${(seo.secondaryKeywords || []).join(", ")}`,
      `META TITLE: ${seo.metaTitle}`,
      `META DESCRIPTION: ${seo.metaDescription}`,
      `FEATURED IMAGE ALT: ${seo.featuredImageAlt}`,
      `FEATURED IMAGE PROMPT: ${seo.featuredImagePrompt}`,
      `SOCIAL CAPTION:\n${seo.socialCaption}`,
    ].join("\n\n");
    onCopyText(bundle, "All SEO Assets");
  };

  return (
    <section className="lg:col-span-8 space-y-5">
      <PipelineStepper
        currentStep={currentStep}
        maxUnlockedStep={maxUnlockedStep}
        onSelectStep={onSelectStep}
      />

      {/* Loading State */}
      {isLoading && (
        <div className="bg-white rounded-2xl border border-stone-200/90 p-8 sm:p-10 text-center space-y-5">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-indigo-50 text-indigo-700">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-zinc-900">{loadingTitle}</h3>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">{loadingSub}</p>
          </div>
          <div className="max-w-xs mx-auto space-y-2">
            <div className="h-1.5 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-700 rounded-full transition-all duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-zinc-400">
              <span>
                {loadingElapsedSec < 2
                  ? "Preparing brief"
                  : loadingElapsedSec < 6
                  ? "Drafting copy"
                  : "Refining structure"}
              </span>
              <span className="font-mono tabular-nums">{loadingElapsedSec}s</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelGeneration}
            className="px-4 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Error State */}
      {!isLoading && errorMessage && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-rose-950">Generation Error</h4>
              <p className="text-xs text-rose-800 mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* STEP 1: TITLES */}
      {!isLoading && currentStep === 1 && (
        <div className="space-y-5">
          {titles.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200/90 p-7 sm:p-10 space-y-6">
              <div className="max-w-lg space-y-2">
                <h2 className="text-xl font-bold text-zinc-900 tracking-tight">
                  Start a new article
                </h2>
                <p className="text-sm text-zinc-500 leading-relaxed">
                  Enter a working topic in the blueprint panel on the left, pull
                  an idea from your keyword planner, or pick a ready-made brief
                  below.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SAMPLE_TOPICS.map((preset, idx) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onApplySamplePreset(idx)}
                    className="text-left p-4 rounded-xl border border-stone-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors space-y-1.5 cursor-pointer"
                  >
                    <div className="text-xs font-bold text-indigo-700">
                      {preset.label}
                    </div>
                    <div className="text-xs font-medium text-zinc-800 line-clamp-2 leading-snug">
                      {preset.topic}
                    </div>
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={onOpenPlanner}
                  className="text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  Open Keyword Planner &rarr;
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80">
              <div className="px-6 py-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-zinc-900">
                    Select a Headline
                  </h2>
                  <p className="text-xs text-zinc-500">
                    Choose an angle below and refine the working title before
                    outlining.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRegenerateTitles}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-700" />
                  <span>Regenerate</span>
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-2.5">
                {titles.map((item, idx) => {
                  const isSelected = idx === selectedTitleIndex;
                  return (
                    <button
                      key={`${item.headline}-${idx}`}
                      type="button"
                      onClick={() => onSelectTitleCard(idx)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start justify-between gap-4 cursor-pointer ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/40"
                          : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/60"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <span className="font-mono tabular-nums font-semibold text-zinc-700">
                            0{idx + 1}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-amber-700">
                            {item.angleTag || "Editorial Angle"}
                          </span>
                        </div>
                        <div className="text-sm sm:text-base font-bold text-zinc-900 leading-snug">
                          {item.headline}
                        </div>
                        <p className="text-xs text-zinc-500 leading-relaxed">
                          {item.whyItHooks}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${
                          isSelected
                            ? "border-indigo-700 bg-indigo-700 text-white"
                            : "border-stone-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-5 sm:p-6 bg-stone-50/60 space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="selectedTitleInput"
                    className="text-xs font-semibold text-zinc-700"
                  >
                    Working Title
                  </label>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      selectedTitle.length > 68
                        ? "text-amber-700 font-semibold"
                        : "text-zinc-500"
                    }`}
                  >
                    {selectedTitle.length} chars
                  </span>
                </div>
                <input
                  id="selectedTitleInput"
                  type="text"
                  value={selectedTitle}
                  onChange={(e) => onChangeWorkingTitle(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm sm:text-base font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={onBuildOutline}
                    className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Build Outline</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: OUTLINE */}
      {!isLoading && currentStep === 2 && (
        <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80">
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <h2 className="text-base font-bold text-zinc-900">
                  Article Outline
                </h2>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-indigo-700 font-semibold">
                  {bp.targetWords.toLocaleString()}w · {sectionCount} H2s (~
                  {bodyBudget}w each)
                </span>
              </div>
              <p className="text-xs text-zinc-500 truncate">{selectedTitle}</p>
            </div>
            <button
              type="button"
              onClick={onRegenerateOutline}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors self-start cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-700" />
              <span>Regenerate</span>
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Opening Hook */}
            <div className="space-y-1.5">
              <label
                htmlFor="outlineHookInput"
                className="text-xs font-semibold text-zinc-700 block"
              >
                Opening Hook
              </label>
              <textarea
                id="outlineHookInput"
                rows={2}
                value={outline.hook}
                onChange={(e) =>
                  onChangeOutline({ ...outline, hook: e.target.value })
                }
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 focus:bg-white px-3.5 py-2.5 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            {/* H2 Sections */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700">
                  Sections &amp; Key Points
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeOutline({
                      ...outline,
                      sections: [
                        ...outline.sections,
                        {
                          h2: "New Section",
                          points: ["Key point or everyday example"],
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Section</span>
                </button>
              </div>

              <div className="divide-y divide-stone-200/80 border border-stone-200 rounded-xl overflow-hidden">
                {outline.sections.map((sec, secIdx) => (
                  <div key={secIdx} className="p-4 bg-white space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono tabular-nums font-bold text-indigo-700 shrink-0 w-9">
                        H2.{secIdx + 1}
                      </span>
                      <input
                        type="text"
                        value={sec.h2}
                        onChange={(e) => {
                          const next = [...outline.sections];
                          next[secIdx] = { ...next[secIdx], h2: e.target.value };
                          onChangeOutline({ ...outline, sections: next });
                        }}
                        className="flex-1 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={secIdx === 0}
                          onClick={() => {
                            const next = [...outline.sections];
                            [next[secIdx - 1], next[secIdx]] = [
                              next[secIdx],
                              next[secIdx - 1],
                            ];
                            onChangeOutline({ ...outline, sections: next });
                          }}
                          className="px-2 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-600 hover:bg-stone-50 disabled:opacity-35 cursor-pointer"
                          aria-label="Move section up"
                        >
                          &uarr;
                        </button>
                        <button
                          type="button"
                          disabled={secIdx === outline.sections.length - 1}
                          onClick={() => {
                            const next = [...outline.sections];
                            [next[secIdx], next[secIdx + 1]] = [
                              next[secIdx + 1],
                              next[secIdx],
                            ];
                            onChangeOutline({ ...outline, sections: next });
                          }}
                          className="px-2 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-zinc-600 hover:bg-stone-50 disabled:opacity-35 cursor-pointer"
                          aria-label="Move section down"
                        >
                          &darr;
                        </button>
                        <button
                          type="button"
                          disabled={outline.sections.length <= 1}
                          onClick={() => {
                            const next = outline.sections.filter(
                              (_, i) => i !== secIdx
                            );
                            onChangeOutline({ ...outline, sections: next });
                          }}
                          className="p-1.5 rounded-lg border border-stone-200 text-zinc-400 hover:text-rose-600 hover:border-rose-200 disabled:opacity-35 cursor-pointer"
                          aria-label="Remove section"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="pl-9 space-y-1.5">
                      {(sec.points || []).map((pt, ptIdx) => (
                        <div key={ptIdx} className="flex items-center gap-2">
                          <span className="text-zinc-400 text-xs select-none">
                            •
                          </span>
                          <input
                            type="text"
                            value={pt}
                            onChange={(e) => {
                              const next = [...outline.sections];
                              const pts = [...(next[secIdx].points || [])];
                              pts[ptIdx] = e.target.value;
                              next[secIdx] = { ...next[secIdx], points: pts };
                              onChangeOutline({ ...outline, sections: next });
                            }}
                            className="flex-1 rounded-lg border border-stone-200 bg-stone-50/70 focus:bg-white px-2.5 py-1.5 text-xs sm:text-sm text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...outline.sections];
                              const pts = (next[secIdx].points || []).filter(
                                (_, i) => i !== ptIdx
                              );
                              next[secIdx] = { ...next[secIdx], points: pts };
                              onChangeOutline({ ...outline, sections: next });
                            }}
                            className="px-1.5 py-1 text-zinc-400 hover:text-rose-600 text-xs cursor-pointer"
                            aria-label="Remove point"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...outline.sections];
                          next[secIdx] = {
                            ...next[secIdx],
                            points: [
                              ...(next[secIdx].points || []),
                              "Additional detail",
                            ],
                          };
                          onChangeOutline({ ...outline, sections: next });
                        }}
                        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 pt-0.5 cursor-pointer"
                      >
                        + Add Point
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Conclusion */}
            <div className="space-y-1.5">
              <label
                htmlFor="outlineConclusionInput"
                className="text-xs font-semibold text-zinc-700 block"
              >
                Conclusion Takeaway
              </label>
              <textarea
                id="outlineConclusionInput"
                rows={2}
                value={outline.conclusion}
                onChange={(e) =>
                  onChangeOutline({ ...outline, conclusion: e.target.value })
                }
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 focus:bg-white px-3.5 py-2.5 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          <div className="px-6 py-4 bg-stone-50/60 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectStep(1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Titles</span>
            </button>
            <button
              type="button"
              onClick={onWriteArticle}
              className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Write Article</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: FULL ARTICLE */}
      {!isLoading && currentStep === 3 && (
        <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 space-y-0.5">
                <h2 className="text-sm sm:text-base font-bold text-zinc-900 truncate">
                  {selectedTitle}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <span className="font-mono tabular-nums font-semibold text-zinc-800">
                    {wordCount.toLocaleString()} words
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-medium ${
                      isOnTarget ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {wordCount === 0
                      ? `${bp.targetWords.toLocaleString()}w target`
                      : isOnTarget
                      ? `On Target (${bp.targetWords.toLocaleString()}w)`
                      : `${diff > 0 ? "+" : ""}${diff}w vs target`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{readMins} min read</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onAdjustLength("expand")}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-indigo-700 transition-colors cursor-pointer"
                >
                  +300w
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustLength("tighten")}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-amber-800 transition-colors cursor-pointer"
                >
                  -250w
                </button>
                <button
                  type="button"
                  onClick={onRegenerateArticle}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              {/* View Switcher */}
              <div className="inline-flex p-1 rounded-xl bg-stone-100 border border-stone-200/80 self-start">
                {(
                  [
                    { id: "preview", label: "Preview" },
                    { id: "markdown", label: "Markdown" },
                    { id: "html", label: "WP HTML" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeArticleTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      articleActiveTab === tab.id
                        ? "bg-white text-zinc-900 font-bold shadow-xs"
                        : "text-zinc-600 font-medium hover:text-zinc-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onSaveToRepo}
                  className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-emerald-700 transition-colors cursor-pointer"
                >
                  Save to Repo
                </button>
                <button
                  type="button"
                  onClick={() => onCopyText(articleMarkdown, "Markdown")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy MD</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopyText(articleHtml, "WordPress HTML")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-xs font-semibold text-indigo-800 transition-colors cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>Copy HTML</span>
                </button>
              </div>
            </div>
          </div>

          {/* Preview / Markdown / HTML Body */}
          {articleActiveTab === "preview" && (
            <div className="p-6 sm:p-10">
              <div className="max-w-[68ch] mx-auto">
                <div className="mb-6 pb-3 border-b border-stone-200/80 flex items-center justify-between text-xs text-zinc-500">
                  <span>dailyscatter.co.za</span>
                  <span className="font-semibold text-indigo-700">
                    {bp.resolvedNiche}
                  </span>
                </div>
                <article
                  className="editorial-prose"
                  dangerouslySetInnerHTML={{ __html: articleHtml }}
                />
              </div>
            </div>
          )}

          {articleActiveTab === "markdown" && (
            <div className="p-5">
              <textarea
                rows={22}
                value={articleMarkdown}
                onChange={(e) => onEditMarkdown(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-zinc-950 text-zinc-100 font-mono text-xs sm:text-sm p-4 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          )}

          {articleActiveTab === "html" && (
            <div className="p-5">
              <textarea
                rows={22}
                value={articleHtml}
                onChange={(e) => onEditHtml(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-zinc-950 text-emerald-300 font-mono text-xs sm:text-sm p-4 leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          )}

          {/* Bottom Bar */}
          <div className="px-6 py-4 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectStep(2)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50 transition-colors self-start cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Outline</span>
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenScheduleCurrent}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-amber-700" />
                <span>Add to Calendar</span>
              </button>
              <button
                type="button"
                disabled={isSendingToWp}
                onClick={onSendToWordPress}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingToWp ? "Sending..." : "Send to WP"}</span>
              </button>
              <button
                type="button"
                onClick={onBuildSeoPack}
                className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>SEO &amp; Meta Pack</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: SEO & META */}
      {!isLoading && currentStep === 4 && (
        <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80">
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                SEO &amp; Publishing Metadata
              </h2>
              <p className="text-xs text-zinc-500">
                Search snippet, keywords, visual briefs, and WordPress sync.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRegenerateSeo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
              <button
                type="button"
                onClick={handleCopyAllSeo}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy All</span>
              </button>
            </div>
          </div>

          {/* WordPress Sync Banner */}
          {wpSyncResult && (
            <div className="px-6 py-3.5 bg-emerald-50/90 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-emerald-950">
                <span className="font-bold">WordPress Synced</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Post #{wpSyncResult.id} ({wpSyncResult.status})
                </span>
              </div>
              <a
                href={wpSyncResult.editUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors shrink-0"
              >
                Open wp-admin &rarr;
              </a>
            </div>
          )}

          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="seoFocusInput"
                    className="text-xs font-semibold text-zinc-700"
                  >
                    Focus Keyphrase
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyText(seo.focusKeyphrase, "Focus Keyphrase")
                    }
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <input
                  id="seoFocusInput"
                  type="text"
                  value={seo.focusKeyphrase}
                  onChange={(e) =>
                    onChangeSeo({ ...seo, focusKeyphrase: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="md:col-span-7 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-700">
                    Secondary Keywords (click to copy)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyText(
                        (seo.secondaryKeywords || []).join(", "),
                        "Secondary Keywords"
                      )
                    }
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Copy All
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(seo.secondaryKeywords || []).map((kw, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onCopyText(kw, "Keyword")}
                      className="px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 hover:border-indigo-300 hover:bg-indigo-50 text-xs font-medium text-zinc-700 transition-colors cursor-pointer"
                    >
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Slug */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="seoSlugInput"
                  className="text-xs font-semibold text-zinc-700"
                >
                  URL Slug
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(
                      `https://dailyscatter.co.za/${seo.slug}`,
                      "Full URL"
                    )
                  }
                  className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  Copy Full URL
                </button>
              </div>
              <div className="flex items-center rounded-xl border border-stone-300 bg-white overflow-hidden">
                <span className="px-3 py-2 bg-stone-100 text-xs font-mono text-zinc-500 border-r border-stone-200 select-none">
                  dailyscatter.co.za/
                </span>
                <input
                  id="seoSlugInput"
                  type="text"
                  value={seo.slug}
                  onChange={(e) => onChangeSeo({ ...seo, slug: e.target.value })}
                  className="flex-1 px-3 py-2 text-sm font-mono text-indigo-800 font-medium focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => onCopyText(seo.slug, "Slug")}
                  className="px-3 py-2 text-xs font-semibold text-zinc-600 hover:bg-stone-50 border-l border-stone-200 cursor-pointer"
                >
                  Copy
                </button>
              </div>
            </div>

            {/* Meta Title & Description */}
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="seoMetaTitleInput"
                      className="text-xs font-semibold text-zinc-700"
                    >
                      Meta Title
                    </label>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        seo.metaTitle.length <= 60
                          ? "text-emerald-700"
                          : "text-amber-700 font-semibold"
                      }`}
                    >
                      {seo.metaTitle.length} / 60
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopyText(seo.metaTitle, "Meta Title")}
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <input
                  id="seoMetaTitleInput"
                  type="text"
                  value={seo.metaTitle}
                  onChange={(e) =>
                    onChangeSeo({ ...seo, metaTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="seoMetaDescInput"
                      className="text-xs font-semibold text-zinc-700"
                    >
                      Meta Description
                    </label>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        seo.metaDescription.length <= 155
                          ? "text-emerald-700"
                          : "text-amber-700 font-semibold"
                      }`}
                    >
                      {seo.metaDescription.length} / 155
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyText(seo.metaDescription, "Meta Description")
                    }
                    className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                </div>
                <textarea
                  id="seoMetaDescInput"
                  rows={2}
                  value={seo.metaDescription}
                  onChange={(e) =>
                    onChangeSeo({ ...seo, metaDescription: e.target.value })
                  }
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
            </div>

            {/* Live Search Preview */}
            <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 space-y-1">
              <div className="text-[11px] font-medium text-zinc-500">
                Search Engine Preview · https://dailyscatter.co.za &rsaquo;{" "}
                {seo.slug || "your-slug"}
              </div>
              <div className="text-base font-semibold text-[#1a0dab] leading-snug">
                {seo.metaTitle || selectedTitle || "SEO Meta Title"}
              </div>
              <p className="text-xs text-zinc-600 leading-relaxed">
                {seo.metaDescription || "SEO meta description preview."}
              </p>
            </div>
          </div>

          {/* Visuals & Social */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="featuredAltInput"
                  className="text-xs font-semibold text-zinc-700"
                >
                  Featured Image Alt Text
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(seo.featuredImageAlt, "Featured Image Alt")
                  }
                  className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <input
                id="featuredAltInput"
                type="text"
                value={seo.featuredImageAlt}
                onChange={(e) =>
                  onChangeSeo({ ...seo, featuredImageAlt: e.target.value })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="featuredPromptInput"
                  className="text-xs font-semibold text-zinc-700"
                >
                  Featured Image AI Prompt (16:9 Editorial Brief)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(seo.featuredImagePrompt, "Image Prompt")
                  }
                  className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  Copy Prompt
                </button>
              </div>
              <textarea
                id="featuredPromptInput"
                rows={2}
                value={seo.featuredImagePrompt}
                onChange={(e) =>
                  onChangeSeo({ ...seo, featuredImagePrompt: e.target.value })
                }
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            {seo.inArticleImages.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-zinc-700 block">
                  In-Article Image Suggestions
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {seo.inArticleImages.map((img, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-stone-200 bg-stone-50/60 p-3.5 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-indigo-700">
                          0{i + 1}. {img.placementHint}
                        </span>
                        <button
                          type="button"
                          onClick={() => onCopyText(img.altText, "Alt Text")}
                          className="font-semibold text-zinc-600 hover:text-indigo-700 cursor-pointer"
                        >
                          Copy Alt
                        </button>
                      </div>
                      <p className="text-xs font-medium text-zinc-800">
                        {img.visualIdea}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Alt: {img.altText}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="socialCaptionInput"
                  className="text-xs font-semibold text-zinc-700"
                >
                  Social Teaser Caption
                </label>
                <button
                  type="button"
                  onClick={() => onCopyText(seo.socialCaption, "Social Caption")}
                  className="text-xs font-semibold text-indigo-700 hover:underline cursor-pointer"
                >
                  Copy
                </button>
              </div>
              <textarea
                id="socialCaptionInput"
                rows={2}
                value={seo.socialCaption}
                onChange={(e) =>
                  onChangeSeo({ ...seo, socialCaption: e.target.value })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          <div className="px-6 py-4 bg-stone-50/60 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => onSelectStep(3)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Article</span>
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenScheduleCurrent}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-amber-700" />
                <span>Add to Calendar</span>
              </button>
              <button
                type="button"
                disabled={isSendingToWp}
                onClick={onSendToWordPress}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingToWp ? "Sending..." : "Send to WP"}</span>
              </button>
              <button
                type="button"
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export (.md)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
