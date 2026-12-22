"use client";

import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  addMentorComment,
  decodeResumeSnapshot,
  fetchSharedResume,
} from "@/lib/share-store";
import type { ResumeDocument, SectionKey, SharedResumeRecord } from "@/lib/types";
import { ResumePaper } from "@/components/preview/resume-paper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquarePlus,
  Printer,
  Lock,
  Eye,
  FileText,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { toast, Toaster } from "sonner";

const COMMENT_SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "personalInfo", label: "Header / Contact" },
  { key: "summary", label: "Summary" },
  { key: "experience", label: "Experience" },
  { key: "projects", label: "Projects" },
  { key: "education", label: "Education" },
  { key: "skills", label: "Skills" },
];

export default function PublicResumePage() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params?.slug ?? "";
  const isReviewMode = searchParams.get("mode") === "review";
  const snapshotParam = searchParams.get("s");

  const [record, setRecord] = useState<SharedResumeRecord | null>(null);
  const [fallbackResume, setFallbackResume] = useState<ResumeDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [passwordAttempt, setPasswordAttempt] = useState("");
  const [reviewMode, setReviewMode] = useState(isReviewMode);

  // Comment composer state
  const [selectedSection, setSelectedSection] = useState<SectionKey>("summary");
  const [author, setAuthor] = useState("Career Mentor");
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const fetched = await fetchSharedResume(slug, true);
      if (!active) return;
      if (fetched) {
        setRecord(fetched);
        setUnlocked(!fetched.password);
      } else if (snapshotParam) {
        const decoded = decodeResumeSnapshot(snapshotParam);
        if (decoded) {
          setFallbackResume(decoded);
          setUnlocked(true);
        }
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug, snapshotParam]);

  const resume = record?.resume ?? fallbackResume;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7f3] text-sm text-zinc-500">
        Loading shared resume…
      </main>
    );
  }

  if (!resume) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f5f7f3] px-4 text-center">
        <FileText className="h-10 w-10 text-zinc-400" />
        <h1 className="text-xl font-semibold text-zinc-800">Resume link not found</h1>
        <p className="max-w-md text-sm text-zinc-500">
          This web resume may have been revoked or created in a different browser without
          sharing the full link.
        </p>
        <Button asChild>
          <Link href="/">Back to ResumeForge</Link>
        </Button>
      </main>
    );
  }

  if (record?.password && !unlocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7f3] p-4">
        <form
          className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl"
          onSubmit={(e) => {
            e.preventDefault();
            if (passwordAttempt === record.password) {
              setUnlocked(true);
            } else {
              toast.error("Incorrect password");
            }
          }}
        >
          <div className="flex items-center gap-2 text-zinc-800">
            <Lock className="h-5 w-5 text-emerald-600" />
            <h1 className="text-base font-semibold">Protected Web Resume</h1>
          </div>
          <p className="mt-2 text-xs text-zinc-500">
            Enter the password provided by the resume owner to view this document.
          </p>
          <Input
            type="password"
            className="mt-4"
            value={passwordAttempt}
            onChange={(e) => setPasswordAttempt(e.target.value)}
            placeholder="Password"
            autoFocus
          />
          <Button type="submit" className="mt-3 w-full">
            Unlock Resume
          </Button>
        </form>
        <Toaster position="bottom-right" richColors />
      </main>
    );
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (!record) {
      toast.info("Mentor comments require opening on the same browser or server where published.");
      return;
    }
    const updated = await addMentorComment(record.slug, {
      section: selectedSection,
      author: author.trim() || "Mentor",
      text: commentText.trim(),
    });
    if (updated) {
      setRecord(updated);
      setCommentText("");
      toast.success("Pinned comment added");
    }
  };

  return (
    <main className="min-h-screen bg-[#f5f7f3] px-4 py-8">
      {/* Top Bar */}
      <div className="mx-auto mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs">
            <Link href="/#builder">
              <ArrowLeft className="h-3.5 w-3.5" /> Builder
            </Link>
          </Button>
          <Badge variant={reviewMode ? "default" : "secondary"}>
            {reviewMode ? "Mentor Review Mode (Read-Only)" : "Public Web Resume"}
          </Badge>
          {record && (
            <span className="flex items-center gap-1 text-xs text-zinc-500">
              <Eye className="h-3.5 w-3.5" /> {record.viewCount} views
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReviewMode(!reviewMode)}
            className="text-xs"
          >
            {reviewMode ? "Exit Review Mode" : "Mentor Review Mode"}
          </Button>
          <Button type="button" size="sm" onClick={() => window.print()} className="gap-1.5 text-xs">
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </Button>
        </div>
      </div>

      {/* Layout: Resume Paper + Optional Mentor Review Drawer */}
      <div
        className={
          reviewMode
            ? "mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[1fr_320px]"
            : "mx-auto max-w-3xl"
        }
      >
        <div id="paper-stage">
          <ResumePaper
            resume={resume}
            className="rounded-xl border border-zinc-200 print:rounded-none print:border-0"
          />
        </div>

        {reviewMode && (
          <aside className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm print:hidden">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <MessageSquarePlus className="h-4 w-4 text-blue-600" />
              Mentor Feedback
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Leave pinned suggestions on any section without altering the master resume.
            </p>

            <form onSubmit={(e) => void handleAddComment(e)} className="mt-4 space-y-3">
              <label className="grid gap-1">
                <span className="text-[11px] font-medium text-zinc-600">Section</span>
                <select
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value as SectionKey)}
                  className="h-9 rounded-md border border-zinc-200 bg-white px-2.5 text-xs"
                >
                  {COMMENT_SECTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1">
                <span className="text-[11px] font-medium text-zinc-600">Your name</span>
                <Input
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="text-xs"
                />
              </label>
              <label className="grid gap-1">
                <span className="text-[11px] font-medium text-zinc-600">Comment</span>
                <Textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Suggest stronger metrics or keyword improvements…"
                  className="text-xs"
                />
              </label>
              <Button type="submit" size="sm" className="w-full text-xs">
                Pin Comment
              </Button>
            </form>

            <div className="mt-5 space-y-2 border-t border-zinc-100 pt-4">
              <h3 className="text-xs font-semibold text-zinc-700">
                Pinned Comments ({record?.comments.length ?? 0})
              </h3>
              {(record?.comments ?? []).length === 0 ? (
                <p className="text-xs text-zinc-400">No comments yet.</p>
              ) : (
                (record?.comments ?? []).map((c) => (
                  <div key={c.id} className="rounded-lg bg-amber-50/70 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-amber-900">{c.author}</strong>
                      <Badge variant="outline" className="text-[9px] capitalize">
                        {c.section}
                      </Badge>
                    </div>
                    <p className={c.resolved ? "mt-1 text-zinc-400 line-through" : "mt-1 text-amber-900/90"}>
                      {c.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>

      <Toaster position="bottom-right" richColors />
    </main>
  );
}
