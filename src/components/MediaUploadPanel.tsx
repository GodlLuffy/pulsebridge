"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { Check, Copy, Trash2, UploadCloud } from "lucide-react";

interface UploadedFile {
  name: string;
  publicUrl: string;
}

export function MediaUploadPanel({ userId }: { userId: string }) {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const loadFiles = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const { data, error: listErr } = await supabase.storage
      .from("instagram-media")
      .list(userId, { limit: 20, sortBy: { column: "created_at", order: "desc" } });

    if (listErr) {
      // Bucket might not exist yet before running SQL migration
      return;
    }

    const mapped = (data ?? [])
      .filter((item) => item.name && !item.name.startsWith("."))
      .map((item) => {
        const path = `${userId}/${item.name}`;
        const { data: urlData } = supabase.storage
          .from("instagram-media")
          .getPublicUrl(path);
        return { name: item.name, publicUrl: urlData.publicUrl };
      });
    setFiles(mapped);
  }, [userId]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${userId}/${Date.now()}-${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from("instagram-media")
        .upload(path, file, { upsert: false });

      if (uploadErr) throw uploadErr;
      await loadFiles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Upload failed. Make sure you ran the Phase 2 SQL migration in Supabase."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(name: string) {
    const supabase = createClient();
    await supabase.storage.from("instagram-media").remove([`${userId}/${name}`]);
    await loadFiles();
  }

  async function handleCopy(url: string) {
    await navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  }

  return (
    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Media Library (Supabase Storage)
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload photos or videos here to get a public URL that Instagram can
            publish from.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition-colors">
          <UploadCloud className="h-4 w-4" />
          {uploading ? "Uploading..." : "Upload Photo / Video"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {files.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">
          No media uploaded yet. Upload a photo or reel video to generate a public URL.
        </p>
      ) : (
        <div className="mt-5 space-y-2.5">
          {files.map((file) => (
            <div
              key={file.name}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900">
                  {file.name}
                </p>
                <p className="truncate text-xs text-slate-500">{file.publicUrl}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(file.publicUrl)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {copiedUrl === file.publicUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy URL
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(file.name)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
