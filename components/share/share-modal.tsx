"use client";

import React, { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useResumeStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Share2,
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  Eye,
  MessageSquare,
  Lock,
  Globe,
  CheckCircle2,
} from "lucide-react";
import {
  encodeResumeSnapshot,
  fetchSharedResume,
  publishSharedResume,
  toggleMentorCommentResolved,
  unpublishSharedResume,
} from "@/lib/share-store";
import type { SharedResumeRecord } from "@/lib/types";
import { toast } from "sonner";

export function ShareResumeButton() {
  const [open, setOpen] = useState(false);
  const resume = useResumeStore((s) => s.resume);
  const setPublicSettings = useResumeStore((s) => s.setPublicSettings);
  const persist = useResumeStore((s) => s.persist);

  const [publishing, setPublishing] = useState(false);
  const [password, setPassword] = useState("");
  const [record, setRecord] = useState<SharedResumeRecord | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<"public" | "review" | null>(null);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://resumeforge.app";

  const snapshotParam = record ? encodeResumeSnapshot(resume) : "";
  const publicUrl = record
    ? `${origin}/r/${record.slug}${snapshotParam ? `?s=${snapshotParam}` : ""}`
    : "";
  const reviewUrl = record
    ? `${origin}/r/${record.slug}?mode=review${snapshotParam ? `&s=${snapshotParam}` : ""}`
    : "";

  useEffect(() => {
    if (!open || !resume.settings.publicSlug) return;
    void fetchSharedResume(resume.settings.publicSlug, false).then((res) => {
      if (res) setRecord(res);
    });
  }, [open, resume.settings.publicSlug]);

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const published = await publishSharedResume(resume, {
        slug: resume.settings.publicSlug ?? undefined,
        password: password.trim() || undefined,
      });
      setPublicSettings(true, published.slug);
      await persist();
      setRecord(published);
      toast.success("Web resume published!");
    } catch {
      toast.error("Could not publish web resume.");
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!record) return;
    await unpublishSharedResume(record.slug);
    setPublicSettings(false, null);
    await persist();
    setRecord(null);
    toast.success("Web resume unpublished");
  };

  const copyLink = async (url: string, kind: "public" | "review") => {
    await navigator.clipboard.writeText(url);
    setCopiedUrl(kind);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopiedUrl(null), 1800);
  };

  const downloadQrPng = () => {
    const canvas = qrWrapperRef.current?.querySelector("canvas");
    if (!canvas) return;
    const pngUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `resumeforge-qr-${record?.slug ?? "resume"}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success("Downloaded QR code PNG");
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2 text-xs"
        onClick={() => setOpen(true)}
      >
        <Share2 className="h-3.5 w-3.5" />
        Share &amp; QR
        {resume.settings.isPublic && (
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        )}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Share Web Resume and Mentor Review"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4 dark:border-zinc-800">
              <div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                  Living Web Resume &amp; Mentor Mode
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Publish an interactive web link, download a QR code, or invite a
                  mentor to leave pinned feedback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!record ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
                  <label className="grid gap-1.5">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200">
                      <Lock className="h-3.5 w-3.5 text-zinc-400" />
                      Optional link password
                    </span>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Leave blank for an unlisted public link"
                    />
                  </label>
                </div>
                <Button
                  type="button"
                  className="w-full gap-2"
                  disabled={publishing}
                  onClick={() => void handlePublish()}
                >
                  <Globe className="h-4 w-4" />
                  {publishing ? "Publishing…" : "Publish Web Resume"}
                </Button>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {/* Status + Analytics */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 px-4 py-3 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-2">
                    <Badge variant="success">Live</Badge>
                    <span className="text-xs font-medium text-emerald-900 dark:text-emerald-200">
                      /r/{record.slug}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-600 dark:text-zinc-300">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 text-emerald-600" />
                      <strong>{record.viewCount}</strong> views
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                      <strong>{record.comments.length}</strong> comments
                    </span>
                  </div>
                </div>

                {/* Public Link + QR */}
                <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                  <div className="space-y-3">
                    <div>
                      <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                        Public Web Resume Link
                      </span>
                      <div className="mt-1 flex gap-2">
                        <Input readOnly value={publicUrl} className="text-xs" />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => void copyLink(publicUrl, "public")}
                          aria-label="Copy public link"
                        >
                          {copiedUrl === "public" ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button type="button" variant="outline" size="icon" asChild>
                          <a href={publicUrl} target="_blank" rel="noreferrer" aria-label="Open web resume">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                        Mentor / Comment-Only Review Link
                      </span>
                      <div className="mt-1 flex gap-2">
                        <Input readOnly value={reviewUrl} className="text-xs" />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => void copyLink(reviewUrl, "review")}
                          aria-label="Copy mentor review link"
                        >
                          {copiedUrl === "review" ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button type="button" variant="outline" size="icon" asChild>
                          <a href={reviewUrl} target="_blank" rel="noreferrer" aria-label="Open mentor review">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* QR Code */}
                  <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700">
                    <div ref={qrWrapperRef}>
                      <QRCodeCanvas
                        value={publicUrl}
                        size={124}
                        level="M"
                        includeMargin
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="mt-2 h-7 gap-1 text-[10px]"
                      onClick={downloadQrPng}
                    >
                      <Download className="h-3 w-3" /> Download QR
                    </Button>
                  </div>
                </div>

                {/* Mentor Comments Inbox */}
                <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                  <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
                    Mentor Feedback ({record.comments.length})
                  </h3>
                  {record.comments.length === 0 ? (
                    <p className="mt-1.5 text-[11px] text-zinc-400">
                      Share the Mentor Review Link above to collect pinned section
                      comments without giving edit access.
                    </p>
                  ) : (
                    <div className="mt-2 grid max-h-40 gap-2 overflow-y-auto">
                      {record.comments.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-start justify-between gap-2 rounded-lg bg-zinc-50 p-2.5 text-xs dark:bg-zinc-900"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <strong className="text-[11px]">{c.author}</strong>
                              <Badge variant="outline" className="text-[9px]">
                                {c.section}
                              </Badge>
                            </div>
                            <p className={c.resolved ? "mt-1 text-zinc-400 line-through" : "mt-1 text-zinc-600 dark:text-zinc-300"}>
                              {c.text}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await toggleMentorCommentResolved(record.slug, c.id);
                              if (updated) setRecord(updated);
                            }}
                            className="shrink-0 text-[10px] font-medium text-emerald-600 hover:underline"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Update / Unpublish */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleUnpublish()}
                  >
                    Revoke Link
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={publishing}
                    onClick={() => void handlePublish()}
                  >
                    {publishing ? "Updating…" : "Sync Latest Edits to Link"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
