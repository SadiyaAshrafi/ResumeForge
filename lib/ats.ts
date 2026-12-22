import type { AtsCheck, AtsFactor, AtsReport, ResumeDocument } from "./types";
import { toPlainText } from "./utils";

const stopWords = new Set([
  "about", "after", "also", "and", "are", "all", "any", "for", "from",
  "has", "have", "how", "into", "its", "our", "out", "per", "the",
  "their", "this", "through", "with", "will", "you", "your", "who",
  "what", "when", "where", "which", "while", "years", "year", "work",
  "team", "role", "must", "can", "able", "using", "ability", "strong",
  "including", "such", "within", "need",
]);

function getTerms(text: string): string[] {
  return [
    ...new Set(
      (text.toLowerCase().match(/[a-z][a-z0-9+#.-]{2,}/g) ?? []).filter(
        (term) => !stopWords.has(term)
      )
    ),
  ];
}

function matchTerms(terms: string[], evidence: string): string[] {
  return terms.filter((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "i").test(
      evidence
    );
  });
}

export function computeAtsReport(
  resume: ResumeDocument,
  jobDescription: string
): AtsReport {
  const { personalInfo, summary, experience, education, skills, projects } = resume;
  const summaryText = toPlainText(summary);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    personalInfo.email.trim()
  );
  const contactParts = [
    Boolean(personalInfo.fullName.trim()),
    validEmail,
    Boolean(personalInfo.phone.trim()),
  ];
  const contactScore = Math.round(
    (contactParts.filter(Boolean).length / contactParts.length) * 15
  );
  const hasSummary = summaryText.length >= 80;
  const hasExperience = experience.some(
    (entry) =>
      entry.title.trim() &&
      entry.company.trim() &&
      toPlainText(entry.description)
  );
  const hasEducation = education.some(
    (entry) => entry.degree.trim() && entry.institution.trim()
  );
  const hasProject = projects.some(
    (entry) => entry.name.trim() && toPlainText(entry.description)
  );
  const hasExperienceOrProject = Boolean(hasExperience || hasProject);
  const hasSkills = skills.filter((skill) => skill.trim()).length >= 5;

  const evidenceParts = [
    personalInfo.title,
    summaryText,
    ...skills,
    ...experience.flatMap((entry) => [
      entry.title,
      entry.company,
      toPlainText(entry.description),
    ]),
    ...education.flatMap((entry) => [entry.degree, entry.institution]),
    ...projects.flatMap((entry) => [entry.name, toPlainText(entry.description)]),
    ...resume.achievements.flatMap((entry) => [
      entry.title,
      entry.organization,
      toPlainText(entry.description),
    ]),
    ...resume.certifications.flatMap((entry) => [entry.name, entry.issuer]),
    ...resume.languages,
    ...resume.volunteering.flatMap((entry) => [
      entry.role,
      entry.organization,
      toPlainText(entry.description),
    ]),
  ];
  const evidence = evidenceParts.join(" ").toLowerCase();
  const wordCount = evidence.split(/\s+/).filter(Boolean).length;
  const hasImpact = /\b\d+(?:[.,]\d+)?%?\b|\$\s?\d/.test(evidence);
  const conventionalOrder = ["summary", "experience", "education", "skills"];
  const sectionPositions = conventionalOrder.map((section) =>
    resume.settings.order.indexOf(section as (typeof resume.settings.order)[number])
  );
  const hasConventionalOrder = sectionPositions.every(
    (position, index) =>
      position >= 0 && (index === 0 || sectionPositions[index - 1] < position)
  );
  const readableLengthScore =
    wordCount >= 80 && wordCount <= 1000
      ? 5
      : wordCount >= 50 && wordCount <= 1200
        ? 2
        : 0;

  const jobTerms = getTerms(jobDescription);
  const matchedTerms = matchTerms(jobTerms, evidence);
  const missingTerms = jobTerms.filter((term) => !matchedTerms.includes(term));
  const keywordMatch =
    jobDescription.trim() && jobTerms.length
      ? Math.round((matchedTerms.length / jobTerms.length) * 100)
      : null;

  const factorScores: AtsFactor[] = [
    { label: "Contact details", score: contactScore, maxScore: 15 },
    {
      label: "Professional summary",
      score: summaryText.length >= 80 ? 15 : summaryText.length >= 40 ? 8 : summaryText ? 4 : 0,
      maxScore: 15,
    },
    {
      label: "Experience or project evidence",
      score: hasExperience ? 20 : hasProject ? 12 : 0,
      maxScore: 20,
    },
    {
      label: "Relevant skills",
      score: Math.round(
        (Math.min(skills.filter((skill) => skill.trim()).length, 5) / 5) * 10
      ),
      maxScore: 10,
    },
    { label: "Education", score: hasEducation ? 10 : 0, maxScore: 10 },
    { label: "Measurable outcomes", score: hasImpact ? 10 : 0, maxScore: 10 },
    { label: "Readable resume length", score: readableLengthScore, maxScore: 5 },
    { label: "Conventional section order", score: hasConventionalOrder ? 5 : 0, maxScore: 5 },
  ];
  const contentScore = factorScores.reduce((total, factor) => total + factor.score, 0);
  const score =
    keywordMatch === null
      ? Math.round((contentScore / 90) * 100)
      : contentScore + Math.round((keywordMatch / 100) * 10);
  const checks: AtsCheck[] = [
    { label: "Name, valid email, and phone", complete: contactParts.every(Boolean) },
    { label: "Focused summary of at least 80 characters", complete: hasSummary },
    { label: "Experience or a project with details", complete: hasExperienceOrProject },
    { label: "At least five skills", complete: hasSkills },
    { label: "Education and institution", complete: hasEducation },
    { label: "Measurable outcomes", complete: hasImpact },
    { label: "Conventional ATS-friendly section order", complete: hasConventionalOrder },
    {
      label:
        keywordMatch === null
          ? "Optional: match against a job description"
          : "Relevant terms from the job description",
      complete: keywordMatch === null || keywordMatch >= 50,
    },
  ];

  const suggestions: string[] = [];
  if (!personalInfo.fullName.trim()) suggestions.push("Add your full name.");
  if (!validEmail) suggestions.push("Add a valid professional email address.");
  if (!hasSummary) suggestions.push("Write a focused summary of at least two or three sentences.");
  if (!hasExperienceOrProject) suggestions.push("Add a role or project with concrete details.");
  if (!hasSkills) suggestions.push("Add at least five relevant skills.");
  if (!hasEducation) suggestions.push("Include your education details.");
  if (!hasImpact) suggestions.push("Add a measurable result where it accurately reflects your work.");
  if (wordCount > 1000) suggestions.push("Consider shortening the resume; long documents can be harder to scan.");
  if (!hasConventionalOrder) {
    suggestions.push("Use a conventional section order: summary, experience, education, then skills.");
  }
  if (keywordMatch !== null && matchedTerms.length < jobTerms.length) {
    const missing = jobTerms.filter((term) => !matchedTerms.includes(term)).slice(0, 5);
    if (missing.length) {
      suggestions.push(`Consider adding relevant terms where truthful: ${missing.join(", ")}.`);
    }
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    checks,
    factors:
      keywordMatch === null
        ? factorScores
        : [...factorScores, {
            label: "Job description keyword overlap",
            score: Math.round((keywordMatch / 100) * 10),
            maxScore: 10,
          }],
    suggestions: suggestions.slice(0, 6),
    keywordMatch,
    matchedTerms,
    missingTerms: missingTerms.slice(0, 12),
    totalTerms: jobTerms.length,
  };
}
