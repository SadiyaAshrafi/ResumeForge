"use client";

import React, { useEffect, useState } from "react";
import { useResumeStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Trash2, KeyRound, ShieldAlert, FileText } from "lucide-react";
import { toast } from "sonner";

export function WorkspaceSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const resume = useResumeStore((s) => s.resume);
  const setTitle = useResumeStore((s) => s.setTitle);
  const persist = useResumeStore((s) => s.persist);
  const wipeAllLocalData = useResumeStore((s) => s.wipeAllLocalData);

  const [geminiKey, setGeminiKey] = useState("");
  const [confirmWipe, setConfirmWipe] = useState(false);

  useEffect(() => {
    if (open && typeof window !== "undefined") {
      setGeminiKey(window.localStorage.getItem("resumeforge.gemini.key") || "");
      setConfirmWipe(false);
    }
  }, [open]);

  if (!open) return null;

  const saveKey = () => {
    if (typeof window !== "undefined") {
      if (geminiKey.trim()) {
        window.localStorage.setItem("resumeforge.gemini.key", geminiKey.trim());
        toast.success("Gemini API key saved locally for this browser");
      } else {
        window.localStorage.removeItem("resumeforge.gemini.key");
        toast.success("Cleared custom Gemini API key (using Smart Engine)");
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Settings and Privacy"
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
            Workspace Settings &amp; Privacy
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Document title */}
          <div>
            <label className="grid gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                <FileText className="h-3.5 w-3.5 text-zinc-400" />
                Current Resume Title
              </span>
              <Input
                value={resume.metadata.title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => void persist()}
                placeholder="Untitled Resume"
              />
            </label>
          </div>

          {/* Optional Gemini API key */}
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
            <label className="grid gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                <KeyRound className="h-3.5 w-3.5 text-violet-500" />
                Optional Gemini API Key (Local)
              </span>
              <Input
                type="password"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="AIza... (optional — smart fallback works without it)"
              />
            </label>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[10px] text-zinc-400">
                Stored only in your browser.
              </span>
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={saveKey}>
                Save key
              </Button>
            </div>
          </div>

          {/* Delete All Local Data */}
          <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5 dark:border-red-900/50 dark:bg-red-950/20">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <h3 className="text-xs font-semibold text-red-900 dark:text-red-200">
                  Delete All Local Data
                </h3>
                <p className="mt-1 text-[10px] text-red-700/80 dark:text-red-300/80">
                  Wipes all resumes from IndexedDB, clears published web resume cache,
                  and resets to a blank workspace.
                </p>
              </div>
            </div>
            {!confirmWipe ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 gap-1.5 border-red-300 text-xs text-red-700 hover:bg-red-100"
                onClick={() => setConfirmWipe(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete All Local Data
              </Button>
            ) : (
              <div className="mt-3 flex items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="text-xs"
                  onClick={async () => {
                    await wipeAllLocalData();
                    setConfirmWipe(false);
                    onClose();
                    toast.success("All local data wiped");
                  }}
                >
                  Confirm Wipe Everything
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={() => setConfirmWipe(false)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HelpGuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="ResumeForge Help and Features Guide"
    >
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
            ResumeForge 2.0 — Feature Guide
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close help"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="mt-4 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-300">
          <li>
            <strong>Drag-and-Drop Sections:</strong> Hover any section header (02–10) and drag the 6-dot handle or use ↑/↓ arrows to reorder both editor and preview.
          </li>
          <li>
            <strong>Slash Commands (<code>/</code>):</strong> Type <code>/</code> in any rich-text box for <code>/ai-enhance</code>, <code>/summary</code>, <code>/experience</code>, and <code>/divider</code>.
          </li>
          <li>
            <strong>Impact Amplifier (✨ Enhance):</strong> Rewrite any bullet or summary into 3 quantified Leadership, Technical, or Business variations.
          </li>
          <li>
            <strong>JD Matcher &amp; Career Paths:</strong> Paste a job description to highlight missing keywords (click to add) and view matched career paths.
          </li>
          <li>
            <strong>Living Web Resume &amp; Mentor Mode:</strong> Click <em>Share &amp; QR</em> to publish a live URL, download a PNG QR code, track views, or share a comment-only Mentor Review link.
          </li>
          <li>
            <strong>ATS Selectable-Text PDF:</strong> Click <em>Export PDF</em> and choose &ldquo;Save as PDF&rdquo; for 100% searchable, ATS-readable text.
          </li>
        </ul>
      </div>
    </div>
  );
}
