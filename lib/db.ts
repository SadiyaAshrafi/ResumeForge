import Dexie, { type Table } from "dexie";
import type { ResumeDocument } from "./types";

export interface ResumeDeletion {
  id: string;
  userId: string;
  resumeId: string;
  deletedAt: string;
}

class ResumeForgeDB extends Dexie {
  resumes!: Table<ResumeDocument, string>;
  resumeDeletions!: Table<ResumeDeletion, string>;

  constructor() {
    super("ResumeForgeDB");
    this.version(1).stores({
      resumes: "metadata.id, metadata.updatedAt",
    });
    this.version(2).stores({
      resumes: "metadata.id, metadata.updatedAt",
      resumeDeletions: "id, userId, resumeId",
    });
  }
}

export const db = new ResumeForgeDB();

export async function getAllResumes(): Promise<ResumeDocument[]> {
  return db.resumes.orderBy("metadata.updatedAt").reverse().toArray();
}

export async function getResume(id: string): Promise<ResumeDocument | undefined> {
  return db.resumes.get(id);
}

export async function saveResume(resume: ResumeDocument): Promise<void> {
  resume.metadata.updatedAt = new Date().toISOString();
  await db.resumes.put(resume);
}

export async function saveResumes(resumes: ResumeDocument[]): Promise<void> {
  await db.transaction("rw", db.resumes, async () => {
    for (const resume of resumes) {
      await db.resumes.put(resume);
    }
  });
}

export async function deleteResume(id: string): Promise<void> {
  await db.transaction("rw", db.resumes, db.resumeDeletions, async () => {
    const resume = await db.resumes.get(id);
    if (resume?.metadata.cloudOwnerId) {
      await db.resumeDeletions.put({
        id: `${resume.metadata.cloudOwnerId}:${id}`,
        userId: resume.metadata.cloudOwnerId,
        resumeId: id,
        deletedAt: new Date().toISOString(),
      });
    }
    await db.resumes.delete(id);
  });
}

export async function getResumeDeletions(userId: string): Promise<ResumeDeletion[]> {
  return db.resumeDeletions.where("userId").equals(userId).toArray();
}

export async function clearResumeDeletions(
  userId: string,
  resumeIds: string[]
): Promise<void> {
  if (resumeIds.length === 0) return;
  await db.resumeDeletions.bulkDelete(resumeIds.map((id) => `${userId}:${id}`));
}

export async function deleteAllData(): Promise<void> {
  await db.transaction("rw", db.resumes, db.resumeDeletions, async () => {
    await db.resumes.clear();
    await db.resumeDeletions.clear();
  });
}
