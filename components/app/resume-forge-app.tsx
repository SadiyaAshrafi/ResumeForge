"use client";

import React, { useEffect, useState } from "react";
import { useResumeStore } from "@/lib/store";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { ResumeEditor } from "@/components/editor/resume-editor";
import { LivePreview } from "@/components/preview/live-preview";
import { AtsPanel } from "@/components/preview/ats-panel";
import { PdfExportButton } from "@/components/export/pdf-export-button";
import { ResumeBackupControls } from "@/components/export/resume-backup-controls";
import { ResumeFileImport } from "@/components/import/resume-file-import";
import { CloudWorkspaceProvider } from "@/components/account/cloud-workspace";
import { motion } from "framer-motion";
import {
  FileText,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast, Toaster } from "sonner";

// ─── Welcome / Landing Page ───
function WelcomePage({ onStart }: { onStart: () => void }) {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#f1f3e9] px-[clamp(22px,6vw,88px)] text-[#173a30]">
      {/* Grid overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(23,58,48,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(23,58,48,.035) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Nav */}
      <header className="relative z-10 flex h-[76px] items-center justify-between border-b border-[#173a30]/15">
        <a className="flex items-center gap-2.5 text-lg font-bold text-[#183c31]" href="#">
          <span className="flex h-[30px] w-[30px] items-center justify-center rounded-md bg-[#183c31] text-[#d7ed77]">
            <FileText className="h-4 w-4" />
          </span>
          resume<span className="font-normal text-[#64806c]">forge</span>
        </a>
        <div className="flex items-center gap-6">
          <span className="flex items-center gap-2 text-[11px] text-[#5e7468]">
            <span className="h-[7px] w-[7px] rounded-full bg-[#73a47c]" />
            Free to use
          </span>
          <button
            className="flex items-center gap-2 text-[11px] font-semibold text-[#23483a] transition hover:text-[#bd5f35]"
            onClick={onStart}
          >
            Open builder <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto flex max-w-[1330px] flex-1 items-center gap-[clamp(42px,7vw,105px)] py-12 max-lg:flex-col">
        <motion.div
          className="max-w-[560px]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-wider text-[#638071]">
            <Sparkles className="h-3.5 w-3.5 text-[#d2794e]" />
            YOUR NEXT OPPORTUNITY STARTS HERE
          </div>
          <h1 className="mt-5 font-serif text-[clamp(38px,5vw,58px)] font-medium leading-[1.03] text-[#183d31]">
            Make your experience{" "}
            <em className="text-[#c96e45]">impossible to miss.</em>
          </h1>
          <p className="mt-4 max-w-[460px] text-sm leading-relaxed text-[#5e7468]">
            Starting from scratch or making your next move? Build a modern
            resume with guided writing prompts, a transparent ATS estimate, and a
            polished PDF — all for free.
          </p>
          <div className="mt-7 flex items-center gap-4">
            <button
              className="flex items-center gap-3 rounded bg-[#183d31] px-5 py-3 text-xs font-semibold text-[#f9faef] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#285643]"
              onClick={onStart}
            >
              Let&apos;s build <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-[10px] text-[#7d8c7e]">No account needed for local drafts</span>
          </div>
          <div className="mt-7 flex items-center gap-2 border-t border-[#173a30]/15 pt-4 text-[10px] text-[#728276]">
            <ShieldCheck className="h-4 w-4 text-[#60906b]" />
            Drafts stay local unless you opt into cloud sync or Gemini review.
          </div>
        </motion.div>

        {/* Visual preview card */}
        <motion.div
          className="max-w-[520px] rotate-1 rounded-lg bg-[#193c32] p-4 shadow-2xl max-lg:max-w-full max-lg:rotate-0"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <div className="flex items-center justify-between text-[8px] font-bold tracking-wider text-[#a4b7a5]">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d3eb70]" />
              RESUMEFORGE WORKSPACE
            </span>
            <span>LIVE PREVIEW</span>
          </div>
          <div className="mt-3 flex items-center justify-center rounded bg-[#dce5d2] p-6">
            <div className="w-full max-w-[300px] -rotate-2 bg-white p-6 text-[#2a3d34] shadow-lg">
              <div className="text-[6px] font-bold tracking-wider text-[#89978a]">
                YOUR NEXT CHAPTER
              </div>
              <h2 className="mt-2 font-serif text-2xl font-medium text-[#203c31]">
                Your Name
              </h2>
              <p className="mt-0.5 text-[9px] font-semibold text-[#bd6847]">
                Your professional title
              </p>
              <div className="mt-2 flex gap-3 text-[6px] text-[#879187]">
                <span>your@email.com</span>
                <span>City, Country</span>
              </div>
              <div className="my-3 h-px bg-[#cbd9bd]" />
              <div className="text-[6px] font-bold text-[#315f48]">PROFILE</div>
              <div className="mt-1.5 space-y-1">
                <div className="h-[3px] w-full rounded-full bg-[#dce1d9]" />
                <div className="h-[3px] w-full rounded-full bg-[#dce1d9]" />
                <div className="h-[3px] w-[68%] rounded-full bg-[#dce1d9]" />
              </div>
              <div className="mt-3 text-[6px] font-bold text-[#315f48]">
                EXPERIENCE
              </div>
              <div className="mt-1.5">
                <div className="text-[7px] font-bold text-[#36493e]">
                  Recent role
                </div>
                <div className="text-[6px] text-[#8a948b]">
                  Company · 2022 – Present
                </div>
              </div>
              <div className="mt-1.5 space-y-1">
                <div className="h-[3px] w-full rounded-full bg-[#dce1d9]" />
                <div className="h-[3px] w-[68%] rounded-full bg-[#dce1d9]" />
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between text-[7px] font-bold tracking-wider text-[#9eb09e]">
            <span>PROFESSIONAL TEMPLATE</span>
            <span>BUILT AROUND YOU</span>
          </div>
        </motion.div>
      </section>

      {/* Benefits */}
      <section className="relative z-10 mx-auto grid w-full max-w-[1330px] grid-cols-3 gap-7 border-t border-[#173a30]/17 py-6 max-sm:grid-cols-1">
        {[
          { n: "01", t: "Built for your next step", d: "A clear flow for every career stage." },
          { n: "02", t: "See it take shape", d: "A live preview that updates as you type." },
          { n: "03", t: "Leave ready to apply", d: "ATS feedback and a print-ready PDF." },
        ].map((b) => (
          <div key={b.n}>
            <span className="text-[9px] font-bold text-[#c66e48]">{b.n}</span>
            <strong className="ml-3 text-[11px] text-[#294b3a]">{b.t}</strong>
            <p className="mt-1.5 text-[10px] text-[#738174]">{b.d}</p>
          </div>
        ))}
      </section>

      <footer className="relative z-10 flex items-center justify-between border-t border-[#173a30]/10 py-3 text-[9px] text-[#859186]">
        <span className="font-semibold text-[#496352]">ResumeForge</span>
        <span>Make the next move yours.</span>
      </footer>
    </main>
  );
}

