import { z } from "zod";
import { DEFAULT_SECTION_ORDER } from "./defaults";
import type { ResumeDocument } from "./types";

const sectionKeySchema = z.enum([
  "personalInfo",
  "summary",
  "experience",
  "projects",
  "education",
  "skills",
  "achievements",
  "certifications",
  "languages",
  "volunteering",
]);

const resumeSchema = z.object({
  metadata: z.object({
    id: z.string(),
    title: z.string().default("Imported Resume"),
    createdAt: z.string().default(""),
    updatedAt: z.string().default(""),
    cloudOwnerId: z.string().nullable().default(null),
    templateId: z.enum([
      "standard-pro",
      "tech-modern",
      "creative",
      "minimal",
      "executive",
      "photo-forward",
    ]).default("standard-pro"),
    theme: z.object({
      primaryColor: z.string().default("#3B82F6"),
      isDarkMode: z.boolean().default(false),
    }).default({ primaryColor: "#3B82F6", isDarkMode: false }),
  }),
  personalInfo: z.object({
    fullName: z.string().default(""),
    title: z.string().default(""),
    email: z.string().default(""),
    phone: z.string().default(""),
    location: z.string().default(""),
    linkedin: z.string().default(""),
    github: z.string().default(""),
    website: z.string().default(""),
    photo: z.string().max(800_000).default(""),
  }),
  summary: z.string().default(""),
  experience: z.array(z.object({
    id: z.string(),
    title: z.string().default(""),
    company: z.string().default(""),
    startDate: z.string().default(""),
    endDate: z.string().default(""),
    description: z.string().default(""),
  })).default([]),
  education: z.array(z.object({
    id: z.string(),
    degree: z.string().default(""),
    institution: z.string().default(""),
    graduationDate: z.string().default(""),
  })).default([]),
  skills: z.array(z.string()).default([]),
  projects: z.array(z.object({
    id: z.string(),
    name: z.string().default(""),
    description: z.string().default(""),
    link: z.string().default(""),
  })).default([]),
  achievements: z.array(z.object({
    id: z.string(),
    title: z.string().default(""),
    organization: z.string().default(""),
    date: z.string().default(""),
    description: z.string().default(""),
  })).default([]),
  certifications: z.array(z.object({
    id: z.string(),
    name: z.string().default(""),
    issuer: z.string().default(""),
    issueDate: z.string().default(""),
    expiryDate: z.string().default(""),
    credentialId: z.string().default(""),
    credentialUrl: z.string().default(""),
    proofCheckedByUser: z.boolean().default(false),
  })).default([]),
  languages: z.array(z.string()).default([]),
  volunteering: z.array(z.object({
    id: z.string(),
    role: z.string().default(""),
    organization: z.string().default(""),
    startDate: z.string().default(""),
    endDate: z.string().default(""),
    description: z.string().default(""),
  })).default([]),
  settings: z.object({
    order: z.array(sectionKeySchema).default([...DEFAULT_SECTION_ORDER]),
    isPublic: z.boolean().default(false),
    publicSlug: z.string().nullable().default(null),
  }).default({
    order: [...DEFAULT_SECTION_ORDER],
    isPublic: false,
    publicSlug: null,
  }),
});

const backupSchema = z.object({
  format: z.literal("resumeforge-backup"),
  version: z.literal(1),
  exportedAt: z.string(),
  resumes: z.array(resumeSchema).min(1),
});

const allowedRichTextTags = new Set(["p", "br", "strong", "em", "u", "mark", "ul", "ol", "li"]);
const dangerousRichTextTags = new Set(["script", "style", "iframe", "object", "svg", "math", "template"]);

function sanitizeRichText(html: string): string {
  if (typeof DOMParser === "undefined") {
    return html.replace(/<[^>]*>/g, "");
  }

  const parsed = new DOMParser().parseFromString(html, "text/html");
  const elements = Array.from(parsed.body.querySelectorAll("*")).reverse();

  for (const element of elements) {
    const tag = element.tagName.toLowerCase();
    if (dangerousRichTextTags.has(tag)) {
      element.remove();
    } else if (!allowedRichTextTags.has(tag)) {
      element.replaceWith(...Array.from(element.childNodes));
    } else {
      for (const attribute of Array.from(element.attributes)) {
        element.removeAttribute(attribute.name);
      }
    }
  }

  return parsed.body.innerHTML;
}

function sanitizeResume(resume: ResumeDocument): ResumeDocument {
  return {
    ...resume,
    summary: sanitizeRichText(resume.summary),
    experience: resume.experience.map((entry) => ({
      ...entry,
      description: sanitizeRichText(entry.description),
    })),
    projects: resume.projects.map((entry) => ({
      ...entry,
      description: sanitizeRichText(entry.description),
    })),
    achievements: resume.achievements.map((entry) => ({
      ...entry,
      description: sanitizeRichText(entry.description),
    })),
    volunteering: resume.volunteering.map((entry) => ({
      ...entry,
      description: sanitizeRichText(entry.description),
    })),
  };
}

export function createResumeBackup(resumes: ResumeDocument[]) {
  return {
    format: "resumeforge-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    resumes,
  };
}

export function parseResumeBackup(contents: string): ResumeDocument[] {
  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch {
    throw new Error("This file is not valid JSON.");
  }

  const result = backupSchema.safeParse(value);
  if (!result.success) {
    throw new Error("This file is not a supported ResumeForge backup.");
  }

  return result.data.resumes.map((resume) =>
    sanitizeResume(resume as ResumeDocument)
  );
}
