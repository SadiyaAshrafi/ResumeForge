import type { SupabaseClient } from "@supabase/supabase-js";
import { parseResumeBackup } from "./backup";
import type { ResumeDocument } from "./types";

interface CloudResumeRow {
  id: string;
  payload: unknown;
}

function makeBackup(resumes: unknown[]): string {
  return JSON.stringify({
    format: "resumeforge-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    resumes,
  });
}

export async function fetchCloudResumes(
  client: SupabaseClient,
  userId: string
): Promise<ResumeDocument[]> {
  const { data, error } = await client
    .from("resumes")
    .select("id, payload")
    .eq("user_id", userId);
  if (error) throw new Error(`Could not load cloud resumes: ${error.message}`);
  if (!data?.length) return [];

  const rows = data as CloudResumeRow[];
  const resumes = parseResumeBackup(makeBackup(rows.map((row) => row.payload)));
  for (const [index, resume] of resumes.entries()) {
    if (resume.metadata.id !== rows[index].id) {
      throw new Error("A cloud resume has a mismatched document ID.");
    }
    resume.metadata.cloudOwnerId = userId;
  }
  return resumes;
}

export async function syncCloudResumes(
  client: SupabaseClient,
  userId: string,
  documents: ResumeDocument[]
): Promise<ResumeDocument[]> {
  const ownedDocuments = documents.map((document) => ({
    ...document,
    metadata: { ...document.metadata, cloudOwnerId: userId },
  }));
  const rows = ownedDocuments.map((resume) => ({
    user_id: userId,
    id: resume.metadata.id,
    payload: resume,
    updated_at: resume.metadata.updatedAt || new Date().toISOString(),
  }));

  if (rows.length) {
    const { error } = await client
      .from("resumes")
      .upsert(rows, { onConflict: "user_id,id" });
    if (error) throw new Error(`Could not save cloud resumes: ${error.message}`);
  }

  const { data, error: listError } = await client
    .from("resumes")
    .select("id")
    .eq("user_id", userId);
  if (listError) throw new Error(`Could not reconcile cloud resumes: ${listError.message}`);

  const keepIds = new Set(ownedDocuments.map((resume) => resume.metadata.id));
  const obsoleteIds = (data ?? [])
    .map((row) => row.id as string)
    .filter((id) => !keepIds.has(id));
  if (obsoleteIds.length) {
    const { error: deleteError } = await client
      .from("resumes")
      .delete()
      .eq("user_id", userId)
      .in("id", obsoleteIds);
    if (deleteError) throw new Error(`Could not remove deleted cloud resumes: ${deleteError.message}`);
  }

  return ownedDocuments;
}
