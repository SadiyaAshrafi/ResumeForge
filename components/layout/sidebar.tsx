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
  CircleHelp,
  Home,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

export function Sidebar({
  onGoHome,
  onOpenSettings,
  onOpenHelp,
}: {
  onGoHome?: () => void;
  onOpenSettings?: () => void;
  onOpenHelp?: () => void;
}) {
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
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-[260px] flex-col overflow-hidden bg-[#153c32] text-[#e2ece2] shadow-[12px_0_40px_-24px_rgba(16,54,43,.5)] max-lg:hidden">
      <div className="pointer-events-none absolute -right-20 top-28 h-56 w-56 rounded-full bg-[#a7c77b]/10 blur-3xl" />
      {/* Brand */}
      <div className="relative flex items-center justify-between px-5 py-6">
        <button
          type="button"
          onClick={onGoHome}
          title="Back to Welcome page"
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d7ed77] text-[#183d31] shadow-lg shadow-black/10">
            <FileText className="h-[18px] w-[18px]" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            resume<span className="font-normal text-[#a6bbab]">forge</span>
          </span>
        </button>
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            title="Welcome page"
            aria-label="Back to welcome page"
            className="rounded-lg p-1.5 text-[#a6bbab] transition hover:bg-white/10 hover:text-white"
          >
            <Home className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Workspace Switcher */}
      <button
        type="button"
        className="relative mx-3 mb-7 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.06] p-3 text-left transition hover:border-white/20 hover:bg-white/[.09]"
        onClick={() => setResumesOpen(!resumesOpen)}
        aria-expanded={resumesOpen}
        aria-label="Open resume drafts"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d7ed77] text-xs font-bold text-[#183d31]">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-xs text-white">
            {displayName === "Personal" ? "Personal workspace" : `${displayName}'s workspace`}
          </strong>
          <small className="text-[10px] text-[#a6bbab]">
            Local-first · This browser
          </small>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-[#9bb29e] transition", resumesOpen && "rotate-180")} />
      </button>

      {/* Nav */}
      <span className="mb-2 px-5 text-[9px] font-bold uppercase tracking-[.15em] text-[#82998a]">
        Workspace
      </span>
      <nav className="flex flex-col gap-1 overflow-y-auto px-3">
        <a
          href="#editor"
          className="flex items-center gap-3 rounded-xl border border-white/[.06] bg-white/[.1] px-3 py-2.5 text-xs font-semibold text-white shadow-sm"
        >
          <LayoutDashboard className="h-4 w-4 text-[#d7ed77]" />
          Dashboard
        </a>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs transition hover:bg-white/[.08] hover:text-white",
            resumesOpen ? "bg-white/[.08] text-white" : "text-[#b2c2b5]"
          )}
          onClick={() => setResumesOpen(!resumesOpen)}
          aria-expanded={resumesOpen}
        >
          <FileText className="h-4 w-4" />
          My resumes
          <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-md bg-white/10 text-[10px] text-[#d7ed77]">
            {allResumes.length}
          </span>
        </button>
        {resumesOpen && (
          <div className="ml-3 grid gap-1 border-l border-white/10 py-1 pl-3">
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
                      "min-w-0 flex-1 truncate rounded-lg px-2 py-2 text-left text-[11px] transition",
                      isActive
                        ? "bg-white/[.1] font-semibold text-white"
                        : "text-[#b2c2b5] hover:bg-white/[.06] hover:text-white"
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
                    className="rounded-lg p-1.5 text-[#8fa496] transition hover:bg-red-950/60 hover:text-red-200"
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
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-left text-[11px] font-semibold text-[#d7ed77] transition hover:bg-white/[.06]"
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
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs text-[#b2c2b5] transition hover:bg-white/[.08] hover:text-white"
        >
          <Settings2 className="h-4 w-4" />
          Templates
        </a>
        {onOpenHelp && (
          <button
            type="button"
            onClick={onOpenHelp}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs text-[#b2c2b5] transition hover:bg-white/[.08] hover:text-white"
          >
            <CircleHelp className="h-4 w-4" />
            Help &amp; Features
          </button>
        )}
      </nav>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Tip Card */}
      <div className="relative mx-3 mb-4 rounded-2xl border border-white/10 bg-gradient-to-br from-white/[.09] to-white/[.03] p-4">
        <Sparkles className="mb-2 h-4 w-4 text-[#d7ed77]" />
        <strong className="block text-xs text-white">
          Make every word count.
        </strong>
        <p className="mt-1 text-[10px] leading-relaxed text-[#b2c2b5]">
          Highlight any bullet or type <code className="rounded bg-white/10 px-1">/ai-enhance</code> to amplify impact.
        </p>
        <a
          href="#ats"
          className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#d7ed77]"
        >
          View ATS &amp; AI tools <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>

      {/* Dark mode toggle */}
      <div className="mx-3 mb-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-xs text-[#b2c2b5] hover:bg-white/[.08] hover:text-white"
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

      <Separator className="bg-white/10" />

      {/* Profile / Settings trigger */}
      <button
        type="button"
        onClick={onOpenSettings}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/[.05]"
        title="Workspace settings & privacy"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#d7ed77] to-[#a9c77a] text-[10px] font-bold text-[#183d31]">
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block truncate text-xs text-white">
            {resume.personalInfo.fullName || "Workspace Settings"}
          </strong>
          <small className="text-[10px] text-[#91a697]">Privacy &amp; API Key</small>
        </span>
        <Settings2 className="h-4 w-4 text-[#91a697]" />
      </button>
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
