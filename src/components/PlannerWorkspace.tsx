import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Loader2,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import { CalendarPost, KeywordIdea } from "../types";
import { formatDateISO } from "../utils/editorial";

interface PlannerWorkspaceProps {
  posts: CalendarPost[];
  savedKeywords: KeywordIdea[];
  keywordResults: KeywordIdea[];
  isSearchingKeywords: boolean;
  isAutoFillingMonth: boolean;
  selectedDate: string;
  currentYear: number;
  currentMonth: number;
  onSelectDate: (iso: string) => void;
  onChangeMonth: (delta: number) => void;
  onJumpToday: () => void;
  onRunKeywordResearch: (seed: string, region: string) => void;
  onToggleSaveKeyword: (kw: KeywordIdea) => void;
  onClearSavedKeywords: () => void;
  onSendKeywordToBuilder: (title: string, keyword: string) => void;
  onOpenScheduleModal: (
    isoDate: string,
    prefill?: Partial<CalendarPost>,
    existingId?: string
  ) => void;
  onLaunchPostInBuilder: (post: CalendarPost) => void;
  onAiFillMonth: (monthLabel: string) => void;
}

const INTENT_FILTERS = ["ALL", "How-To", "Informational", "Listicle", "Commercial"];

export const PlannerWorkspace: React.FC<PlannerWorkspaceProps> = ({
  posts,
  savedKeywords,
  keywordResults,
  isSearchingKeywords,
  isAutoFillingMonth,
  selectedDate,
  currentYear,
  currentMonth,
  onSelectDate,
  onChangeMonth,
  onJumpToday,
  onRunKeywordResearch,
  onToggleSaveKeyword,
  onClearSavedKeywords,
  onSendKeywordToBuilder,
  onOpenScheduleModal,
  onLaunchPostInBuilder,
  onAiFillMonth,
}) => {
  const [kwSubTab, setKwSubTab] = useState<"research" | "shortlist">("research");
  const [seedInput, setSeedInput] = useState("");
  const [regionInput, setRegionInput] = useState("South Africa (.co.za)");
  const [intentFilter, setIntentFilter] = useState("ALL");

  const filteredKeywords = useMemo(() => {
    if (intentFilter === "ALL") return keywordResults;
    return keywordResults.filter((item) =>
      (item.intent || "").toLowerCase().includes(intentFilter.toLowerCase())
    );
  }, [keywordResults, intentFilter]);

  const firstDay = new Date(currentYear, currentMonth, 1);
  const monthLabel = firstDay.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const startWeekday = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();
  const todayISO = formatDateISO(new Date());

  const calendarCells = useMemo(() => {
    const list: Array<{ iso: string; dayNum: number; isCurrentMonth: boolean }> =
      [];
    for (let i = 0; i < 42; i++) {
      let cellDate: Date;
      let isCurrentMonth = true;
      if (i < startWeekday) {
        cellDate = new Date(
          currentYear,
          currentMonth - 1,
          prevMonthDays - startWeekday + i + 1
        );
        isCurrentMonth = false;
      } else if (i >= startWeekday + daysInMonth) {
        cellDate = new Date(
          currentYear,
          currentMonth + 1,
          i - (startWeekday + daysInMonth) + 1
        );
        isCurrentMonth = false;
      } else {
        cellDate = new Date(currentYear, currentMonth, i - startWeekday + 1);
      }
      list.push({
        iso: formatDateISO(cellDate),
        dayNum: cellDate.getDate(),
        isCurrentMonth,
      });
    }
    return list;
  }, [currentYear, currentMonth, startWeekday, daysInMonth, prevMonthDays]);

  const scheduledCount = posts.filter((p) => p.status === "scheduled").length;
  const publishedCount = posts.filter((p) => p.status === "published").length;

  const selectedDayPosts = posts.filter((p) => p.date === selectedDate);
  const selectedDayDisplay = new Date(
    selectedDate + "T00:00:00"
  ).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  const upcomingQueue = useMemo(() => {
    return [...posts]
      .filter((p) => p.date >= todayISO && p.status !== "published")
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, 8);
  }, [posts, todayISO]);

  const statusChipStyles: Record<string, string> = {
    idea: "bg-stone-100 text-zinc-700 border-stone-300",
    drafted: "bg-indigo-50 text-indigo-800 border-indigo-200",
    scheduled: "bg-amber-50 text-amber-900 border-amber-300",
    published: "bg-emerald-50 text-emerald-800 border-emerald-200",
  };

  return (
    <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Section: Keyword Planner */}
      <section className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
        <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-zinc-900">Keyword Planner</h2>
            <p className="text-xs text-zinc-500">
              Discover everyday search demand and send winners straight to your
              calendar or builder.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-stone-100 border border-stone-200/80 self-start">
            <button
              type="button"
              onClick={() => setKwSubTab("research")}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                kwSubTab === "research"
                  ? "bg-white text-zinc-900 font-bold shadow-xs"
                  : "text-zinc-600 font-medium hover:text-zinc-900"
              }`}
            >
              Research
            </button>
            <button
              type="button"
              onClick={() => setKwSubTab("shortlist")}
              className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                kwSubTab === "shortlist"
                  ? "bg-white text-zinc-900 font-bold shadow-xs"
                  : "text-zinc-600 font-medium hover:text-zinc-900"
              }`}
            >
              <span>Starred</span>
              <span className="font-mono tabular-nums text-[11px] text-amber-700">
                {savedKeywords.length}
              </span>
            </button>
          </div>
        </div>

        {kwSubTab === "research" ? (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-6">
                <label
                  htmlFor="kwSeedInput"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Seed Topic
                </label>
                <input
                  id="kwSeedInput"
                  type="text"
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onRunKeywordResearch(seedInput, regionInput);
                    }
                  }}
                  placeholder="e.g., prepaid electricity tips, Cape Town hikes, budget meal prep..."
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="kwRegionSelect"
                  className="block text-xs font-semibold text-zinc-700 mb-1.5"
                >
                  Market
                </label>
                <select
                  id="kwRegionSelect"
                  value={regionInput}
                  onChange={(e) => setRegionInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="South Africa (.co.za)">
                    South Africa (.co.za)
                  </option>
                  <option value="Cape Town & Western Cape">
                    Cape Town &amp; WC
                  </option>
                  <option value="Johannesburg & Gauteng">
                    Johannesburg &amp; GP
                  </option>
                  <option value="Global English">Global English</option>
                </select>
              </div>

              <div className="md:col-span-3">
                <button
                  type="button"
                  disabled={isSearchingKeywords}
                  onClick={() => onRunKeywordResearch(seedInput, regionInput)}
                  className="w-full py-2 px-4 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSearchingKeywords ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                  <span>
                    {isSearchingKeywords ? "Searching..." : "Find Keywords"}
                  </span>
                </button>
              </div>
            </div>

            {keywordResults.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-stone-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  {INTENT_FILTERS.map((intent) => (
                    <button
                      key={intent}
                      type="button"
                      onClick={() => setIntentFilter(intent)}
                      className={`px-2.5 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                        intentFilter === intent
                          ? "bg-indigo-700 text-white font-semibold"
                          : "bg-stone-100 text-zinc-600 font-medium hover:bg-stone-200"
                      }`}
                    >
                      {intent === "ALL" ? "All Intents" : intent}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-mono tabular-nums text-zinc-500">
                  {filteredKeywords.length} results
                </span>
              </div>
            )}

            {isSearchingKeywords ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-40 rounded-xl border border-stone-200 bg-stone-50 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              filteredKeywords.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {filteredKeywords.map((item) => {
                    const isSaved = savedKeywords.some(
                      (k) =>
                        k.keyword.toLowerCase() === item.keyword.toLowerCase()
                    );
                    const kd = Number(item.difficulty) || 28;
                    const kdTextClass =
                      kd <= 30
                        ? "text-emerald-700"
                        : kd <= 55
                        ? "text-amber-700"
                        : "text-rose-700";

                    return (
                      <div
                        key={item.keyword}
                        className="rounded-xl border border-stone-200 bg-white hover:border-indigo-300 p-4 flex flex-col justify-between gap-3 transition-colors"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-indigo-700">
                              {item.intent || "How-To"}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleSaveKeyword(item)}
                              aria-label="Star keyword"
                              className="p-1 rounded-md hover:bg-stone-100 transition-colors cursor-pointer"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  isSaved
                                    ? "fill-amber-400 text-amber-500"
                                    : "text-zinc-300 hover:text-amber-400"
                                }`}
                              />
                            </button>
                          </div>

                          <div className="text-sm font-bold text-zinc-900 leading-snug">
                            {item.keyword}
                          </div>

                          <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono tabular-nums">
                            <span>{item.monthlyVolume || "800 / mo"}</span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-semibold ${kdTextClass}`}>
                              KD {kd}
                            </span>
                          </div>

                          <p className="text-xs text-zinc-600 line-clamp-2 pt-0.5">
                            &ldquo;{item.suggestedTitle}&rdquo;
                          </p>
                        </div>

                        <div className="pt-2.5 border-t border-stone-100 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenScheduleModal(selectedDate, {
                                title: item.suggestedTitle || item.keyword,
                                keyword: item.keyword,
                                status: "idea",
                              })
                            }
                            className="flex-1 py-1.5 px-2 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Schedule
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSendKeywordToBuilder(
                                item.suggestedTitle,
                                item.keyword
                              )
                            }
                            className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Write Now
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </div>
        ) : (
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-600">
                Starred Keywords ({savedKeywords.length})
              </span>
              {savedKeywords.length > 0 && (
                <button
                  type="button"
                  onClick={onClearSavedKeywords}
                  className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {savedKeywords.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-400">
                No starred keywords yet. Star ideas from the Research tab to
                save them here.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {savedKeywords.map((item) => (
                  <div
                    key={item.keyword}
                    className="rounded-xl border border-stone-200 bg-stone-50/50 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-amber-800">
                          {item.intent}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleSaveKeyword(item)}
                          className="font-semibold text-rose-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="text-sm font-bold text-zinc-900">
                        {item.keyword}
                      </div>
                      <p className="text-xs text-zinc-600 line-clamp-2">
                        {item.suggestedTitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenScheduleModal(selectedDate, {
                            title: item.suggestedTitle || item.keyword,
                            keyword: item.keyword,
                            status: "idea",
                          })
                        }
                        className="flex-1 py-1.5 px-2 rounded-lg border border-stone-200 bg-white text-zinc-800 text-xs font-semibold cursor-pointer"
                      >
                        Schedule
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSendKeywordToBuilder(
                            item.suggestedTitle,
                            item.keyword
                          )
                        }
                        className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Write Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom Section: Monthly Editorial Calendar & Agenda */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200/90 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-stone-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeMonth(-1)}
                aria-label="Previous Month"
                className="w-8 h-8 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 flex items-center justify-center text-zinc-700 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <h2 className="text-sm sm:text-base font-bold text-zinc-900 min-w-[140px] text-center">
                {monthLabel}
              </h2>
              <button
                type="button"
                onClick={() => onChangeMonth(1)}
                aria-label="Next Month"
                className="w-8 h-8 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 flex items-center justify-center text-zinc-700 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onJumpToday}
                className="px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
              >
                Today
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isAutoFillingMonth}
                onClick={() => onAiFillMonth(monthLabel)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                {isAutoFillingMonth ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-700" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                )}
                <span>
                  {isAutoFillingMonth ? "Filling..." : "AI Fill 4 Slots"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenScheduleModal(selectedDate)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                <span>New Slot</span>
              </button>
            </div>
          </div>

          <div className="px-5 py-2.5 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
            <div className="flex flex-wrap items-center gap-3">
              <span>Idea</span>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-700 font-medium">Drafted</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-700 font-medium">Scheduled</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-medium">Published</span>
            </div>
            <div className="font-mono tabular-nums text-zinc-600">
              {scheduledCount} Scheduled · {publishedCount} Published
            </div>
          </div>

          <div className="grid grid-cols-7 bg-stone-50 border-b border-stone-200 text-center py-2 text-[11px] font-semibold text-zinc-500">
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
            <div>Sun</div>
          </div>

          <div className="grid grid-cols-7 bg-stone-200 gap-px">
            {calendarCells.map((cell) => {
              const isToday = cell.iso === todayISO;
              const isSelected = cell.iso === selectedDate;
              const dayPosts = posts.filter((p) => p.date === cell.iso);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => onSelectDate(cell.iso)}
                  className={`min-h-[84px] sm:min-h-[96px] p-1.5 text-left transition-colors flex flex-col justify-between cursor-pointer ${
                    cell.isCurrentMonth
                      ? "bg-white hover:bg-indigo-50/30"
                      : "bg-stone-50/90 text-zinc-400"
                  } ${
                    isSelected
                      ? "ring-2 ring-inset ring-indigo-600 bg-indigo-50/20"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-mono tabular-nums flex items-center justify-center ${
                        isToday
                          ? "bg-indigo-700 text-white font-bold"
                          : cell.isCurrentMonth
                          ? "text-zinc-800 font-semibold"
                          : "text-zinc-400"
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                  </div>
                  <div className="space-y-1 mt-1 w-full">
                    {dayPosts.slice(0, 2).map((p) => (
                      <div
                        key={p.id}
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold truncate ${
                          statusChipStyles[p.status] || statusChipStyles.idea
                        }`}
                      >
                        {p.title}
                      </div>
                    ))}
                    {dayPosts.length > 2 && (
                      <div className="text-[10px] font-semibold text-indigo-700 pl-0.5 tabular-nums">
                        +{dayPosts.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Day Agenda & Upcoming Queue */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-22">
          <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
            <div className="px-4 py-3.5 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-indigo-700">
                  Selected Date
                </div>
                <h3 className="text-sm font-bold text-zinc-900">
                  {selectedDayDisplay}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenScheduleModal(selectedDate)}
                className="px-3 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                + Add
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              {selectedDayPosts.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-5">
                  No posts scheduled for this date.
                </p>
              ) : (
                selectedDayPosts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className="font-semibold text-zinc-700 capitalize">
                        {p.status}
                      </span>
                      <span className="font-mono tabular-nums">
                        {p.time || "08:00"}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-zinc-900 leading-snug">
                      {p.title}
                    </div>
                    {p.keyword && (
                      <div className="text-[11px] font-medium text-indigo-700 truncate">
                        Keyphrase: {p.keyword}
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenScheduleModal(selectedDate, undefined, p.id)
                        }
                        className="px-2.5 py-1 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-semibold text-zinc-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchPostInBuilder(p)}
                        className="px-3 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Draft &rarr;
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200/90 divide-y divide-stone-200/80 overflow-hidden">
            <div className="px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-900">
                Upcoming Queue
              </h3>
              <span className="text-xs font-mono tabular-nums text-zinc-500">
                {upcomingQueue.length} posts
              </span>
            </div>
            <div className="p-3.5 space-y-2 max-h-72 overflow-y-auto">
              {upcomingQueue.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-4">
                  Queue is empty.
                </p>
              ) : (
                upcomingQueue.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectDate(p.date)}
                    className="w-full text-left p-2.5 rounded-xl border border-stone-200 hover:border-indigo-300 bg-white flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 truncate">
                        {p.title}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-zinc-500 capitalize">
                        {p.date} · {p.status}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-indigo-700 shrink-0">
                      &rarr;
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
};
