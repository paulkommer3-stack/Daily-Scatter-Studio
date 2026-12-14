import React, { useState } from "react";
import { Download, Eye, EyeOff, RotateCcw } from "lucide-react";
import { WP_CORS_PHP_SNIPPET } from "../constants";
import { GeminiModelOption, WordPressConfig } from "../types";

interface SettingsWorkspaceProps {
  preferredModel: GeminiModelOption;
  onChangePreferredModel: (model: GeminiModelOption) => void;
  wpConfig: WordPressConfig;
  onSaveWpConfig: (cfg: WordPressConfig) => void;
  onTestWordPress: (cfg: WordPressConfig) => Promise<{ ok: boolean; title: string; detail: string }>;
  onClearWordPress: () => void;
  canExportActive: boolean;
  onExportActiveMarkdown: () => void;
  onOpenResetModal: () => void;
  onCopyText: (text: string, label: string) => void;
}

export const SettingsWorkspace: React.FC<SettingsWorkspaceProps> = ({
  preferredModel,
  onChangePreferredModel,
  wpConfig,
  onSaveWpConfig,
  onTestWordPress,
  onClearWordPress,
  canExportActive,
  onExportActiveMarkdown,
  onOpenResetModal,
  onCopyText,
}) => {
  const [localWp, setLocalWp] = useState<WordPressConfig>(wpConfig);
  const [showWpPass, setShowWpPass] = useState(false);
  const [isTestingWp, setIsTestingWp] = useState(false);
  const [wpTestFeedback, setWpTestFeedback] = useState<{
    ok: boolean;
    title: string;
    detail: string;
  } | null>(null);

  const isWpLinked = Boolean(
    wpConfig.siteUrl && wpConfig.username && wpConfig.appPassword
  );

  const handleTestAndSaveWp = async () => {
    const cleaned: WordPressConfig = {
      ...localWp,
      siteUrl: (localWp.siteUrl || "https://dailyscatter.co.za")
        .trim()
        .replace(/\/+$/, ""),
      username: localWp.username.trim(),
      appPassword: localWp.appPassword.trim(),
    };
    setLocalWp(cleaned);
    onSaveWpConfig(cleaned);
    setIsTestingWp(true);
    const result = await onTestWordPress(cleaned);
    setWpTestFeedback(result);
    setIsTestingWp(false);
  };

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Workspace Actions */}
      <section className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900">
              Editorial Preferences &amp; Workspace
            </h2>
            <p className="text-xs text-zinc-500">
              Choose your drafting engine speed and manage the active post.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label
              htmlFor="modelPreferenceSelect"
              className="block text-xs font-semibold text-zinc-700 mb-1.5"
            >
              Drafting Model
            </label>
            <select
              id="modelPreferenceSelect"
              value={preferredModel}
              onChange={(e) =>
                onChangePreferredModel(e.target.value as GeminiModelOption)
              }
              className="w-full sm:w-80 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="gemini-4-hydrogen">
                Gemini Flash (Balanced Quality &amp; Speed)
              </option>
              <option value="gemini-3.1-flash-lite">
                Gemini Flash Lite (Fastest Drafting)
              </option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-100">
            <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-zinc-900">
                  Export Active Package (.md)
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Download title, SEO frontmatter, and full Markdown draft.
                </p>
              </div>
              <button
                type="button"
                disabled={!canExportActive}
                onClick={onExportActiveMarkdown}
                className="w-full py-2 px-4 rounded-xl text-xs font-semibold border border-stone-300 bg-white text-zinc-800 hover:bg-stone-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-700" />
                <span>Export (.md)</span>
              </button>
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-zinc-900">
                  Start Fresh Post
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Reset the current builder pipeline for a brand-new topic.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenResetModal}
                className="w-full py-2 px-4 rounded-xl text-xs font-semibold border border-stone-300 bg-white text-zinc-800 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Post</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* WordPress REST API Configuration */}
      <section className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-zinc-900">
              WordPress REST API
            </h2>
            <p className="text-xs text-zinc-500">
              Push completed drafts directly to your WordPress site via
              Application Passwords.
            </p>
          </div>
          <span
            className={`text-xs font-semibold ${
              isWpLinked ? "text-emerald-700" : "text-zinc-500"
            }`}
          >
            {isWpLinked ? "Linked" : "Not Linked"}
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="wpSiteUrlInput"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Site URL
              </label>
              <input
                id="wpSiteUrlInput"
                type="url"
                value={localWp.siteUrl}
                onChange={(e) =>
                  setLocalWp({ ...localWp, siteUrl: e.target.value })
                }
                placeholder="https://dailyscatter.co.za"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label
                htmlFor="wpPostStatusSelect"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Default Post Status
              </label>
              <select
                id="wpPostStatusSelect"
                value={localWp.status}
                onChange={(e) =>
                  setLocalWp({
                    ...localWp,
                    status: e.target.value === "publish" ? "publish" : "draft",
                  })
                }
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              >
                <option value="draft">Draft</option>
                <option value="publish">Publish Immediately</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="wpUsernameInput"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                WordPress Username
              </label>
              <input
                id="wpUsernameInput"
                type="text"
                autoComplete="off"
                value={localWp.username}
                onChange={(e) =>
                  setLocalWp({ ...localWp, username: e.target.value })
                }
                placeholder="wp-admin username"
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>

            <div>
              <label
                htmlFor="wpAppPasswordInput"
                className="block text-xs font-semibold text-zinc-700 mb-1.5"
              >
                Application Password
              </label>
              <div className="relative">
                <input
                  id="wpAppPasswordInput"
                  type={showWpPass ? "text" : "password"}
                  autoComplete="new-password"
                  spellCheck={false}
                  value={localWp.appPassword}
                  onChange={(e) =>
                    setLocalWp({ ...localWp, appPassword: e.target.value })
                  }
                  placeholder="xxxx xxxx xxxx xxxx"
                  className="w-full rounded-xl border border-stone-300 bg-white pl-3 pr-10 py-2 text-sm font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
                <button
                  type="button"
                  onClick={() => setShowWpPass((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                >
                  {showWpPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {wpTestFeedback && (
            <div
              className={`rounded-xl border p-3.5 text-xs space-y-0.5 ${
                wpTestFeedback.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                  : "border-amber-200 bg-amber-50 text-amber-950"
              }`}
            >
              <div className="font-bold">{wpTestFeedback.title}</div>
              <p className="text-[11px] opacity-90">{wpTestFeedback.detail}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setLocalWp({
                    siteUrl: "https://dailyscatter.co.za",
                    username: "",
                    appPassword: "",
                    status: "draft",
                  });
                  setWpTestFeedback(null);
                  onClearWordPress();
                }}
                className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Disconnect
              </button>
              <button
                type="button"
                onClick={() =>
                  onCopyText(WP_CORS_PHP_SNIPPET, "WordPress CORS PHP")
                }
                className="px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
              >
                Copy CORS PHP
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSaveWpConfig(localWp)}
                className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                disabled={isTestingWp}
                onClick={handleTestAndSaveWp}
                className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                {isTestingWp ? "Testing..." : "Save & Test WordPress"}
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
};
