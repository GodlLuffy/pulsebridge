import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
        <p>
          © {new Date().getFullYear()} {BRAND.name}. Built with official Instagram
          OAuth &amp; Model Context Protocol (MCP).
        </p>
        <div className="flex items-center gap-6">
          <Link href="/privacy" className="hover:text-slate-900 transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-slate-900 transition-colors">
            Terms of Service
          </Link>
          <Link href="/delete-data" className="hover:text-slate-900 transition-colors">
            Delete My Data
          </Link>
        </div>
      </div>
    </footer>
  );
}
