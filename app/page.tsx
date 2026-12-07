"use client";

import dynamic from "next/dynamic";

// Dynamic import to avoid SSR issues with IndexedDB, TipTap, etc.
const ResumeForgeApp = dynamic(
  () => import("@/components/app/resume-forge-app"),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <span className="text-sm text-zinc-400">Loading ResumeForge…</span>
        </div>
      </div>
    ),
  }
);

export default function Page() {
  return <ResumeForgeApp />;
}
