"use client";

import React from "react";
import { useResumeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { TemplateId } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ResumePaper } from "./resume-paper";

export function LivePreview() {
  const resume = useResumeStore((s) => s.resume);
  const templateId = resume.metadata.templateId;

  return (
    <motion.aside
      className="min-w-0"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.16 }}
    >
      {/* Template picker header */}
      <div className="mb-0 flex items-center justify-between rounded-t-2xl border border-b-0 border-[#e2e9df] bg-white/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <span className="text-[9px] font-bold uppercase tracking-[.15em] text-[#849184]">
            Live Preview · Word-Style Layouts
          </span>
          <h2 className="text-base font-semibold text-[#294b3a] dark:text-white">
            Your resume
          </h2>
        </div>
      </div>

      {/* Template selector with mini layout thumbnails */}
      <TemplateSelector />

      {/* Paper stage */}
      <div
        className="rounded-2xl border border-[#dfe7dc] bg-[#e9eee7] p-3 shadow-inner sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
        id="paper-stage"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={templateId}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2 }}
          >
            <ResumePaper resume={resume} />
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}

function TemplateThumbnail({ id }: { id: TemplateId }) {
  if (id === "tech-modern") {
    return (
      <span className="flex h-7 w-5 overflow-hidden rounded-[2px] border border-zinc-300 bg-white">
        <span className="w-[38%] bg-slate-900" />
        <span className="flex flex-1 flex-col gap-0.5 p-0.5">
          <span className="h-1 w-full bg-emerald-500" />
          <span className="h-0.5 w-3/4 bg-zinc-300" />
          <span className="h-0.5 w-full bg-zinc-200" />
        </span>
      </span>
    );
  }
  if (id === "creative") {
    return (
      <span className="flex h-7 w-5 flex-col overflow-hidden rounded-[2px] border border-zinc-300 bg-white">
        <span className="h-2 w-full bg-[#c96e45]" />
        <span className="flex flex-1">
          <span className="flex flex-1 flex-col gap-0.5 p-0.5">
            <span className="h-0.5 w-full bg-zinc-300" />
            <span className="h-0.5 w-3/4 bg-zinc-200" />
          </span>
          <span className="w-[38%] bg-orange-50" />
        </span>
      </span>
    );
  }
  if (id === "minimal") {
    return (
      <span className="flex h-7 w-5 flex-col gap-1 rounded-[2px] border border-zinc-300 bg-white p-0.5">
        <span className="h-1 w-2/3 bg-zinc-800" />
        <span className="flex gap-0.5">
          <span className="h-2 w-1.5 bg-zinc-200" />
          <span className="h-2 flex-1 bg-zinc-100" />
        </span>
        <span className="flex gap-0.5">
          <span className="h-1.5 w-1.5 bg-zinc-200" />
          <span className="h-1.5 flex-1 bg-zinc-100" />
        </span>
      </span>
    );
  }
  if (id === "executive") {
    return (
      <span className="flex h-7 w-5 flex-col overflow-hidden rounded-[2px] border border-zinc-300 bg-white">
        <span className="h-2 w-full border-b border-amber-400 bg-[#16253b]" />
        <span className="flex flex-1 flex-col gap-0.5 p-0.5">
          <span className="h-1.5 w-full border-l-2 border-[#16253b] bg-slate-100" />
          <span className="h-0.5 w-full bg-zinc-300" />
          <span className="h-0.5 w-3/4 bg-zinc-200" />
        </span>
      </span>
    );
  }
  if (id === "photo-forward") {
    return (
      <span className="flex h-7 w-5 flex-col gap-0.5 rounded-[2px] border border-zinc-300 bg-white p-0.5">
        <span className="flex items-center gap-0.5 rounded-[1px] bg-teal-50 p-0.5">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-700" />
          <span className="h-1 flex-1 bg-teal-800/40" />
        </span>
        <span className="h-1 w-full border-l border-teal-600 bg-zinc-100" />
        <span className="h-1 w-full border-l border-teal-600 bg-zinc-100" />
      </span>
    );
  }
  return (
    <span className="flex h-7 w-5 flex-col items-center gap-0.5 rounded-[2px] border border-zinc-300 bg-white p-0.5">
      <span className="h-1 w-3/4 bg-zinc-800" />
      <span className="h-[1px] w-full bg-zinc-800" />
      <span className="h-0.5 w-full bg-zinc-300" />
      <span className="h-0.5 w-full bg-zinc-200" />
      <span className="h-0.5 w-3/4 bg-zinc-200" />
    </span>
  );
}

function TemplateSelector() {
  const templateId = useResumeStore((s) => s.resume.metadata.templateId);
  const setTemplateId = useResumeStore((s) => s.setTemplateId);
  const persist = useResumeStore((s) => s.persist);

  const templates: { id: TemplateId; label: string; subtitle: string }[] = [
    { id: "standard-pro", label: "Classic ATS", subtitle: "Single column" },
    { id: "tech-modern", label: "Tech Sidebar", subtitle: "Dark left rail" },
    { id: "creative", label: "Creative", subtitle: "Hero banner" },
    { id: "minimal", label: "Swiss Minimal", subtitle: "2-col grid" },
    { id: "executive", label: "Executive", subtitle: "Navy & gold" },
    { id: "photo-forward", label: "Photo Card", subtitle: "Teal split" },
  ];

  return (
    <div
      id="templates"
      className="mb-4 rounded-b-2xl border border-[#e2e9df] bg-white/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold text-[#718074]">
          Choose a Word-style template
        </span>
        <span className="text-[9px] text-zinc-400">6 distinct layouts</span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {templates.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTemplateId(t.id);
              void persist().catch(() => {
                toast.error("Could not save your selected style");
              });
            }}
            aria-pressed={templateId === t.id}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-center transition",
              templateId === t.id
                ? "border-[#557a53] bg-[#edf3e6] text-[#294b3a] shadow-sm dark:border-emerald-500 dark:bg-zinc-800 dark:text-white"
                : "border-zinc-200/80 bg-white text-[#647465] hover:border-zinc-300 hover:bg-[#f6f8f3] dark:border-zinc-700 dark:bg-zinc-950"
            )}
          >
            <TemplateThumbnail id={t.id} />
            <span className="text-[9.5px] font-semibold leading-tight">{t.label}</span>
            <span className="text-[8px] text-zinc-400">{t.subtitle}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
