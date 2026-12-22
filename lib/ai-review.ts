import { z } from "zod";
import type { ResumeDocument } from "./types";
import { toPlainText } from "./utils";

export const aiReviewRequestSchema = z.object({
  resumeText: z.string().trim().min(20).max(20_000),
  jobDescription: z.string().trim().max(12_000).optional(),
});

export const aiReviewResponseSchema = z.object({
  compatibilityScore: z.number().int().min(0).max(100),
  summary: z.string().trim().min(1).max(600),
  strengths: z.array(z.string().trim().min(1).max(240)).max(4),
  improvements: z.array(z.string().trim().min(1).max(300)).max(6),
  formattingWarnings: z.array(z.string().trim().min(1).max(240)).max(5),
  engine: z.enum(["gemini", "local-smart"]).optional(),
});

export type AiReviewResponse = z.infer<typeof aiReviewResponseSchema>;

export const enhanceRequestSchema = z.object({
  text: z.string().trim().min(5).max(3_000),
  context: z.string().trim().max(200).optional(),
});

export const enhanceResponseSchema = z.object({
  variations: z.object({
    leadership: z.string().trim().min(1),
    technical: z.string().trim().min(1),
    business: z.string().trim().min(1),
  }),
  engine: z.enum(["gemini", "local-smart"]).optional(),
});

export type EnhanceResponse = z.infer<typeof enhanceResponseSchema>;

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

const STRONG_VERBS = [
  "architected", "built", "created", "delivered", "designed", "developed",
  "directed", "drove", "engineered", "established", "executed", "grew",
  "implemented", "improved", "increased", "launched", "led", "mentored",
  "migrated", "optimized", "orchestrated", "pioneered", "reduced", "refactored",
  "scaled", "shipped", "spearheaded", "streamlined",
];

