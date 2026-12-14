import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { CalendarPost, CalendarStatus, ToastItem } from "../types";

interface ScheduleModalProps {
  isOpen: boolean;
  initialDate: string;
  prefill?: Partial<CalendarPost>;
  editingPost?: CalendarPost | null;
  onClose: () => void;
  onSave: (post: Omit<CalendarPost, "id">, existingId?: string) => void;
  onDelete: (id: string) => void;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  initialDate,
  prefill,
  editingPost,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState("08:00");
  const [category, setCategory] = useState("Lifestyle & Everyday Hacks");
  const [status, setStatus] = useState<CalendarStatus>("scheduled");
  const [keyword, setKeyword] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (editingPost) {
      setTitle(editingPost.title);
      setDate(editingPost.date);
      setTime(editingPost.time || "08:00");
      setCategory(editingPost.category || "Lifestyle & Everyday Hacks");
      setStatus(editingPost.status || "scheduled");
      setKeyword(editingPost.keyword || "");
      setNotes(editingPost.notes || "");
    } else {
      setTitle(prefill?.title || "");
      setDate(initialDate);
      setTime("08:00");
      setCategory(prefill?.category || "Lifestyle & Everyday Hacks");
      setStatus(prefill?.status || "scheduled");
      setKeyword(prefill?.keyword || "");
      setNotes(prefill?.notes || "");
    }
  }, [isOpen, initialDate, prefill, editingPost]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(
      {
        title: title.trim(),
        date,
        time,
        category,
        status,
        keyword: keyword.trim(),
        notes: notes.trim(),
      },
      editingPost?.id
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-stone-200 max-w-md w-full shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-3.5 border-b border-stone-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-900">
            {editingPost ? "Edit Scheduled Post" : "Schedule Post"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule modal"
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label
              htmlFor="schedPostTitleInput"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Title / Topic <span className="text-rose-600">*</span>
            </label>
            <input
              id="schedPostTitleInput"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline or working topic..."
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="schedPostDateInput"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Publish Date
              </label>
              <input
                id="schedPostDateInput"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label
                htmlFor="schedPostTimeInput"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Time (SAST)
              </label>
              <input
                id="schedPostTimeInput"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="schedPostCategoryInput"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Category
              </label>
              <select
                id="schedPostCategoryInput"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="Lifestyle & Everyday Hacks">
                  Lifestyle &amp; Hacks
                </option>
                <option value="South African How-To Guides">
                  SA How-To Guides
                </option>
                <option value="Productivity & Focus">
                  Productivity &amp; Focus
                </option>
                <option value="Digital Tools & Tech Made Simple">
                  Tech Made Simple
                </option>
                <option value="Health & Practical Wellness">
                  Health &amp; Wellness
                </option>
                <option value="Personal Finance & Side Hustles">
                  Finance &amp; Hustles
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="schedPostStatusInput"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Status
              </label>
              <select
                id="schedPostStatusInput"
                value={status}
                onChange={(e) => setStatus(e.target.value as CalendarStatus)}
                className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="idea">Idea</option>
                <option value="drafted">Drafted</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="schedPostKeywordInput"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Target Keyword
            </label>
            <input
              id="schedPostKeywordInput"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Primary SEO keyphrase..."
              className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div>
            <label
              htmlFor="schedPostNotesInput"
              className="block text-xs font-semibold text-zinc-700 mb-1"
            >
              Notes
            </label>
            <textarea
              id="schedPostNotesInput"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Angle or internal notes..."
              className="w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            {editingPost && (
              <button
                type="button"
                onClick={() => onDelete(editingPost.id)}
                className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Delete
              </button>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-zinc-600 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Save Slot
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ResetModal: React.FC<ResetModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-stone-200 max-w-sm w-full p-5 shadow-xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-zinc-900">
            Start a New Post?
          </h3>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            This clears the current titles, outline, article draft, and SEO
            metadata in the builder. Saved repository articles remain untouched.
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-zinc-700 hover:bg-stone-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Reset Builder
          </button>
        </div>
      </div>
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastItem[];
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts }) => {
  const styles: Record<ToastItem["type"], string> = {
    success: "bg-emerald-950 text-white border-emerald-800",
    error: "bg-rose-950 text-white border-rose-800",
    info: "bg-zinc-900 text-white border-zinc-700",
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto px-4 py-2.5 rounded-xl border shadow-lg text-xs font-semibold ${styles[t.type]}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
};