// ─── Main Builder Page ───
function BuilderPage() {
  const resume = useResumeStore((s) => s.resume);
  const isSaving = useResumeStore((s) => s.isSaving);
  const atsReport = useResumeStore((s) => s.atsReport);
  const createResume = useResumeStore((s) => s.createResume);

  const documentTitle =
    resume.personalInfo.fullName.trim() ||
    resume.metadata.title ||
    "Untitled Resume";

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Sidebar />

      <div className="lg:ml-[260px]">
        <Topbar />

        <div className="mx-auto max-w-[1480px] px-6 py-8 lg:px-10">
          {/* Page heading */}
          <motion.div
            className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div>
              <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                <span className="h-px w-5 bg-emerald-500" />
                YOUR CAREER, WELL PRESENTED
              </div>
              <h1 className="mt-2 font-serif text-3xl font-medium text-zinc-900 dark:text-white">
                Good work deserves a{" "}
                <em className="text-blue-500">great resume.</em>
              </h1>
              <p className="mt-1 text-xs text-zinc-500">
                Build a polished, ATS-ready resume that sounds like you.
              </p>
            </div>
            <PdfExportButton />
          </motion.div>

          {/* Summary strip */}
          <div className="mb-6 flex flex-col items-start gap-4 rounded-xl border border-zinc-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex flex-1 items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-500">
                <FileText className="h-4 w-4" />
              </span>
              <span>
                <small className="text-[10px] text-zinc-400">Current document</small>
                <strong className="block text-xs text-zinc-800 dark:text-white">
                  {documentTitle}
                </strong>
              </span>
            </div>
            <span className="hidden h-9 w-px bg-zinc-100 sm:block dark:bg-zinc-800" />
            <div className="flex flex-1 items-center gap-3">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-emerald-600"
                style={{
                  background: `conic-gradient(#10b981 ${atsReport.score}%, #e8f4ee ${atsReport.score}%)`,
                }}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-zinc-950">
                  {atsReport.score}
                </span>
              </span>
              <span>
                <small className="text-[10px] text-zinc-400">ATS estimate</small>
                <strong className="block text-xs text-zinc-800 dark:text-white">
                  {atsReport.score >= 80 ? "Looking strong" : "Room to improve"}
                </strong>
              </span>
            </div>
            <span className="hidden h-9 w-px bg-zinc-100 sm:block dark:bg-zinc-800" />
            <div className="flex flex-1 items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-500">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>
                <small className="text-[10px] text-zinc-400">Last edited</small>
                <strong className="block text-xs text-zinc-800 dark:text-white">
                  {new Date(resume.metadata.updatedAt).toLocaleString()}
                </strong>
              </span>
            </div>
          </div>

          {/* Document toolbar */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-blue-50 text-blue-500 dark:border-zinc-700">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-xs font-semibold text-zinc-800 dark:text-white">
                  {documentTitle}
                </h2>
                <span className="text-[10px] text-zinc-400">
                  {isSaving ? "Saving…" : "Autosaved in this browser"}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ResumeFileImport />
              <ResumeBackupControls />
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await createResume();
                  } catch {
                    toast.error("Could not create a new resume");
                  }
                }}
                className="gap-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> New resume
              </Button>
            </div>
          </div>

          {/* Two-column builder grid */}
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]">
            <ResumeEditor key={resume.metadata.id} />
            <div>
              <LivePreview />
              <AtsPanel />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 flex items-center justify-between border-t border-zinc-200 pt-4 text-[9px] text-zinc-400 dark:border-zinc-800">
            <span>
              ResumeForge <span className="text-zinc-300">·</span> Local-first
              resume builder
            </span>
            <span>Your data, your browser, your control.</span>
          </div>
        </div>
      </div>
      <Toaster position="bottom-right" richColors />
    </div>
  );
}

// ─── Root Component ───
export default function ResumeForgeApp() {
  const [started, setStarted] = useState(false);
  const hydrated = useResumeStore((s) => s.hydrated);
  const loadResumes = useResumeStore((s) => s.loadResumes);
  const isDarkMode = useResumeStore((s) => s.isDarkMode);
  const loadError = useResumeStore((s) => s.loadError);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  if (!started) {
    return <WelcomePage onStart={() => setStarted(true)} />;
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-50 px-6 text-center dark:bg-zinc-950">
        <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-300">{loadError}</p>
        <Button onClick={() => void loadResumes()}>Try again</Button>
      </main>
    );
  }

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="text-sm text-zinc-400">Loading your workspace…</div>
      </div>
    );
  }

  return (
    <CloudWorkspaceProvider>
      <BuilderPage />
    </CloudWorkspaceProvider>
  );
}
