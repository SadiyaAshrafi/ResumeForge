"use client";

import * as React from "react";
import { useState } from "react";
import { useResumeStore } from "@/lib/store";
import {
  FileText,
  LayoutDashboard,
  Settings2,
  Sparkles,
  ArrowUpRight,
  ChevronDown,
  Plus,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

export function Sidebar() {
  const [resumesOpen, setResumesOpen] = useState(false);
  const resume = useResumeStore((s) => s.resume);
  const allResumes = useResumeStore((s) => s.allResumes);
  const isDarkMode = useResumeStore((s) => s.isDarkMode);
  const toggleDarkMode = useResumeStore((s) => s.toggleDarkMode);
  const createResume = useResumeStore((s) => s.createResume);
  const switchResume = useResumeStore((s) => s.switchResume);
  const deleteResume = useResumeStore((s) => s.deleteResume);
  const persist = useResumeStore((s) => s.persist);

  const initials = getInitials(resume.personalInfo.fullName);
  const displayName = resume.personalInfo.fullName.trim() || "Personal";

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-[260px] flex-col bg-slate-900 text-slate-200 max-lg:hidden">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="flex h-8 w-8 -rotate-6 items-center justify-center rounded-lg bg-blue-500">
          <FileText className="h-4 w-4 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight">
          resume<span className="font-normal text-slate-400">forge</span>
        </span>
      </div>

      {/* Workspace Switcher */}
      <button
        className="mx-3 mb-6 flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-800/50 p-3 text-left transition hover:bg-slate-800"
        onClick={() => setResumesOpen(!resumesOpen)}
        aria-expanded={resumesOpen}
        aria-label="Open resume drafts"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-100 text-xs font-bold text-blue-800">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-xs text-white">
            {displayName === "Personal" ? "Personal workspace" : `${displayName}'s workspace`}
          </strong>
          <small className="text-[10px] text-slate-400">
            Local-first · This browser
          </small>
        </span>
        <ChevronDown className="h-4 w-4 text-slate-500" />
      </button>

      {/* Nav */}
      <span className="mb-2 px-5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
        Workspace
      </span>
      <nav className="flex flex-col gap-1 px-3">
        <a
          href="#editor"
          className="flex items-center gap-3 rounded-md bg-slate-800 px-3 py-2.5 text-xs font-semibold text-white"
        >
          <LayoutDashboard className="h-4 w-4 text-blue-400" />
          Dashboard
        </a>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-xs transition hover:bg-slate-800 hover:text-white",
            resumesOpen ? "bg-slate-800 text-white" : "text-slate-400"
          )}
          onClick={() => setResumesOpen(!resumesOpen)}
          aria-expanded={resumesOpen}
        >
          <FileText className="h-4 w-4" />
          My resumes
          <span className="ml-auto flex h-5 w-5 items-center justify-center rounded bg-slate-700 text-[10px]">
            {allResumes.length}
          </span>
        </button>
        {resumesOpen && (
          <div className="ml-3 grid gap-1 border-l border-slate-700 py-1 pl-3">
            {allResumes.map((draft) => {
              const isActive = draft.metadata.id === resume.metadata.id;
              const title =
                draft.personalInfo.fullName.trim() ||
                draft.metadata.title ||
                "Untitled resume";

              return (
                <div key={draft.metadata.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    className={cn(
                      "min-w-0 flex-1 truncate rounded px-2 py-2 text-left text-[11px] transition",
                      isActive
                        ? "bg-slate-800 font-semibold text-white"
                        : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    )}
                    aria-current={isActive ? "page" : undefined}
                    onClick={async () => {
                      if (isActive) return;
                      try {
                        await persist();
                        switchResume(draft.metadata.id);
                      } catch {
                        toast.error("Could not save this resume", {
                          description: "Your changes are still open. Please try again.",
                        });
                      }
                    }}
                  >
                    {title}
                  </button>
                  <button
                    type="button"
                    className="rounded p-1.5 text-slate-500 transition hover:bg-red-950 hover:text-red-300"
                    aria-label={`Delete ${title}`}
                    title={`Delete ${title}`}
                    onClick={async () => {
                      if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
                        return;
                      }
                      try {
                        await deleteResume(draft.metadata.id);
                      } catch {
                        toast.error("Could not delete this resume");
                      }
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className="flex items-center gap-2 rounded px-2 py-2 text-left text-[11px] font-semibold text-emerald-400 transition hover:bg-slate-800"
              onClick={async () => {
                try {
                  await createResume();
                } catch {
                  toast.error("Could not create a new resume");
                }
              }}
            >
              <Plus className="h-3 w-3" /> New resume
            </button>
          </div>
        )}
        <a
          href="#templates"
          className="flex items-center gap-3 rounded-md px-3 py-2.5 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white"
        >
          <Settings2 className="h-4 w-4" />
          Templates
        </a>
      </nav>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Tip Card */}
      <div className="mx-3 mb-4 rounded-lg border border-slate-700 bg-slate-800/60 p-4">
        <Sparkles className="mb-2 h-4 w-4 text-emerald-400" />
        <strong className="block text-xs text-white">
          Make every word count.
        </strong>
        <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
          Clear, specific details help your experience stand out.
        </p>
        <a
          href="#ats"
          className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400"
        >
          View writing tips <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>

      {/* Dark mode toggle */}
      <div className="mx-3 mb-3">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-xs text-slate-400 hover:text-white"
          onClick={toggleDarkMode}
        >
          {isDarkMode ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          {isDarkMode ? "Light mode" : "Dark mode"}
        </Button>
      </div>

      <Separator className="bg-slate-700" />

      {/* Profile */}
      <div className="flex items-center gap-3 px-5 py-4">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-200 text-[10px] font-bold text-slate-800">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-xs text-white">
            {resume.personalInfo.fullName || "Name not set"}
          </strong>
          <small className="text-[10px] text-slate-500">Local workspace</small>
        </span>
        <Settings2 className="h-4 w-4 text-slate-500" />
      </div>
    </aside>
  );
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "RF"
  );
}
