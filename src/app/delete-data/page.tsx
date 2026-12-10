"use client";

import { useState } from "react";
import { BRAND } from "@/lib/brand";
import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";

export default function DeleteDataPage() {
  const [confirmText, setConfirmText] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleDelete(e: React.FormEvent) {
    e.preventDefault();
    if (confirmText.trim().toUpperCase() !== "DELETE") return;

    setStatus("loading");
    setMessage(null);
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error ?? "Could not delete account data.");
        return;
      }
      setStatus("done");
      setMessage(data.message ?? "Your data deletion request has been processed.");
    } catch {
      setStatus("error");
      setMessage("Network error while processing deletion request.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 text-rose-600">
          <AlertTriangle className="h-6 w-6" />
          <h1 className="text-2xl font-bold text-slate-900">Delete My Data</h1>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          This permanently deletes your {BRAND.name} account, disconnected Instagram
          tokens, API keys, uploaded media drafts, and 30-day content calendars.
        </p>

        {status === "done" ? (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <span>{message}</span>
          </div>
        ) : (
          <form onSubmit={handleDelete} className="mt-6 space-y-4">
            {status === "error" && message && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                {message}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="confirm">
                Type <code className="rounded bg-slate-100 px-1.5 py-0.5">DELETE</code> to
                confirm
              </label>
              <input
                id="confirm"
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-rose-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={confirmText.trim().toUpperCase() !== "DELETE" || status === "loading"}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              {status === "loading" ? "Deleting..." : "Permanently Delete My Data"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
