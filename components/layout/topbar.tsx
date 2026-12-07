"use client";

import * as React from "react";
import { useResumeStore } from "@/lib/store";
import { AlertCircle, Check, CircleHelp } from "lucide-react";
import { toast } from "sonner";
import { CloudAccountControls } from "@/components/account/cloud-account-controls";

export function Topbar() {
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
    <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-zinc-200 bg-white/80 px-4 py-2 backdrop-blur sm:px-6 dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="hidden items-center gap-2 text-xs text-zinc-400 sm:flex">
        <span>Workspace</span>
        <span className="text-zinc-300">/</span>
        <strong className="text-zinc-700 dark:text-zinc-200">
          Resume builder
        </strong>
      </div>
      <div className="flex items-center gap-4">
        <nav className="flex items-center gap-3 text-[10px] font-medium text-zinc-500 lg:hidden">
          <a href="#editor" className="transition hover:text-blue-600">Edit</a>
          <a href="#templates" className="transition hover:text-blue-600">Styles</a>
          <a href="#ats" className="transition hover:text-blue-600">ATS</a>
        </nav>
        <select
          aria-label="Switch resume"
          className="max-w-28 rounded border border-zinc-200 bg-white px-2 py-1 text-[10px] text-zinc-600 lg:hidden dark:border-zinc-700 dark:bg-zinc-900"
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
        <span className="inline-flex items-center gap-2 text-[10px] text-zinc-400">
          <span className={`flex h-4 w-4 items-center justify-center rounded-full ${saveError ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-600"}`}>
            {saveError ? (
              <AlertCircle className="h-3 w-3" />
            ) : (
              !isSaving && <Check className="h-2.5 w-2.5" />
            )}
          </span>
          {isSaving ? "Saving…" : saveError ? "Save failed" : "Saved on this device"}
        </span>
        <CloudAccountControls />
        <a
          href="#ats"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          aria-label="ATS guidance"
          title="ATS guidance"
        >
          <CircleHelp className="h-4 w-4" />
        </a>
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-50 text-[10px] font-bold text-blue-700">
          {initials}
        </span>
      </div>
    </header>
  );
}
