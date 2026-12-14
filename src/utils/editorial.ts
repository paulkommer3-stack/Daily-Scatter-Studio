import { BlueprintForm, SeoPack } from "../types";

export function formatDateISO(dateObj: Date): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function countWords(text: string): number {
  const cleaned = String(text || "")
    .replace(/[#>*_`~-]+/g, " ")
    .trim();
  return cleaned ? cleaned.split(/\s+/).length : 0;
}

export function getTargetWordNumber(selectedLength: string): number {
  const parsed = parseInt(String(selectedLength || "1000").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1000;
}

export function getRecommendedSectionPlan(targetWords: number): {
  sectionCount: number;
  desc: string;
} {
  if (targetWords <= 750) return { sectionCount: 3, desc: "3 H2 sections" };
  if (targetWords <= 1150) return { sectionCount: 5, desc: "5 H2 sections" };
  if (targetWords <= 1550) return { sectionCount: 6, desc: "6 H2 sections" };
  return { sectionCount: 7, desc: "7 H2 sections" };
}

export function resolveBlueprintValues(form: BlueprintForm) {
  const niche =
    form.niche === "CUSTOM"
      ? form.customNiche.trim() || "General Lifestyle"
      : form.niche;
  const audience =
    form.audience === "CUSTOM"
      ? form.customAudience.trim() || "Everyday Readers"
      : form.audience;
  const location =
    form.location === "CUSTOM"
      ? form.customLocation.trim() || "South Africa"
      : form.location;

  return {
    ...form,
    resolvedNiche: niche,
    resolvedAudience: audience,
    resolvedLocation: location,
    targetWords: getTargetWordNumber(form.selectedLength),
  };
}

function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function markdownToCleanHtml(md: string): string {
  const lines = String(md || "").split(/\r?\n/);
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  const formatInline = (txt: string) =>
    escapeHtml(txt)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`(.+?)`/g, "<code>$1</code>");

  const closeLists = () => {
    if (inUl) {
      htmlParts.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      htmlParts.push("</ol>");
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }

    if (line.startsWith("### ")) {
      closeLists();
      htmlParts.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ")) {
      closeLists();
      htmlParts.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith("# ")) {
      closeLists();
      htmlParts.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith("> ")) {
      closeLists();
      htmlParts.push(`<blockquote><p>${formatInline(line.slice(2))}</p></blockquote>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (inOl) {
        htmlParts.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push("<ul>");
        inUl = true;
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^[-*]\s+/, ""))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        htmlParts.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push("<ol>");
        inOl = true;
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ""))}</li>`);
    } else {
      closeLists();
      htmlParts.push(`<p>${formatInline(line)}</p>`);
    }
  }

  closeLists();
  return htmlParts.join("\n");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  const content = String(text ?? "");
  if (!content.trim()) return false;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(content);
      return true;
    } catch {
      // fallback below
    }
  }

  const textarea = document.createElement("textarea");
  textarea.value = content;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  document.body.removeChild(textarea);
  return copied;
}

export function downloadTextFile(filename: string, content: string, mime = "text/markdown;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function buildExportMarkdownBundle(title: string, seo: SeoPack, markdown: string): string {
  return [
    "---",
    `title: "${(title || "").replace(/"/g, '\\"')}"`,
    `slug: "${seo.slug || ""}"`,
    `focus_keyphrase: "${seo.focusKeyphrase || ""}"`,
    `meta_title: "${(seo.metaTitle || "").replace(/"/g, '\\"')}"`,
    `meta_description: "${(seo.metaDescription || "").replace(/"/g, '\\"')}"`,
    `featured_image_alt: "${(seo.featuredImageAlt || "").replace(/"/g, '\\"')}"`,
    "---",
    "",
    markdown,
  ].join("\n");
}
