import type { ResumeDocument } from "./types";
import { toPlainText } from "./utils";

const roleProfiles = [
  {
    title: "Frontend Developer",
    terms: ["javascript", "typescript", "react", "next", "html", "css", "tailwind", "accessibility", "frontend", "ui"],
    guidance: "Show a deployed interface and explain how you improved usability, Core Web Vitals, or accessibility.",
  },
  {
    title: "Full Stack Engineer",
    terms: ["react", "next", "node", "typescript", "postgresql", "sql", "api", "rest", "docker", "fullstack"],
    guidance: "Connect frontend user flows with backend API design, database schema choices, and end-to-end latency.",
  },
  {
    title: "Backend Developer",
    terms: ["node", "python", "java", "go", "api", "sql", "postgresql", "database", "backend", "microservices", "redis"],
    guidance: "Highlight API design, data modeling, reliability, and measurable improvements in latency or scale.",
  },
  {
    title: "Software Engineer",
    terms: ["software", "programming", "javascript", "typescript", "python", "java", "testing", "git", "algorithms"],
    guidance: "Connect your strongest technical skills to shipped work and include the impact of your contributions.",
  },
  {
    title: "AI / ML Engineer",
    terms: ["python", "machine learning", "llm", "ai", "pytorch", "tensorflow", "rag", "nlp", "model", "embeddings"],
    guidance: "Document model evaluation benchmarks, inference latency, and how you prevented hallucinations in production.",
  },
  {
    title: "Data Analyst",
    terms: ["sql", "excel", "tableau", "power bi", "analytics", "dashboard", "statistics", "visualization", "python"],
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
    title: "DevOps / Cloud Engineer",
    terms: ["aws", "azure", "gcp", "docker", "kubernetes", "ci cd", "terraform", "linux", "devops"],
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
  recommendedSkills: string[];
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
      const matchingSkills: string[] = [];
      const recommendedSkills: string[] = [];

      for (const term of profile.terms) {
        const normalizedTerm = term.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        if (searchableText.includes(` ${normalizedTerm} `)) {
          matchingSkills.push(term);
        } else {
          recommendedSkills.push(term);
        }
      }

      return {
        title: profile.title,
        matchingSkills,
        recommendedSkills: recommendedSkills.slice(0, 4),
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
