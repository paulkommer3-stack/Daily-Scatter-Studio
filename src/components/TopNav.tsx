import React from "react";
import { Plus } from "lucide-react";
import { WorkspaceTab } from "../types";

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  calendarQueueCount: number;
  repoCount: number;
  onNewPost: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  calendarQueueCount,
  repoCount,
  onNewPost,
}) => {
  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    count?: number;
  }> = [
    { id: "builder", label: "Builder" },
    {
      id: "planner",
      label: "Planner",
      count: calendarQueueCount > 0 ? calendarQueueCount : undefined,
    },
    {
      id: "repository",
      label: "Repository",
      count: repoCount > 0 ? repoCount : undefined,
    },
    { id: "settings", label: "Settings" },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-stone-200/90">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab("builder")}
          className="text-base sm:text-lg font-extrabold tracking-tight text-zinc-900 hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded-md"
        >
          Daily Scatter Studio
        </button>

        {/* Zone 2: Clean Typographic Navigation Links */}
        <nav
          aria-label="Primary Workspace Navigation"
          className="flex items-center gap-5 sm:gap-7 overflow-x-auto h-full"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative h-full inline-flex items-center gap-1.5 text-xs sm:text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  isActive
                    ? "font-bold text-zinc-950"
                    : "font-medium text-zinc-500 hover:text-zinc-900"
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span
                    className={`tabular-nums text-[11px] font-mono ${
                      isActive ? "text-indigo-700 font-semibold" : "text-zinc-400"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-700 rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onNewPost}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Post</span>
          </button>
        </div>
      </div>
    </header>
  );
};
