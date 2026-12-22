// ─── Core Data Model (matches PRD §6) ───

export interface ResumeTheme {
  primaryColor: string;
  isDarkMode: boolean;
}

export interface ResumeMetadata {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  cloudOwnerId: string | null;
  templateId: TemplateId;
  theme: ResumeTheme;
}

export interface PersonalInfo {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  website: string;
  photo: string;
}

export interface ExperienceEntry {
  id: string;
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  description: string; // rich-text HTML
}

export interface EducationEntry {
  id: string;
  degree: string;
  institution: string;
  graduationDate: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  description: string;
  link: string;
}

export interface AchievementEntry {
  id: string;
  title: string;
  organization: string;
  date: string;
  description: string;
}

export interface CertificationEntry {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  expiryDate: string;
  credentialId: string;
  credentialUrl: string;
  proofCheckedByUser: boolean;
}

export interface VolunteerEntry {
  id: string;
  role: string;
  organization: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface ResumeSettings {
  order: SectionKey[];
  isPublic: boolean;
  publicSlug: string | null;
}

export interface ResumeDocument {
  metadata: ResumeMetadata;
  personalInfo: PersonalInfo;
  summary: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: string[];
  projects: ProjectEntry[];
  achievements: AchievementEntry[];
  certifications: CertificationEntry[];
  languages: string[];
  volunteering: VolunteerEntry[];
  settings: ResumeSettings;
}

// ─── Section keys for drag-and-drop ordering ───
export type SectionKey =
  | "personalInfo"
  | "summary"
  | "experience"
  | "projects"
  | "education"
  | "skills"
  | "achievements"
  | "certifications"
  | "languages"
  | "volunteering";

// ─── Template identifiers ───
export type TemplateId =
  | "standard-pro"
  | "tech-modern"
  | "creative"
  | "minimal"
  | "executive"
  | "photo-forward";

// ─── ATS Report ───
export interface AtsCheck {
  label: string;
  complete: boolean;
}

export interface AtsReport {
  score: number;
  checks: AtsCheck[];
  factors: AtsFactor[];
  suggestions: string[];
  keywordMatch: number | null;
  matchedTerms: string[];
  missingTerms: string[];
  totalTerms: number;
}

export interface MentorComment {
  id: string;
  section: SectionKey;
  author: string;
  text: string;
  createdAt: string;
  resolved: boolean;
}

export interface SharedResumeRecord {
  slug: string;
  resume: ResumeDocument;
  password?: string;
  viewCount: number;
  lastViewedAt: string | null;
  comments: MentorComment[];
  updatedAt: string;
}

export interface AtsFactor {
  label: string;
  score: number;
  maxScore: number;
}

// ─── JD Matcher AI response ───
export interface JdMatchResult {
  matchScore: number;
  missingKeywords: string[];
  suggestions: string[];
}

// ─── Impact Amplifier AI response ───
export interface EnhancedBullet {
  leadership: string;
  technical: string;
  business: string;
}
