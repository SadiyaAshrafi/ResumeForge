"use client";

import * as React from "react";
import { useResumeStore } from "@/lib/store";
import { AlertCircle, Check, CircleHelp, FileText, Home, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { CloudAccountControls } from "@/components/account/cloud-account-controls";

export function Topbar({
  onGoHome,
  onOpenSettings,
  onOpenHelp,
}: {
  onGoHome?: () => void;
  onOpenSettings?: () => void;
  onOpenHelp?: () => void;
}) {
  const isSaving = useResumeStore((s) => s.isSaving);
  const saveError = useResumeStore((s) => s.saveError);
  const resume = useResumeStore((s) => s.resume);
  const allResumes = useResumeStore((s) => s.allResumes);
  const switchResume = useResumeStore((s) => s.switchResume);
  const persist = useResumeStore((s) => s.persist);
  const name = useResumeStore((s) => s.resume.personalInfo.fullName);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "RF";

  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#e4e9e1] bg-[#f7f8f2]/85 px-4 py-2.5 backdrop-blur-xl sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/85">
      <div className="hidden items-center gap-2 text-xs text-zinc-400 sm:flex">
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e7efe4] text-[#42684b] transition hover:bg-[#d7e5d2]"
            title="Back to Welcome page"
            aria-label="Back to Welcome page"
          >
            <Home className="h-4 w-4" />
          </button>
        )}
        {!onGoHome && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e7efe4] text-[#42684b]">
            <FileText className="h-4 w-4" />
          </span>
        )}
        <span className="ml-1">Workspace</span>
        <span className="text-[#b8c2b5]">/</span>
        <strong className="text-[#345543] dark:text-zinc-200">
          Resume studio
        </strong>
      </div>
      <div className="flex max-w-full flex-wrap items-center justify-end gap-2 sm:gap-3">
        <nav className="order-first flex w-full items-center justify-between gap-3 text-[10px] font-semibold text-[#738174] sm:order-none sm:w-auto sm:justify-start lg:hidden">
          {onGoHome && (
            <button type="button" onClick={onGoHome} className="transition hover:text-[#315b43]">
              Home
            </button>
          )}
          <a href="#editor" className="transition hover:text-[#315b43]">Edit</a>
          <a href="#templates" className="transition hover:text-[#315b43]">Styles</a>
          <a href="#ats" className="transition hover:text-[#315b43]">ATS</a>
        </nav>
        <select
          aria-label="Switch resume"
          className="max-w-24 rounded-xl border border-[#dfe7dc] bg-white px-2 py-2 text-[10px] text-[#4c6553] shadow-sm sm:max-w-32 lg:hidden dark:border-zinc-700 dark:bg-zinc-900"
          value={resume.metadata.id}
          onChange={async (event) => {
            const nextResumeId = event.currentTarget.value;
            try {
              await persist();
              switchResume(nextResumeId);
            } catch {
              toast.error("Could not save this resume before switching");
            }
          }}
        >
          {allResumes.map((draft) => (
            <option key={draft.metadata.id} value={draft.metadata.id}>
              {draft.personalInfo.fullName.trim() || draft.metadata.title || "Untitled"}
            </option>
          ))}
        </select>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e3e9df] bg-white/80 px-3 py-1.5 text-[10px] text-[#778679] max-sm:h-9 max-sm:w-9 max-sm:justify-center max-sm:p-0 dark:border-zinc-700 dark:bg-zinc-900">
          <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${saveError ? "bg-red-50 text-red-600" : "bg-[#edf3e6] text-[#567c55]"}`}>
            {saveError ? (
              <AlertCircle className="h-3 w-3" />
            ) : (
              !isSaving && <Check className="h-2.5 w-2.5" />
            )}
          </span>
          <span className="max-sm:hidden">
            {isSaving ? "Saving…" : saveError ? "Save failed" : "Saved on this device"}
          </span>
        </span>
        <CloudAccountControls />
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e3e9df] bg-white/70 text-[#7b8b7b] transition hover:bg-[#eaf0e7] hover:text-[#315b43] dark:border-zinc-700 dark:bg-zinc-900"
            aria-label="Workspace settings & privacy"
            title="Workspace settings & privacy"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onOpenHelp}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e3e9df] bg-white/70 text-[#7b8b7b] transition hover:bg-[#eaf0e7] hover:text-[#315b43] dark:border-zinc-700 dark:bg-zinc-900"
          aria-label="Feature guide & help"
          title="Feature guide & help"
        >
          <CircleHelp className="h-4 w-4" />
        </button>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#183d31] text-[10px] font-bold text-[#d7ed77] shadow-sm">
          {initials}
        </span>
      </div>
    </header>
  );
}
