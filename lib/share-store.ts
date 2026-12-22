import type { MentorComment, ResumeDocument, SharedResumeRecord } from "./types";
import { generateId } from "./utils";

const SHARE_STORAGE_KEY = "resumeforge.shared.resumes.v1";

function readLocalShares(): Record<string, SharedResumeRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SHARE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, SharedResumeRecord>;
  } catch {
    return {};
  }
}

function writeLocalShares(shares: Record<string, SharedResumeRecord>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SHARE_STORAGE_KEY, JSON.stringify(shares));
  } catch {
    // Ignore storage quota errors
  }
}

export function createSlug(title?: string): string {
  const base = (title || "resume")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 18);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${base || "resume"}-${rand}`;
}

export async function publishSharedResume(
  resume: ResumeDocument,
  options?: { slug?: string; password?: string }
): Promise<SharedResumeRecord> {
  const shares = readLocalShares();
  const slug = options?.slug || resume.settings.publicSlug || createSlug(resume.personalInfo.fullName || resume.metadata.title);
  const existing = shares[slug];

  const record: SharedResumeRecord = {
    slug,
    resume: structuredClone(resume),
    password: options?.password?.trim() || undefined,
    viewCount: existing?.viewCount ?? 0,
    lastViewedAt: existing?.lastViewedAt ?? null,
    comments: existing?.comments ?? [],
    updatedAt: new Date().toISOString(),
  };

  shares[slug] = record;
  writeLocalShares(shares);

  // Best-effort sync to Next.js API store so other browsers/tabs on same server can load it too
  try {
    await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    });
  } catch {
    // Local storage fallback still works in same browser
  }

  return record;
}

export async function unpublishSharedResume(slug: string): Promise<void> {
  const shares = readLocalShares();
  delete shares[slug];
  writeLocalShares(shares);
  try {
    await fetch(`/api/share?slug=${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
  } catch {
    // Ignore network error
  }
}

export function getLocalShareRecord(slug: string): SharedResumeRecord | null {
  const shares = readLocalShares();
  return shares[slug] ?? null;
}

export async function fetchSharedResume(
  slug: string,
  incrementView = false
): Promise<SharedResumeRecord | null> {
  // Check server store first, fallback to localStorage
  try {
    const res = await fetch(
      `/api/share?slug=${encodeURIComponent(slug)}${incrementView ? "&view=1" : ""}`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const serverRecord = (await res.json()) as SharedResumeRecord;
      const shares = readLocalShares();
      shares[slug] = serverRecord;
      writeLocalShares(shares);
      return serverRecord;
    }
  } catch {
    // Fallback to localStorage below
  }

  const shares = readLocalShares();
  const local = shares[slug];
  if (!local) return null;

  if (incrementView) {
    local.viewCount += 1;
    local.lastViewedAt = new Date().toISOString();
    shares[slug] = local;
    writeLocalShares(shares);
  }
  return local;
}

export async function addMentorComment(
  slug: string,
  comment: Omit<MentorComment, "id" | "createdAt" | "resolved">
): Promise<SharedResumeRecord | null> {
  const newComment: MentorComment = {
    ...comment,
    id: generateId(),
    createdAt: new Date().toISOString(),
    resolved: false,
  };

  try {
    const res = await fetch("/api/share", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, action: "add_comment", comment: newComment }),
    });
    if (res.ok) {
      const updated = (await res.json()) as SharedResumeRecord;
      const shares = readLocalShares();
      shares[slug] = updated;
      writeLocalShares(shares);
      return updated;
    }
  } catch {
    // Fallback to localStorage
  }

  const shares = readLocalShares();
  const existing = shares[slug];
  if (!existing) return null;
  existing.comments = [...existing.comments, newComment];
  existing.updatedAt = new Date().toISOString();
  shares[slug] = existing;
  writeLocalShares(shares);
  return existing;
}

export async function toggleMentorCommentResolved(
  slug: string,
  commentId: string
): Promise<SharedResumeRecord | null> {
  const shares = readLocalShares();
  const existing = shares[slug];
  if (existing) {
    existing.comments = existing.comments.map((c) =>
      c.id === commentId ? { ...c, resolved: !c.resolved } : c
    );
    shares[slug] = existing;
    writeLocalShares(shares);
  }

  try {
    const res = await fetch("/api/share", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, action: "toggle_resolve", commentId }),
    });
    if (res.ok) {
      const updated = (await res.json()) as SharedResumeRecord;
      shares[slug] = updated;
      writeLocalShares(shares);
      return updated;
    }
  } catch {
    // Ignore
  }
  return existing ?? null;
}

export function encodeResumeSnapshot(resume: ResumeDocument): string {
  try {
    const minimal = {
      ...resume,
      personalInfo: { ...resume.personalInfo, photo: "" }, // keep URL compact
    };
    const json = JSON.stringify(minimal);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (const b of bytes) binary += String.fromCharCode(b);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  } catch {
    return "";
  }
}

export function decodeResumeSnapshot(encoded: string): ResumeDocument | null {
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as ResumeDocument;
  } catch {
    return null;
  }
}
