"use client";

import { useCallback, useEffect, useState } from "react";
import { BRAND } from "@/lib/brand";
import { Check, Copy, KeyRound, Plus, Trash2 } from "lucide-react";

interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  created_at: string;
}

export function ConnectAiClient({ mcpUrl }: { mcpUrl: string }) {
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [keyName, setKeyName] = useState("");
  const [newPlaintextKey, setNewPlaintextKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadKeys = useCallback(async () => {
    const res = await fetch("/api/keys");
    if (!res.ok) return;
    const data = await res.json();
    setKeys(data.keys ?? []);
  }, []);

  useEffect(() => {
    loadKeys();
  }, [loadKeys]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: keyName || "Antigravity Key" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create key.");
      setNewPlaintextKey(data.plaintextKey);
      setKeyName("");
      await loadKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create API key.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadKeys();
  }

  async function copyText(id: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const displayedKey = newPlaintextKey || "YOUR_API_KEY_HERE";

  const antigravityConfig = JSON.stringify(
    {
      mcpServers: {
        pulsebridge: {
          serverUrl: mcpUrl,
          headers: {
            Authorization: `Bearer ${displayedKey}`,
          },
        },
      },
    },
    null,
    2
  );

  const claudeCodeCmd = `claude mcp add --transport http pulsebridge "${mcpUrl}" --header "Authorization: Bearer ${displayedKey}"`;

  return (
    <div className="space-y-8">
      {/* MCP Endpoint Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Your MCP Server URL</h2>
        <p className="mt-1 text-sm text-slate-600">
          Stateless Streamable HTTP endpoint powered by{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            @modelcontextprotocol/server
          </code>
          .
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <code className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-mono text-slate-800 break-all">
            {mcpUrl}
          </code>
          <button
            type="button"
            onClick={() => copyText("url", mcpUrl)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {copiedId === "url" ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy URL
              </>
            )}
          </button>
        </div>
      </div>

      {/* API Keys Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-indigo-600" />
          <h2 className="text-lg font-semibold text-slate-900">API Keys</h2>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          API keys are stored hashed in PostgreSQL. Copy your new key immediately — it
          is only shown once.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {newPlaintextKey && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Save your new API key now (shown once)
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code className="flex-1 break-all rounded-lg bg-white px-3 py-2 text-xs font-mono text-slate-900 border border-emerald-200">
                {newPlaintextKey}
              </code>
              <button
                type="button"
                onClick={() => copyText("new-key", newPlaintextKey)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                {copiedId === "new-key" ? "Copied!" : "Copy Key"}
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="Key label (e.g. Antigravity Laptop)"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {loading ? "Creating..." : "Create API Key"}
          </button>
        </form>

        <div className="mt-6 space-y-2.5">
          {keys.length === 0 ? (
            <p className="text-sm text-slate-500">No API keys created yet.</p>
          ) : (
            keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{k.name}</p>
                  <p className="text-xs text-slate-500 font-mono">
                    {k.key_prefix} · Created{" "}
                    {new Date(k.created_at).toLocaleDateString()}
                    {k.last_used_at
                      ? ` · Last used ${new Date(k.last_used_at).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(k.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Copy-Paste Setup Snippets */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Antigravity Setup (`mcp_config.json`)
            </h3>
            <button
              type="button"
              onClick={() => copyText("agy", antigravityConfig)}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              {copiedId === "agy" ? "Copied!" : "Copy JSON"}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            In Antigravity: ··· → MCP Servers → Manage MCP Servers → View raw config.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100">
            {antigravityConfig}
          </pre>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">
              Claude Code Setup (CLI)
            </h3>
            <button
              type="button"
              onClick={() => copyText("claude-code", claudeCodeCmd)}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              {copiedId === "claude-code" ? "Copied!" : "Copy Command"}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Connect via CLI using your API key header.
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs text-slate-100 whitespace-pre-wrap">
            {claudeCodeCmd}
          </pre>
          <p className="mt-3 text-xs text-slate-500">
            Tip: Once connected, try asking {BRAND.name}:{" "}
            <em>&ldquo;Show my Instagram profile and recent posts.&rdquo;</em>
          </p>
        </div>
      </div>

      {/* Claude Web / App OAuth Custom Connector */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Claude Web / Desktop / Mobile (Custom Connector via OAuth 2.1)
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Supports PKCE, Client ID Metadata Documents (CIMD), and Dynamic Client
              Registration (DCR) automatically — no API key needed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyText("claude-url", mcpUrl)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            {copiedId === "claude-url" ? "Copied URL!" : "Copy Connector URL"}
          </button>
        </div>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
          <li>
            Open <strong>Claude</strong> → <strong>Settings</strong> →{" "}
            <strong>Connectors</strong> → <strong>Add custom connector</strong>.
          </li>
          <li>
            Name it <strong>{BRAND.name}</strong> and paste:{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-xs border border-indigo-200">
              {mcpUrl}
            </code>
          </li>
          <li>
            Click <strong>Connect</strong> and approve access on the {BRAND.name} OAuth
            screen!
          </li>
        </ol>
      </div>
    </div>
  );
}
