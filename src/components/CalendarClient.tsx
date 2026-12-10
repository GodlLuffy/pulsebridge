"use client";

import { useState } from "react";
import {
  CalendarDays,
  Check,
  Copy,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";

export interface CalendarDayItem {
  date: string;
  post_type: "Photo" | "Carousel" | "Reel" | "Story";
  topic: string;
  caption: string;
  hashtags: string[];
  best_time: string;
  best_time_is_suggestion?: boolean;
  monetization_angle: string;
}

interface InitialCalendar {
  niche: string;
  offer: string;
  items: CalendarDayItem[];
  updated_at: string | null;
}

const SAMPLE_PROMPT = "Create a 30 day calendar to grow my business profile";

export function CalendarClient({ initial }: { initial: InitialCalendar }) {
  const [niche, setNiche] = useState(initial.niche);
  const [offer, setOffer] = useState(initial.offer);
  const [items, setItems] = useState<CalendarDayItem[]>(initial.items);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  function updateItem(index: number, patch: Partial<CalendarDayItem>) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  function addDay() {
    const nextDate = new Date(Date.now() + items.length * 86400000)
      .toISOString()
      .slice(0, 10);
    setItems((prev) => [
      ...prev,
      {
        date: nextDate,
        post_type: "Reel",
        topic: "",
        caption: "",
        hashtags: [],
        best_time: "6:00 PM",
        best_time_is_suggestion: true,
        monetization_angle: "",
      },
    ]);
  }

  function removeDay(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/calendar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ niche, offer, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save calendar.");
      setSavedMsg("Calendar saved!");
      setTimeout(() => setSavedMsg(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save calendar.");
    } finally {
      setSaving(false);
    }
  }

  async function copyPrompt() {
    await navigator.clipboard.writeText(SAMPLE_PROMPT);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* AI Prompt Helper Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Generate or update your 30-day plan with Claude or Antigravity
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Say: <code className="rounded bg-white px-1.5 py-0.5">&ldquo;{SAMPLE_PROMPT}&rdquo;</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={copyPrompt}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            {copiedPrompt ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Copied Prompt
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Prompt
              </>
            )}
          </button>
        </div>
      </div>

      {/* Niche & Offer Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Niche / Topic
            </label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="e.g. Web Development & SaaS"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              What You Sell / Offer
            </label>
            <input
              type="text"
              value={offer}
              onChange={(e) => setOffer(e.target.value)}
              placeholder="e.g. Custom Next.js websites & AI automation"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CalendarDays className="h-4 w-4 text-violet-600" />
            <span>{items.length} day(s) in plan · Monetization angles are ideas only (no income guarantees).</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={addDay}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Day
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        {savedMsg && (
          <p className="mt-3 text-xs font-semibold text-emerald-600">{savedMsg}</p>
        )}
        {error && <p className="mt-3 text-xs font-semibold text-rose-600">{error}</p>}
      </div>

      {/* Calendar Day Cards */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">
            No 30-day calendar saved yet.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ask Claude or Antigravity to create one, or click <strong>Add Day</strong> above.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item, idx) => (
            <div
              key={`${item.date}-${idx}`}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                    Day {idx + 1}
                  </span>
                  <input
                    type="date"
                    value={item.date}
                    onChange={(e) => updateItem(idx, { date: e.target.value })}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700"
                  />
                  <select
                    value={item.post_type}
                    onChange={(e) =>
                      updateItem(idx, {
                        post_type: e.target.value as CalendarDayItem["post_type"],
                      })
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                  >
                    <option value="Reel">Reel</option>
                    <option value="Carousel">Carousel</option>
                    <option value="Photo">Photo</option>
                    <option value="Story">Story</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeDay(idx)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove day"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-400">
                  Topic
                </label>
                <input
                  type="text"
                  value={item.topic}
                  onChange={(e) => updateItem(idx, { topic: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-400">
                  Caption
                </label>
                <textarea
                  rows={3}
                  value={item.caption}
                  onChange={(e) => updateItem(idx, { caption: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-slate-400">
                    Hashtags
                  </label>
                  <input
                    type="text"
                    value={item.hashtags.join(" ")}
                    onChange={(e) =>
                      updateItem(idx, {
                        hashtags: e.target.value
                          .split(/[\s,]+/)
                          .filter(Boolean),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold uppercase text-slate-400">
                      Best Time
                    </label>
                    {item.best_time_is_suggestion !== false && (
                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 border border-amber-200">
                        Suggestion to test
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={item.best_time}
                    onChange={(e) => updateItem(idx, { best_time: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-400">
                  How It Helps Earn Money (Idea)
                </label>
                <input
                  type="text"
                  value={item.monetization_angle}
                  onChange={(e) =>
                    updateItem(idx, { monetization_angle: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
