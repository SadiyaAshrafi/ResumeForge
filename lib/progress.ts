import type { ResumeDocument, SectionKey } from "./types";
import { toPlainText } from "./utils";

export interface ResumeProgressStep {
  section: SectionKey;
  label: string;
  complete: boolean;
}

export function getResumeProgress(resume: ResumeDocument): ResumeProgressStep[] {
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    resume.personalInfo.email.trim()
  );
  const hasExperience = resume.experience.some(
    (entry) =>
      entry.title.trim() &&
      entry.company.trim() &&
      toPlainText(entry.description)
  );
  const hasProject = resume.projects.some(
    (entry) => entry.name.trim() && toPlainText(entry.description)
  );

  return [
    {
      section: "personalInfo",
      label: "Contact details",
      complete: Boolean(resume.personalInfo.fullName.trim() && validEmail),
    },
    {
      section: "summary",
      label: "Professional summary",
      complete: toPlainText(resume.summary).length >= 80,
    },
    {
      section: "experience",
      label: "Experience or a project",
      complete: Boolean(hasExperience || hasProject),
    },
    {
      section: "education",
      label: "Education",
      complete: resume.education.some(
        (entry) => entry.degree.trim() && entry.institution.trim()
      ),
    },
    {
      section: "skills",
      label: "Five or more skills",
      complete: resume.skills.filter(Boolean).length >= 5,
    },
  ];
}
