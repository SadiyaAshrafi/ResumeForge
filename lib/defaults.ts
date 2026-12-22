import { generateId } from "./utils";
import type {
  ResumeDocument,
  PersonalInfo,
  ExperienceEntry,
  EducationEntry,
  ProjectEntry,
  AchievementEntry,
  CertificationEntry,
  VolunteerEntry,
  ResumeSettings,
  ResumeMetadata,
  SectionKey,
} from "./types";

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  "personalInfo",
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "achievements",
  "certifications",
  "languages",
  "volunteering",
];

export function createEmptyPersonalInfo(): PersonalInfo {
  return {
    fullName: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    website: "",
    photo: "",
  };
}

export function createEmptyExperience(): ExperienceEntry {
  return {
    id: generateId(),
    title: "",
    company: "",
    startDate: "",
    endDate: "",
    description: "",
  };
}

export function createEmptyEducation(): EducationEntry {
  return {
    id: generateId(),
    degree: "",
    institution: "",
    graduationDate: "",
  };
}

export function createEmptyProject(): ProjectEntry {
  return {
    id: generateId(),
    name: "",
    description: "",
    link: "",
  };
}

export function createEmptyAchievement(): AchievementEntry {
  return {
    id: generateId(),
    title: "",
    organization: "",
    date: "",
    description: "",
  };
}

export function createEmptyCertification(): CertificationEntry {
  return {
    id: generateId(),
    name: "",
    issuer: "",
    issueDate: "",
    expiryDate: "",
    credentialId: "",
    credentialUrl: "",
    proofCheckedByUser: false,
  };
}

export function createEmptyVolunteerEntry(): VolunteerEntry {
  return {
    id: generateId(),
    role: "",
    organization: "",
    startDate: "",
    endDate: "",
    description: "",
  };
}

export function createDefaultSettings(): ResumeSettings {
  return {
    order: [...DEFAULT_SECTION_ORDER],
    isPublic: false,
    publicSlug: null,
  };
}

export function createDefaultMetadata(): ResumeMetadata {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    title: "Untitled Resume",
    createdAt: now,
    updatedAt: now,
    cloudOwnerId: null,
    templateId: "standard-pro",
    theme: { primaryColor: "#52794e", isDarkMode: false },
  };
}

export function createEmptyResume(): ResumeDocument {
  return {
    metadata: createDefaultMetadata(),
    personalInfo: createEmptyPersonalInfo(),
    summary: "",
    experience: [],
    education: [],
    skills: [],
    projects: [],
    achievements: [],
    certifications: [],
    languages: [],
    volunteering: [],
    settings: createDefaultSettings(),
  };
}