export function runLocalSmartReview(
  resumeText: string,
  jobDescription?: string
): AiReviewResponse {
  const lower = resumeText.toLowerCase();
  const words = resumeText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasSummary = /^summary:/im.test(resumeText);
  const hasExperience = /^experience:/im.test(resumeText);
  const hasEducation = /^education:/im.test(resumeText);
  const hasSkills = /^skills:/im.test(resumeText);
  const hasProjects = /^projects:/im.test(resumeText);

  const metricsMatches = resumeText.match(/\b\d+(?:[.,]\d+)?%|\$\s?\d+|\b\d+\+/g) ?? [];
  const verbHits = STRONG_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, "i").test(lower)
  );
  const passivePhrases = (
    lower.match(/\b(responsible for|helped with|worked on|assisted in|duties included)\b/g) ?? []
  );

  let score = 35;
  if (hasSummary) score += 10;
  if (hasExperience) score += 15;
  if (hasEducation) score += 10;
  if (hasSkills) score += 10;
  if (hasProjects) score += 5;
  score += Math.min(10, metricsMatches.length * 3);
  score += Math.min(8, verbHits.length * 2);
  if (wordCount >= 120 && wordCount <= 850) score += 5;
  score -= Math.min(10, passivePhrases.length * 4);

  // JD overlap if provided
  let jdOverlapPct: number | null = null;
  let missingJdTerms: string[] = [];
  if (jobDescription && jobDescription.trim().length > 10) {
    const stopWords = new Set([
      "about","after","also","and","are","all","any","for","from","has",
      "have","how","into","its","our","out","per","the","their","this",
      "through","with","will","you","your","who","what","when","where",
      "which","while","years","year","work","team","role","must","can",
      "able","using","ability","strong","including","such","within","need",
    ]);
    const jdTerms = [
      ...new Set(
        (jobDescription.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) ?? []).filter(
          (t) => !stopWords.has(t)
        )
      ),
    ];
    const matched = jdTerms.filter((term) => lower.includes(term));
    missingJdTerms = jdTerms.filter((term) => !lower.includes(term)).slice(0, 5);
    jdOverlapPct = jdTerms.length ? Math.round((matched.length / jdTerms.length) * 100) : 0;
    score = Math.round(score * 0.75 + jdOverlapPct * 0.25);
  }

  score = Math.max(15, Math.min(98, score));

  const strengths: string[] = [];
  if (verbHits.length >= 2) {
    strengths.push(`Uses strong action verbs (${verbHits.slice(0, 4).join(", ")}).`);
  }
  if (metricsMatches.length >= 2) {
    strengths.push(`Includes ${metricsMatches.length} quantified outcomes (${metricsMatches.slice(0, 3).join(", ")}).`);
  }
  if (hasSummary && hasExperience && hasSkills) {
    strengths.push("Contains core ATS-scannable sections (Summary, Experience, Skills).");
  }
  if (jdOverlapPct !== null && jdOverlapPct >= 50) {
    strengths.push(`Strong alignment (${jdOverlapPct}% term overlap) with the target job description.`);
  }
  if (strengths.length === 0) {
    strengths.push("Clean plain-text structure ready for ATS parsing.");
  }

  const improvements: string[] = [];
  if (metricsMatches.length < 2) {
    improvements.push("Add measurable outcomes (e.g., %, time saved, user scale) to your bullets.");
  }
  if (passivePhrases.length > 0) {
    improvements.push(`Replace passive phrases like "${passivePhrases[0]}" with action verbs (e.g., Engineered, Spearheaded).`);
  }
  if (!hasSummary) {
    improvements.push("Add a concise 2–3 sentence Professional Summary tailored to your target role.");
  }
  if (!hasSkills) {
    improvements.push("List 6–10 core technical and domain skills for better ATS keyword matching.");
  }
  if (missingJdTerms.length > 0) {
    improvements.push(`Consider incorporating relevant JD terms where accurate: ${missingJdTerms.join(", ")}.`);
  }
  if (wordCount < 90) {
    improvements.push("Expand your experience or project bullets with specific tools and results.");
  }

  const formattingWarnings: string[] = [];
  if (wordCount > 900) {
    formattingWarnings.push("Resume text exceeds ~900 words; consider trimming older roles to fit 1–2 pages.");
  }
  if (!hasEducation) {
    formattingWarnings.push("No Education section detected; many ATS forms check for degree or training.");
  }

  const summary =
    jdOverlapPct !== null
      ? `Smart ATS analysis scored ${score}/100 with ${jdOverlapPct}% keyword overlap against the target job description. ${strengths[0]}`
      : `Smart ATS analysis scored ${score}/100 across ${wordCount} words with ${metricsMatches.length} quantified metrics and ${verbHits.length} strong action verbs.`;

  return {
    compatibilityScore: score,
    summary,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 6),
    formattingWarnings: formattingWarnings.slice(0, 5),
    engine: "local-smart",
  };
}

export function runLocalImpactAmplifier(
  rawText: string,
  context?: string
): EnhanceResponse["variations"] {
  const cleaned = rawText
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[•*-]\s*/, "")
    .replace(/\.$/, "");

  const core = cleaned
    .replace(/^(i\s+|we\s+|responsible for\s+|worked on\s+|helped with\s+|made\s+|built\s+)/i, "")
    .trim();

  const subject = core || cleaned || "key project deliverables";
  const hasMetric = /\b\d+(?:[.,]\d+)?%|\$\s?\d|\b\d+\+/.test(cleaned);
  const metricSuffix = hasMetric ? "" : ", improving team efficiency by [X]%";
  const roleHint = context ? ` (${context})` : "";

  const lowerFirst = subject.charAt(0).toLowerCase() + subject.slice(1);

  return {
    leadership: `Spearheaded cross-functional delivery of ${lowerFirst}${roleHint}, aligning stakeholders and mentoring peers to hit 100% of milestone targets.`,
    technical: `Engineered and optimized ${lowerFirst}, implementing modular architecture and automated quality checks${hasMetric ? "" : " that reduced latency by [X]%"}.`,
    business: `Delivered ${lowerFirst}${metricSuffix} while supporting [Y]+ active users and accelerating product release velocity.`,
  };
}
