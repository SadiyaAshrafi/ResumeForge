import type { ResumeDocument } from "./types";
import { toPlainText } from "./utils";

const roleProfiles = [
  {
    title: "Frontend Developer",
    terms: ["javascript", "typescript", "react", "html", "css", "accessibility", "frontend", "ui"],
    guidance: "Show a deployed interface and explain how you improved usability, performance, or accessibility.",
  },
  {
    title: "Backend Developer",
    terms: ["node", "python", "java", "api", "sql", "database", "backend", "microservices"],
    guidance: "Highlight API design, data modeling, reliability, and measurable improvements in latency or scale.",
  },
  {
    title: "Software Engineer",
    terms: ["software", "programming", "javascript", "typescript", "python", "java", "testing", "git"],
    guidance: "Connect your strongest technical skills to shipped work and include the impact of your contributions.",
  },
  {
    title: "Data Analyst",
    terms: ["sql", "excel", "tableau", "power bi", "analytics", "dashboard", "statistics", "visualization"],
    guidance: "Add examples of turning data into decisions, with the tools used and the outcomes measured.",
  },
  {
    title: "Data Scientist",
    terms: ["python", "machine learning", "statistics", "pandas", "model", "sql", "data science", "scikit"],
    guidance: "Feature an end-to-end analysis or model, its evaluation method, and its real-world limitations.",
  },
  {
    title: "Product Manager",
    terms: ["product", "roadmap", "stakeholder", "user research", "metrics", "prioritization", "launch", "agile"],
    guidance: "Describe a product decision, the customer evidence behind it, and the result after launch.",
  },
  {
    title: "Project Manager",
    terms: ["project management", "project", "agile", "scrum", "planning", "stakeholder", "budget", "delivery"],
    guidance: "Quantify project scope, timelines, budgets, and how you kept teams aligned through delivery.",
  },
  {
    title: "UX/UI Designer",
    terms: ["figma", "user research", "wireframe", "prototype", "usability", "design system", "ux", "ui"],
    guidance: "Link a portfolio case study showing the research, design iterations, and user outcome.",
  },
  {
    title: "DevOps Engineer",
    terms: ["aws", "azure", "docker", "kubernetes", "ci cd", "terraform", "linux", "devops"],
    guidance: "Show how your automation or infrastructure work improved deployment speed, uptime, or recovery.",
  },
  {
    title: "Digital Marketing Specialist",
    terms: ["seo", "content", "campaign", "social media", "marketing", "analytics", "email marketing", "conversion"],
    guidance: "Include campaign goals, channels, audience, and results such as reach, leads, or conversion lift.",
  },
  {
    title: "Cybersecurity Analyst",
    terms: ["cybersecurity", "security", "siem", "incident response", "vulnerability", "network", "soc", "risk"],
    guidance: "Describe security work with scope and outcomes while avoiding sensitive operational details.",
  },
] as const;

export interface CareerRoleSuggestion {
  title: string;
  matchingSkills: string[];
  guidance: string;
}

export function getCareerRoleSuggestions(
  resume: ResumeDocument
): CareerRoleSuggestion[] {
  const content = [
    resume.personalInfo.title,
    toPlainText(resume.summary),
    ...resume.skills,
    ...resume.experience.flatMap((entry) => [
      entry.title,
      toPlainText(entry.description),
    ]),
    ...resume.education.map((entry) => entry.degree),
    ...resume.projects.flatMap((entry) => [
      entry.name,
      toPlainText(entry.description),
    ]),
    ...resume.certifications.map((entry) => entry.name),
  ]
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  if (!content) return [];
  const searchableText = ` ${content} `;

  return roleProfiles
    .map((profile) => {
      const matchingSkills = profile.terms.filter((term) => {
        const normalizedTerm = term.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        return searchableText.includes(` ${normalizedTerm} `);
      });

      return {
        title: profile.title,
        matchingSkills,
        guidance: profile.guidance,
      };
    })
    .filter((suggestion) => suggestion.matchingSkills.length > 0)
    .sort(
      (left, right) =>
        right.matchingSkills.length - left.matchingSkills.length
    )
    .slice(0, 3);
}
