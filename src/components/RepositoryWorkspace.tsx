import React, { useMemo, useState } from "react";
import { Archive, Download, X } from "lucide-react";
import { RepoArticle } from "../types";
import { downloadTextFile, formatDateISO } from "../utils/editorial";

interface RepositoryWorkspaceProps {
  articles: RepoArticle[];
  onLoadIntoBuilder: (article: RepoArticle) => void;
  onDeleteArticle: (id: string) => void;
  onOpenBuilder: () => void;
  onCopyText: (text: string, label: string) => void;
  onNotify: (msg: string, type?: "success" | "error" | "info") => void;
}

export const RepositoryWorkspace: React.FC<RepositoryWorkspaceProps> = ({
  articles,
  onLoadIntoBuilder,
  onDeleteArticle,
  onOpenBuilder,
  onCopyText,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [nicheFilter, setNicheFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [previewArticle, setPreviewArticle] = useState<RepoArticle | null>(null);

  const uniqueNiches = useMemo(
    () => Array.from(new Set(articles.map((a) => a.niche).filter(Boolean))),
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((item) => {
      if (nicheFilter !== "ALL" && item.niche !== nicheFilter) return false;
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.niche} ${
          item.seo?.focusKeyphrase || ""
        } ${item.article?.markdown || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, searchQuery, nicheFilter, statusFilter]);

  const handleDownloadArticle = (item: RepoArticle) => {
    const filename = `${item.seo?.slug || "dailyscatter-article"}.md`;
    downloadTextFile(filename, item.article?.markdown || "");
    onNotify(`Downloaded ${filename}`, "success");
  };

  const handleBackupJson = () => {
    if (!articles.length) {
      onNotify("Repository is empty.", "error");
      return;
    }
    const filename = `dailyscatter-repository-${formatDateISO(new Date())}.json`;
    downloadTextFile(
      filename,
      JSON.stringify(articles, null, 2),
      "application/json;charset=utf-8"
    );
    onNotify("Repository backup exported!", "success");
  };

  const statusTextColor: Record<string, string> = {
    Drafted: "text-indigo-700",
    "SEO Ready": "text-amber-700",
    "Synced to WP": "text-emerald-700",
  };

  return (
    <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <h2 className="text-base font-bold text-zinc-900">
              Article Repository
            </h2>
            <span className="text-stone-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-xs text-zinc-500">
              {articles.length} saved
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, keywords, content..."
              className="w-full sm:w-60 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />

            <select
              value={nicheFilter}
              onChange={(e) => setNicheFilter(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="ALL">All Categories</option>
              {uniqueNiches.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="ALL">All Statuses</option>
              <option value="Drafted">Drafted</option>
              <option value="SEO Ready">SEO Ready</option>
              <option value="Synced to WP">Synced to WP</option>
            </select>

            <button
              type="button"
              onClick={handleBackupJson}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup (.json)</span>
            </button>
          </div>
        </div>

        {/* Grid or Empty State */}
        <div className="p-5">
          {filteredArticles.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-stone-100 text-zinc-400 flex items-center justify-center mx-auto">
                <Archive className="w-5 h-5" />
              </div>
              <div className="text-sm font-bold text-zinc-800">
                {articles.length === 0
                  ? "No archived articles yet"
                  : "No articles match your filters"}
              </div>
              <div>
                <button
                  type="button"
                  onClick={onOpenBuilder}
                  className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Open Article Builder
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredArticles.map((item) => {
                const dateLabel = new Date(item.updatedAt).toLocaleDateString(
                  "en-ZA",
                  {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  }
                );
                const excerpt = (item.article?.markdown || "")
                  .replace(/^#+\s+.*/gm, "")
                  .replace(/[#>*_`~-]+/g, " ")
                  .trim()
                  .slice(0, 135);

                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-stone-200 bg-white hover:border-indigo-300 p-4 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span
                          className={`font-semibold ${
                            statusTextColor[item.status] || "text-indigo-700"
                          }`}
                        >
                          {item.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {item.wordCount.toLocaleString()}w
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{dateLabel}</span>
                      </div>

                      <h3 className="text-sm font-bold text-zinc-900 leading-snug line-clamp-2">
                        {item.title}
                      </h3>

                      <div className="text-xs font-medium text-zinc-500 truncate">
                        {item.niche}
                      </div>

                      <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed pt-0.5">
                        {excerpt}...
                      </p>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewArticle(item)}
                          className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                        >
                          Read
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadArticle(item)}
                          className="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-600 transition-colors cursor-pointer"
                        >
                          .md
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLoadIntoBuilder(item)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Open &rarr;
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {previewArticle && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span className="font-semibold text-indigo-700">
                    {previewArticle.status}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{previewArticle.niche}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {previewArticle.wordCount.toLocaleString()} words
                  </span>
                </div>
                <h3 className="text-base font-bold text-zinc-900 truncate">
                  {previewArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                aria-label="Close preview"
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto flex-1">
              <article
                className="editorial-prose mx-auto"
                dangerouslySetInnerHTML={{
                  __html: previewArticle.article?.wpHtml || "",
                }}
              />
            </div>

            <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onDeleteArticle(previewArticle.id);
                  setPreviewArticle(null);
                }}
                className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Delete
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(previewArticle.article?.markdown || "", "Markdown")
                  }
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  Copy MD
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadArticle(previewArticle)}
                  className="px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                >
                  Download .md
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewArticle;
                    setPreviewArticle(null);
                    onLoadIntoBuilder(target);
                  }}
                  className="px-4 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Open in Builder
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
