import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import type { MentorComment, SharedResumeRecord } from "@/lib/types";

export const runtime = "nodejs";

const STORE_FILE = path.join(os.tmpdir(), "resumeforge-shares-v1.json");
const memoryStore = new Map<string, SharedResumeRecord>();

function loadStore(): Map<string, SharedResumeRecord> {
  if (memoryStore.size > 0) return memoryStore;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8")) as Record<
        string,
        SharedResumeRecord
      >;
      for (const [slug, record] of Object.entries(parsed)) {
        memoryStore.set(slug, record);
      }
    }
  } catch {
    // Ignore read errors
  }
  return memoryStore;
}

function persistStore(store: Map<string, SharedResumeRecord>) {
  try {
    const obj: Record<string, SharedResumeRecord> = {};
    for (const [slug, rec] of store.entries()) {
      obj[slug] = rec;
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(obj), "utf8");
  } catch {
    // Ignore disk write errors
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim();
  const incrementView = searchParams.get("view") === "1";

  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }

  const store = loadStore();
  const record = store.get(slug);
  if (!record) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (incrementView) {
    record.viewCount += 1;
    record.lastViewedAt = new Date().toISOString();
    store.set(slug, record);
    persistStore(store);
  }

  return NextResponse.json(record, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    const record = (await request.json()) as SharedResumeRecord;
    if (!record?.slug || !record?.resume) {
      return NextResponse.json({ error: "Invalid share record" }, { status: 400 });
    }
    const store = loadStore();
    const existing = store.get(record.slug);
    const merged: SharedResumeRecord = {
      ...record,
      viewCount: existing ? Math.max(existing.viewCount, record.viewCount) : record.viewCount,
      comments: existing && existing.comments.length > record.comments.length ? existing.comments : record.comments,
    };
    store.set(record.slug, merged);
    persistStore(store);
    return NextResponse.json(merged);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      slug?: string;
      action?: "add_comment" | "toggle_resolve";
      comment?: MentorComment;
      commentId?: string;
    };
    if (!body.slug) {
      return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    }

    const store = loadStore();
    const record = store.get(body.slug);
    if (!record) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (body.action === "add_comment" && body.comment) {
      record.comments = [...record.comments, body.comment];
      record.updatedAt = new Date().toISOString();
    } else if (body.action === "toggle_resolve" && body.commentId) {
      record.comments = record.comments.map((c) =>
        c.id === body.commentId ? { ...c, resolved: !c.resolved } : c
      );
      record.updatedAt = new Date().toISOString();
    }

    store.set(body.slug, record);
    persistStore(store);
    return NextResponse.json(record);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim();
  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }
  const store = loadStore();
  store.delete(slug);
  persistStore(store);
  return NextResponse.json({ ok: true });
}
