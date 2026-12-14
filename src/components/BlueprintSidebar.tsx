import React, { useState } from "react";
import { ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import {
  ARTICLE_TYPE_OPTIONS,
  AUDIENCE_OPTIONS,
  CATEGORY_OPTIONS,
  EDITORIAL_PROFILES,
  LENGTH_OPTIONS,
  REGION_OPTIONS,
  TONE_OPTIONS,
} from "../constants";
import { BlueprintForm } from "../types";

interface BlueprintSidebarProps {
  form: BlueprintForm;
  onChange: (patch: Partial<BlueprintForm>) => void;
  onGenerateTitles: () => void;
  onFillSample: () => void;
  onOpenPlanner: () => void;
  isGenerating: boolean;
}

export const BlueprintSidebar: React.FC<BlueprintSidebarProps> = ({
  form,
  onChange,
  onGenerateTitles,
  onFillSample,
  onOpenPlanner,
  isGenerating,
}) => {
  const [mobileOpen, setMobileOpen] = useState(true);
  const profile =
    EDITORIAL_PROFILES[form.articleType] || EDITORIAL_PROFILES["How-To Guide"];

  const handleTypeChange = (nextType: string) => {
    const nextProfile =
      EDITORIAL_PROFILES[nextType] || EDITORIAL_PROFILES["How-To Guide"];
    onChange({
      articleType: nextType,
      tone: form.manualToneOverride ? form.tone : nextProfile.defaultTone,
    });
  };

  return (
    <aside className="lg:col-span-4 bg-white rounded-2xl border border-stone-200/90 overflow-hidden lg:sticky lg:top-22">
      <div className="px-5 py-3.5 border-b border-stone-200/80 flex items-center justify-between">
        <h2 className="text-sm font-bold text-zinc-900 tracking-tight">
          Post Blueprint
        </h2>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 px-2.5 py-1.5 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
        >
          <span>{mobileOpen ? "Hide" : "Show"}</span>
          {mobileOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      <div className={`${mobileOpen ? "block" : "hidden lg:block"} divide-y divide-stone-200/80`}>
        {/* Section 1: Topic & Editorial Angle */}
        <div className="p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="topicInput"
                className="text-xs font-semibold text-zinc-700"
              >
                Working Topic <span className="text-rose-600">*</span>
              </label>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={onOpenPlanner}
                  className="font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  Keywords
                </button>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onFillSample}
                  className="font-semibold text-indigo-700 hover:text-indigo-900 transition-colors cursor-pointer"
                >
                  Use Sample
                </button>
              </div>
            </div>
            <input
              id="topicInput"
              type="text"
              value={form.topic}
              onChange={(e) => onChange({ topic: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onGenerateTitles();
                }
              }}
              placeholder="e.g., Cut monthly electricity costs without solar..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 transition-shadow"
            />
          </div>

          <div>
            <label
              htmlFor="nicheSelect"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              Category
            </label>
            <select
              id="nicheSelect"
              value={form.niche}
              onChange={(e) => onChange({ niche: e.target.value })}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              <option value="CUSTOM">Custom Category...</option>
            </select>
            {form.niche === "CUSTOM" && (
              <input
                type="text"
                value={form.customNiche}
                onChange={(e) => onChange({ customNiche: e.target.value })}
                placeholder="Enter custom category..."
                className="mt-2 w-full rounded-xl border border-indigo-300 bg-indigo-50/30 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="articleTypeSelect"
                  className="text-xs font-semibold text-zinc-700"
                >
                  Format
                </label>
                <span className="text-[11px] font-medium text-amber-700">
                  {profile.tag}
                </span>
              </div>
              <select
                id="articleTypeSelect"
                value={form.articleType}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                {ARTICLE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="toneSelect"
                  className="text-xs font-semibold text-zinc-700"
                >
                  Voice &amp; Tone
                </label>
                <span className="text-[11px] font-medium text-zinc-500">
                  {form.manualToneOverride ? "Custom" : "Auto-matched"}
                </span>
              </div>
              <select
                id="toneSelect"
                value={form.tone}
                onChange={(e) =>
                  onChange({ tone: e.target.value, manualToneOverride: true })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                {TONE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Audience, Localization & Length */}
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
            <div>
              <label
                htmlFor="audienceSelect"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Target Audience
              </label>
              <select
                id="audienceSelect"
                value={form.audience}
                onChange={(e) => onChange({ audience: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                {AUDIENCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                <option value="CUSTOM">Custom Audience...</option>
              </select>
              {form.audience === "CUSTOM" && (
                <input
                  type="text"
                  value={form.customAudience}
                  onChange={(e) => onChange({ customAudience: e.target.value })}
                  placeholder="Enter custom audience..."
                  className="mt-2 w-full rounded-xl border border-indigo-300 bg-indigo-50/30 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="locationSelect"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Region
              </label>
              <select
                id="locationSelect"
                value={form.location}
                onChange={(e) => onChange({ location: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                {REGION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                <option value="CUSTOM">Custom Region...</option>
              </select>
              {form.location === "CUSTOM" && (
                <input
                  type="text"
                  value={form.customLocation}
                  onChange={(e) => onChange({ customLocation: e.target.value })}
                  placeholder="Enter custom region..."
                  className="mt-2 w-full rounded-xl border border-indigo-300 bg-indigo-50/30 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="localFlavorSelect"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Local Flavor
              </label>
              <select
                id="localFlavorSelect"
                value={form.localFlavor}
                onChange={(e) => onChange({ localFlavor: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="Subtle">Subtle</option>
                <option value="Balanced SA Context">Balanced Local</option>
                <option value="Proudly Local">Proudly Local</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="jargonFilterSelect"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Language Level
              </label>
              <select
                id="jargonFilterSelect"
                value={form.jargonFilter}
                onChange={(e) => onChange({ jargonFilter: e.target.value })}
                className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="Explain Every Term">Zero Jargon</option>
                <option value="Standard Everyday">Everyday Plain</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Target Word Count
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200/80">
              {LENGTH_OPTIONS.map((opt) => {
                const active = form.selectedLength === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange({ selectedLength: opt.value })}
                    className={`py-2 px-1 rounded-lg text-xs tabular-nums transition-all cursor-pointer ${
                      active
                        ? "bg-white text-indigo-700 font-bold shadow-xs"
                        : "text-zinc-600 font-medium hover:text-zinc-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="extraNotesInput"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              Angle &amp; Constraints
            </label>
            <textarea
              id="extraNotesInput"
              rows={2}
              value={form.extraNotes}
              onChange={(e) => onChange({ extraNotes: e.target.value })}
              placeholder="Specific tips, local price points, or things to avoid..."
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateTitles}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Generate Titles</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
