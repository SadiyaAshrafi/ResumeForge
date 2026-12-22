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
import { ShareResumeButton } from "@/components/share/share-modal";
import {
  HelpGuideModal,
  WorkspaceSettingsModal,
} from "@/components/settings/settings-modal";
import { CloudWorkspaceProvider } from "@/components/account/cloud-workspace";
import {
  createSampleGradResume,
  createSampleTechResume,
} from "@/lib/sample-resumes";
import { motion } from "framer-motion";
import {
  FileText,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Plus,
  Layers3,
  WandSparkles,
  LockKeyhole,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast, Toaster } from "sonner";

// ─── Welcome / Landing Page ───
function WelcomePage({ onStart }: { onStart: () => void }) {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#f7f8f2] px-[clamp(22px,6vw,88px)] text-[#173a30]">
      {/* Grid overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(23,58,48,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(23,58,48,.025) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      <div className="pointer-events-none absolute -right-32 top-28 h-[520px] w-[520px] rounded-full bg-[#dceeb4]/50 blur-3xl" />
      <div className="pointer-events-none absolute -left-44 bottom-12 h-[400px] w-[400px] rounded-full bg-[#f4d8c8]/40 blur-3xl" />

      {/* Nav */}
      <header className="relative z-10 mx-auto flex h-[78px] w-full max-w-[1440px] items-center justify-between border-b border-[#173a30]/10">
        <a className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#183c31]" href="#">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183c31] text-[#d7ed77] shadow-lg shadow-[#183c31]/15">
            <FileText className="h-[18px] w-[18px]" />
          </span>
          resume<span className="font-normal text-[#64806c]">forge</span>
        </a>
        <div className="flex items-center gap-5">
          <span className="hidden items-center gap-2 rounded-full border border-[#dce5d8] bg-white/70 px-3 py-1.5 text-[10px] font-medium text-[#5e7468] sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#73a47c] shadow-[0_0_0_3px_rgba(115,164,124,.14)]" />
            Free to use · No account needed
          </span>
          <button
            type="button"
            className="group flex items-center gap-2 rounded-xl bg-[#183d31] px-4 py-2.5 text-[11px] font-semibold text-white shadow-md shadow-[#183d31]/15 transition hover:-translate-y-0.5 hover:bg-[#285643]"
            onClick={onStart}
          >
            Open builder <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center gap-[clamp(42px,7vw,105px)] py-14 max-lg:flex-col max-lg:items-stretch max-lg:py-12">
        <motion.div
          className="max-w-[590px] flex-1"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d8e4d4] bg-white/75 px-3 py-1.5 text-[9px] font-bold tracking-[.14em] text-[#638071] shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#d2794e]" />
            YOUR NEXT CHAPTER STARTS HERE
          </div>
          <h1 className="mt-6 font-serif text-[clamp(44px,6vw,76px)] font-medium leading-[.99] tracking-[-.045em] text-[#183d31]">
            Make your next move{" "}
            <em className="text-[#c96e45]">feel like you.</em>
          </h1>
          <p className="mt-5 max-w-[490px] text-[15px] leading-7 text-[#5e7468]">
            Turn your experience into a thoughtful, polished resume. Get a live
            preview, practical career direction, and a PDF that is ready to go.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="group flex items-center gap-3 rounded-xl bg-[#183d31] px-6 py-3.5 text-xs font-semibold text-[#f9faef] shadow-xl shadow-[#183d31]/20 transition hover:-translate-y-0.5 hover:bg-[#285643]"
              onClick={onStart}
            >
              Build my resume <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
            <span className="flex items-center gap-2 text-[10px] text-[#7d8c7e]">
              <LockKeyhole className="h-3.5 w-3.5" /> Your draft stays on your device
            </span>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#173a30]/10 pt-5">
            {[
              { value: "06", label: "Resume styles" },
              { value: "100%", label: "Your control" },
              { value: "PDF", label: "Ready to export" },
            ].map((item) => (
              <div key={item.label} className="flex items-baseline gap-2">
                <strong className="font-serif text-xl font-medium text-[#244b3a]">{item.value}</strong>
                <span className="text-[9px] text-[#7d8c7e]">{item.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Visual preview card */}
        <motion.div
          className="relative w-full max-w-[620px] flex-1"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <div className="rounded-[30px] border border-white/10 bg-[#183d31] p-4 shadow-[0_35px_90px_-35px_rgba(24,61,49,.55)] sm:p-5">
            <div className="flex items-center justify-between px-1 text-[9px] font-bold tracking-[.12em] text-[#a4b7a5]">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#d3eb70] shadow-[0_0_0_4px_rgba(211,235,112,.12)]" />
                YOUR RESUME WORKSPACE
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[#d5ebc3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#a7d784]" /> LIVE PREVIEW
              </span>
            </div>
            <div className="relative mt-4 overflow-hidden rounded-[22px] bg-[#dce8d6] p-5 sm:p-8">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#f4cdb9]/60 blur-2xl" />
              <div className="relative mx-auto flex min-h-[310px] max-w-[440px] items-center justify-center">
                <div className="w-[74%] rotate-[-3deg] rounded-sm bg-white p-6 text-[#2a3d34] shadow-[0_24px_50px_-20px_rgba(23,58,48,.5)] sm:p-8">
                  <div className="flex items-start justify-between border-b-2 border-[#81a487] pb-4">
                    <div className="min-w-0">
                      <div className="text-[7px] font-bold tracking-[.15em] text-[#89978a]">YOUR NEXT CHAPTER</div>
                      <h2 className="mt-2 font-serif text-2xl font-medium text-[#203c31] sm:text-3xl">Your Name</h2>
                      <p className="mt-1 text-[9px] font-semibold text-[#bd6847]">Your professional title</p>
                    </div>
                    <span className="h-11 w-11 shrink-0 rounded-full bg-gradient-to-br from-[#d6e5cb] to-[#f0cbb8] ring-4 ring-[#f7f8f2]" />
                  </div>
                  <div className="mt-3 flex gap-3 text-[7px] text-[#879187]">
                    <span>your@email.com</span>
                    <span>City, Country</span>
                  </div>
                  <div className="mt-5 grid grid-cols-[1fr_2fr] gap-4">
                    <div>
                      <div className="text-[7px] font-bold tracking-wider text-[#315f48]">SKILLS</div>
                      <div className="mt-2 space-y-1.5">
                        <div className="h-1 w-full rounded-full bg-[#c7d8c5]" />
                        <div className="h-1 w-4/5 rounded-full bg-[#c7d8c5]" />
                        <div className="h-1 w-3/5 rounded-full bg-[#c7d8c5]" />
                      </div>
                    </div>
                    <div>
                      <div className="text-[7px] font-bold tracking-wider text-[#315f48]">EXPERIENCE</div>
                      <div className="mt-2 text-[8px] font-bold text-[#36493e]">Recent role</div>
                      <div className="mt-1 space-y-1.5">
                        <div className="h-1 w-full rounded-full bg-[#dce1d9]" />
                        <div className="h-1 w-full rounded-full bg-[#dce1d9]" />
                        <div className="h-1 w-3/4 rounded-full bg-[#dce1d9]" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute bottom-1 right-0 rounded-2xl border border-white/80 bg-white/90 p-3 shadow-xl backdrop-blur sm:-right-1 sm:bottom-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#e8f1dc] text-[#416849]">
                      <WandSparkles className="h-4 w-4" />
                    </span>
                    <span>
                      <strong className="block text-[9px] text-[#244b3a]">Career insights</strong>
                      <small className="text-[8px] text-[#819080]">Made for your next step</small>
                    </span>
                  </div>
                </div>
                <div className="absolute left-0 top-8 rounded-xl border border-white/80 bg-white/90 px-3 py-2 shadow-lg backdrop-blur sm:-left-1">
                  <span className="flex items-center gap-1.5 text-[8px] font-semibold text-[#577457]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#7fa27a]" /> Thoughtfully yours
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between px-1 text-[8px] font-bold tracking-[.12em] text-[#9eb09e]">
              <span>DESIGNED AROUND YOU</span>
              <span>EXPORT WHEN YOU&apos;RE READY</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Benefits */}
      <section className="relative z-10 mx-auto grid w-full max-w-[1440px] grid-cols-3 gap-4 border-t border-[#173a30]/10 py-7 max-sm:grid-cols-1">
        {[
          { n: "01", t: "A little help, right on time", d: "Guided sections make the blank page feel manageable.", icon: WandSparkles, color: "bg-[#edf3e6] text-[#557a53]" },
          { n: "02", t: "See your story come together", d: "Switch between six styles with a live resume preview.", icon: Layers3, color: "bg-[#f8ece5] text-[#bd6847]" },
          { n: "03", t: "Your work stays yours", d: "Draft locally, then choose when and what to share.", icon: ShieldCheck, color: "bg-[#e9f0ee] text-[#386959]" },
        ].map((b) => (
          <div key={b.n} className="rounded-2xl border border-[#e1e8dc] bg-white/70 p-4 shadow-sm shadow-[#173a30]/[.03]">
            <div className="flex items-start gap-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${b.color}`}>
                <b.icon className="h-4 w-4" />
              </span>
              <div>
                <strong className="text-[11px] text-[#294b3a]">{b.t}</strong>
                <p className="mt-1.5 text-[10px] leading-relaxed text-[#738174]">{b.d}</p>
              </div>
            </div>
          </div>
        ))}
      </section>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between border-t border-[#173a30]/10 py-4 text-[9px] text-[#859186]">
        <span className="font-semibold text-[#496352]">ResumeForge</span>
        <span>Thoughtful resumes for what comes next.</span>
      </footer>
    </main>
  );
}

// ─── Main Builder Page ───
function BuilderPage({ onGoHome }: { onGoHome: () => void }) {
  const resume = useResumeStore((s) => s.resume);
  const isSaving = useResumeStore((s) => s.isSaving);
  const atsReport = useResumeStore((s) => s.atsReport);
  const createResume = useResumeStore((s) => s.createResume);
  const loadSampleIntoWorkspace = useResumeStore((s) => s.loadSampleIntoWorkspace);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const documentTitle =
    resume.personalInfo.fullName.trim() ||
    resume.metadata.title ||
    "Untitled Resume";

  return (
    <div className="min-h-screen bg-[#f5f7f3] dark:bg-zinc-950">
      <Sidebar
        onGoHome={onGoHome}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
      />

      <div className="lg:ml-[260px]">
        <Topbar
          onGoHome={onGoHome}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
        />

        <div className="mx-auto max-w-[1580px] px-4 py-7 sm:px-6 lg:px-10 lg:py-9">
          {/* Page heading */}
          <motion.div
            className="mb-7 flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#dce6d8] bg-white/70 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.13em] text-[#6d8872]">
                <Sparkles className="h-3 w-3 text-[#c96e45]" />
                YOUR CAREER, WELL PRESENTED
              </div>
              <h1 className="mt-3 font-serif text-[clamp(28px,3vw,40px)] font-medium leading-tight tracking-[-.035em] text-[#193e32] dark:text-white">
                Good work deserves a{" "}
                <em className="text-[#c96e45]">great resume.</em>
              </h1>
              <p className="mt-2 text-[13px] text-[#718074]">
                Shape your story, explore your next step, and make it yours.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ShareResumeButton />
              <PdfExportButton />
            </div>
          </motion.div>

          {/* Summary strip */}
          <div className="mb-7 grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-[#e3e9df] bg-white/85 px-4 py-3 shadow-sm shadow-[#173a30]/[.03] dark:border-zinc-800 dark:bg-zinc-900">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e6] text-[#557a53]">
                <FileText className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <small className="text-[9px] font-semibold uppercase tracking-wider text-[#8c998b]">Current document</small>
                <strong className="block truncate text-xs text-[#294b3a] dark:text-white">
                  {documentTitle}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#e3e9df] bg-white/85 px-4 py-3 shadow-sm shadow-[#173a30]/[.03] dark:border-zinc-800 dark:bg-zinc-900">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-[#416b4a]"
                style={{
                  background: `conic-gradient(#82a979 ${atsReport.score}%, #e8eee5 ${atsReport.score}%)`,
                }}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-zinc-950">
                  {atsReport.score}
                </span>
              </span>
              <span>
                <small className="text-[9px] font-semibold uppercase tracking-wider text-[#8c998b]">ATS estimate</small>
                <strong className="block text-xs text-[#294b3a] dark:text-white">
                  {atsReport.score >= 80 ? "Looking strong" : "Room to improve"}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#e3e9df] bg-white/85 px-4 py-3 shadow-sm shadow-[#173a30]/[.03] dark:border-zinc-800 dark:bg-zinc-900">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f0ee] text-[#386959]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span>
                <small className="text-[9px] font-semibold uppercase tracking-wider text-[#8c998b]">Last edited</small>
                <strong className="block text-xs text-[#294b3a] dark:text-white">
                  {new Date(resume.metadata.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </strong>
              </span>
            </div>
          </div>

          {/* Document toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e1e8de] bg-white/85 p-3 shadow-sm shadow-[#173a30]/[.03] sm:px-4 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#183d31] text-[#d7ed77] shadow-md shadow-[#183d31]/15">
                <FileText className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-xs font-semibold text-[#294b3a] dark:text-white">
                  {documentTitle}
                </h2>
                <span className="flex items-center gap-1.5 text-[10px] text-[#839083]">
                  <span className={`h-1.5 w-1.5 rounded-full ${isSaving ? "bg-amber-400" : "bg-[#79a579]"}`} />
                  {isSaving ? "Saving…" : "Autosaved in this browser"}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={async () => {
                  await loadSampleIntoWorkspace(createSampleTechResume());
                  toast.success("Loaded Tech Pro sample (Alex Developer)");
                }}
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" /> Tech Sample
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={async () => {
                  await loadSampleIntoWorkspace(createSampleGradResume());
                  toast.success("Loaded New Grad sample (Sarah Lin)");
                }}
              >
                Grad Sample
              </Button>
              <ResumeFileImport />
              <ResumeBackupControls />
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    await createResume();
                    toast.success("Created new blank resume");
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
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.02fr)_minmax(380px,0.98fr)] 2xl:gap-7">
            <ResumeEditor key={resume.metadata.id} />
            <div>
              <LivePreview />
              <AtsPanel />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-9 flex flex-wrap items-center justify-between gap-2 border-t border-[#dfe6dc] pt-5 text-[9px] text-[#8b978b] dark:border-zinc-800">
            <span>
              ResumeForge <span className="text-zinc-300">·</span> Local-first
              resume builder
            </span>
            <span>Your data, your browser, your control.</span>
          </div>
        </div>
      </div>

      <WorkspaceSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
      <HelpGuideModal open={helpOpen} onClose={() => setHelpOpen(false)} />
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
    void loadResumes();
  }, [loadResumes]);

  useEffect(() => {
    const syncHash = () => {
      setStarted(window.location.hash === "#builder");
    };
    syncHash();
    window.addEventListener("popstate", syncHash);
    return () => window.removeEventListener("popstate", syncHash);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
  }, [isDarkMode]);

  const enterBuilder = () => {
    if (window.location.hash !== "#builder") {
      window.history.pushState(null, "", "#builder");
    }
    setStarted(true);
  };

  const goHome = () => {
    if (window.location.hash === "#builder") {
      window.history.pushState(null, "", window.location.pathname);
    }
    setStarted(false);
  };

  if (!started) {
    return <WelcomePage onStart={enterBuilder} />;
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
      <BuilderPage onGoHome={goHome} />
    </CloudWorkspaceProvider>
  );
}
