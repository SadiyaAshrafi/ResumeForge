import { DEFAULT_SECTION_ORDER } from "./defaults";
import type { ResumeDocument } from "./types";
import { generateId } from "./utils";

export const SAMPLE_JOB_DESCRIPTION = `Senior Frontend / Full Stack Engineer
We are looking for a Senior Frontend Engineer to build fast, accessible web applications using React, TypeScript, Next.js, and Tailwind CSS.
Responsibilities:
- Architect reusable UI component libraries and state management with Zustand.
- Optimize Core Web Vitals (LCP, INP) and implement client-side IndexedDB caching.
- Integrate REST and GraphQL APIs, Node.js services, and CI/CD automated testing with Jest or Playwright.
- Collaborate with product designers in Figma to ship WCAG 2.1 AA compliant interfaces.
Requirements:
- 3+ years with React, TypeScript, Next.js, Tailwind CSS, Git, and Docker.`;

export function createSampleTechResume(): ResumeDocument {
  const now = new Date().toISOString();
  return {
    metadata: {
      id: generateId(),
      title: "Alex Developer — Senior Frontend Engineer",
      createdAt: now,
      updatedAt: now,
      cloudOwnerId: null,
      templateId: "tech-modern",
      theme: { primaryColor: "#059669", isDarkMode: false },
    },
    personalInfo: {
      fullName: "Alex Developer",
      title: "Senior Frontend Engineer",
      email: "alex.developer@example.com",
      phone: "+1-555-0199",
      location: "San Francisco, CA",
      linkedin: "linkedin.com/in/alexdev",
      github: "github.com/alexdev",
      website: "alexdev.com",
      photo: "",
    },
    summary:
      "<p>Results-driven Senior Frontend Engineer with 5+ years of experience building local-first, high-performance web applications using React, TypeScript, and Next.js. Improved Core Web Vitals by 40% and led accessible design-system adoption across 4 product squads.</p>",
    experience: [
      {
        id: generateId(),
        title: "Senior Frontend Engineer",
        company: "TechCorp Inc.",
        startDate: "2023-01",
        endDate: "Present",
        description:
          "<ul><li>Spearheaded migration of flagship dashboard to Next.js 15 App Router, reducing Largest Contentful Paint (LCP) by 42%.</li><li>Engineered a local-first IndexedDB persistence layer with Zustand, cutting API roundtrips by 60%.</li><li>Mentored 4 junior engineers and established WCAG 2.1 AA accessibility checks in CI/CD.</li></ul>",
      },
      {
        id: generateId(),
        title: "Frontend Developer",
        company: "CloudScale Labs",
        startDate: "2020-06",
        endDate: "2022-12",
        description:
          "<ul><li>Built a reusable React + Tailwind CSS design system of 35+ components adopted across 3 internal apps.</li><li>Collaborated with backend teams on Node.js REST APIs and reduced bundle size by 28%.</li></ul>",
      },
    ],
    education: [
      {
        id: generateId(),
        degree: "B.S. in Computer Science",
        institution: "University of Technology",
        graduationDate: "2020-05",
      },
    ],
    skills: [
      "React",
      "TypeScript",
      "Next.js",
      "Tailwind CSS",
      "Node.js",
      "Zustand",
      "IndexedDB",
      "Git",
    ],
    projects: [
      {
        id: generateId(),
        name: "ResumeForge 2.0",
        description:
          "<p>Local-first intelligent resume studio with TipTap rich text editing, ATS scoring, and instant web resume sharing (1,200+ GitHub stars).</p>",
        link: "github.com/alexdev/resumeforge",
      },
    ],
    achievements: [
      {
        id: generateId(),
        title: "Engineering Excellence Award",
        organization: "TechCorp Inc.",
        date: "2024",
        description: "<p>Recognized for zero-downtime migration serving 150k+ monthly active users.</p>",
      },
    ],
    certifications: [
      {
        id: generateId(),
        name: "AWS Certified Developer – Associate",
        issuer: "Amazon Web Services",
        issueDate: "2024",
        expiryDate: "2027",
        credentialId: "AWS-DEV-9042",
        credentialUrl: "",
        proofCheckedByUser: false,
      },
    ],
    languages: ["English — Native", "Spanish — Conversational"],
    volunteering: [],
    settings: {
      order: [...DEFAULT_SECTION_ORDER],
      isPublic: false,
      publicSlug: null,
    },
  };
}

export function createSampleGradResume(): ResumeDocument {
  const now = new Date().toISOString();
  return {
    metadata: {
      id: generateId(),
      title: "Sarah Lin — Marketing & Product Grad",
      createdAt: now,
      updatedAt: now,
      cloudOwnerId: null,
      templateId: "creative",
      theme: { primaryColor: "#c96e45", isDarkMode: false },
    },
    personalInfo: {
      fullName: "Sarah Lin",
      title: "Digital Marketing & Growth Associate",
      email: "sarah.lin@example.com",
      phone: "+1-555-0142",
      location: "Austin, TX",
      linkedin: "linkedin.com/in/sarahlin",
      github: "",
      website: "sarahlin.portfolio.site",
      photo: "",
    },
    summary:
      "<p>Analytical 2026 Marketing graduate with hands-on internship experience in SEO, content strategy, and conversion optimization. Grew campus campaign engagement by 45% through data-driven A/B testing.</p>",
    experience: [
      {
        id: generateId(),
        title: "Growth Marketing Intern",
        company: "BrightWave Digital",
        startDate: "2025-05",
        endDate: "2025-08",
        description:
          "<ul><li>Executed email and social media campaigns reaching 18,000+ subscribers, lifting click-through rates by 22%.</li><li>Audited 40+ landing pages for SEO keywords and improved organic impressions by 31%.</li></ul>",
      },
    ],
    education: [
      {
        id: generateId(),
        degree: "B.B.A. in Marketing & Analytics",
        institution: "State University",
        graduationDate: "2026-05",
      },
    ],
    skills: [
      "SEO",
      "Content Strategy",
      "Google Analytics",
      "Email Marketing",
      "Social Media",
      "Copywriting",
      "Figma",
    ],
    projects: [
      {
        id: generateId(),
        name: "Campus Launch Campaign",
        description:
          "<p>Led a 4-student team to launch a sustainability initiative, attracting 650+ signups in 2 weeks.</p>",
        link: "sarahlin.portfolio.site/campus",
      },
    ],
    achievements: [],
    certifications: [],
    languages: ["English — Fluent"],
    volunteering: [],
    settings: {
      order: [...DEFAULT_SECTION_ORDER],
      isPublic: false,
      publicSlug: null,
    },
  };
}
