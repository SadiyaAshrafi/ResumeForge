import { z } from "zod";
import type { ResumeDocument } from "./types";
import { toPlainText } from "./utils";

export const aiReviewRequestSchema = z.object({
  resumeText: z.string().trim().min(40).max(20_000),
  jobDescription: z.string().trim().max(12_000).optional(),
});

export const aiReviewResponseSchema = z.object({
  compatibilityScore: z.number().int().min(0).max(100),
  summary: z.string().trim().min(1).max(600),
  strengths: z.array(z.string().trim().min(1).max(240)).max(4),
  improvements: z.array(z.string().trim().min(1).max(300)).max(6),
  formattingWarnings: z.array(z.string().trim().min(1).max(240)).max(5),
});

export type AiReviewResponse = z.infer<typeof aiReviewResponseSchema>;

export function createAiReviewText(resume: ResumeDocument): string {
  const sections = [
    resume.personalInfo.title && `Professional title: ${resume.personalInfo.title}`,
    toPlainText(resume.summary) && `Summary:\n${toPlainText(resume.summary)}`,
    resume.skills.length && `Skills:\n${resume.skills.join(", ")}`,
    resume.experience.length &&
      `Experience:\n${resume.experience
        .map((entry) =>
          [
            `${entry.title} at ${entry.company}`,
            `${entry.startDate} – ${entry.endDate}`,
            toPlainText(entry.description),
          ]
            .filter(Boolean)
            .join("\n")
        )
        .join("\n\n")}`,
    resume.education.length &&
      `Education:\n${resume.education
        .map((entry) =>
          [entry.degree, entry.institution, entry.graduationDate]
            .filter(Boolean)
            .join(" — ")
        )
        .join("\n")}`,
    resume.projects.length &&
      `Projects:\n${resume.projects
        .map((entry) =>
          [entry.name, toPlainText(entry.description)].filter(Boolean).join("\n")
        )
        .join("\n\n")}`,
    resume.achievements.length &&
      `Achievements:\n${resume.achievements
        .map((entry) =>
          [
            entry.title,
            entry.organization,
            entry.date,
            toPlainText(entry.description),
          ]
            .filter(Boolean)
            .join(" — ")
        )
        .join("\n")}`,
    resume.certifications.length &&
      `Certifications:\n${resume.certifications
        .map((entry) => [entry.name, entry.issuer].filter(Boolean).join(" — "))
        .join("\n")}`,
    resume.languages.length && `Languages:\n${resume.languages.join(", ")}`,
    resume.volunteering.length &&
      `Volunteering:\n${resume.volunteering
        .map((entry) =>
          [
            `${entry.role} at ${entry.organization}`,
            toPlainText(entry.description),
          ]
            .filter(Boolean)
            .join("\n")
        )
        .join("\n\n")}`,
  ];

  return sections.filter(Boolean).join("\n\n").slice(0, 20_000);
}
