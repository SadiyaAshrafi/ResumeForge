import mammoth from "mammoth";
import { createEmptyResume } from "./defaults";
import { generateId, getSafeHttpUrl } from "./utils";
import type {
  AchievementEntry,
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  VolunteerEntry,
} from "./types";

const MAX_FILE_SIZE = 12 * 1024 * 1024;
const MAX_PDF_PAGES = 30;
const MAX_TEXT_LENGTH = 100_000;

type ResumeSection =
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "achievements"
  | "certifications"
  | "languages"
  | "volunteering";

const sectionHeadings: Record<ResumeSection, RegExp> = {
  summary: /^(professional summary|summary|profile|objective|career objective)$/i,
  experience: /^(professional experience|work experience|employment history|experience|employment)$/i,
  education: /^(education|academic background|academics|qualifications)$/i,
  skills: /^(technical skills|core skills|key skills|skills|technologies)$/i,
  projects: /^(selected projects|personal projects|projects)$/i,
  achievements: /^(achievements|awards|honors|recognition)$/i,
  certifications: /^(certifications|certificates|licenses)$/i,
  languages: /^(languages|language skills)$/i,
  volunteering: /^(volunteering|volunteer experience|community involvement)$/i,
};

function isResumeSection(value: string): ResumeSection | null {
  const heading = value.replace(/:$/, "").trim();
  return (
    (Object.entries(sectionHeadings).find(([, expression]) =>
      expression.test(heading)
    )?.[0] as ResumeSection | undefined) ?? null
  );
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
  });

  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PDF_PAGES) {
      await pdf.destroy();
      throw new Error(`PDFs must be ${MAX_PDF_PAGES} pages or fewer.`);
    }

    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let line = "";

      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        line = `${line}${line ? " " : ""}${item.str.trim()}`;
        if (item.hasEOL) {
          lines.push(line);
          line = "";
        }
      }

      if (line) lines.push(line);
      pages.push(lines.join("\n"));
    }

    await pdf.destroy();
    return pages.join("\n");
  } catch (error) {
    await loadingTask.destroy();
    throw error;
  }
}

export async function extractResumeText(file: File): Promise<string> {
  if (file.size === 0) throw new Error("The selected file is empty.");
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Choose a PDF or DOCX file smaller than 12 MB.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase();
  let text: string;

  if (extension === "pdf" || file.type === "application/pdf") {
    text = await extractPdfText(file);
  } else if (
    extension === "docx" ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({
      arrayBuffer: await file.arrayBuffer(),
    });
    text = result.value;
  } else {
    throw new Error("Choose a PDF or Microsoft Word DOCX file.");
  }

  const normalized = text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) {
    throw new Error(
      "No selectable text was found. Scanned PDFs need OCR before they can be imported."
    );
  }
  if (normalized.length > MAX_TEXT_LENGTH) {
    throw new Error("This resume contains too much text to import safely.");
  }

  return normalized;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toRichText(lines: string[]): string {
  return lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line.replace(/^[•●▪*-]\s*/, ""))}</p>`)
    .join("");
}

function splitBlocks(lines: string[]): string[][] {
  const blocks: string[][] = [];
  let current: string[] = [];

  for (const line of lines) {
    if (!line.trim()) {
      if (current.length) blocks.push(current);
      current = [];
    } else {
      current.push(line.trim());
    }
  }
  if (current.length) blocks.push(current);
  return blocks;
}

function dateRange(lines: string[]): { startDate: string; endDate: string } {
  const date = String.raw`(?:[A-Za-z]{3,9}\s+)?(?:(?:0?[1-9]|1[0-2])\/)?(?:19|20)\d{2}`;
  const match = lines
    .join(" ")
    .match(new RegExp(`\\b(${date})\\s*(?:-|–|—|to)\\s*(Present|Current|${date})\\b`, "i"));
  return {
    startDate: match?.[1] ?? "",
    endDate: match?.[2] ?? "",
  };
}

function readSections(text: string): Map<ResumeSection, string[]> {
  const sections = new Map<ResumeSection, string[]>();
  let activeSection: ResumeSection | null = null;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    const heading = isResumeSection(line);
    if (heading) {
      activeSection = heading;
      if (!sections.has(heading)) sections.set(heading, []);
      continue;
    }
    if (activeSection) sections.get(activeSection)?.push(line);
  }

  return sections;
}

function entriesFromBlocks(lines: string[]): string[][] {
  const blocks = splitBlocks(lines);
  if (blocks.length > 1) return blocks;
  return lines.length ? [lines.filter(Boolean)] : [];
}

function parseExperience(lines: string[]): ExperienceEntry[] {
  return entriesFromBlocks(lines).map((block) => {
    const titleIndex = block.findIndex(
      (line) => !/^(?:19|20)\d{2}\b/.test(line) && !/^[•●▪*-]/.test(line)
    );
    const title = titleIndex >= 0 ? block[titleIndex] : "";
    const remaining = block.filter((_, index) => index !== titleIndex);
    const dateLine = remaining.find((line) => dateRange([line]).startDate);
    const company = remaining.find(
      (line) => line !== dateLine && !/^[•●▪*-]/.test(line)
    ) ?? "";
    const descriptionLines = remaining.filter(
      (line) => line !== dateLine && line !== company
    );
    const dates = dateRange(block);

    return {
      id: generateId(),
      title,
      company,
      startDate: dates.startDate,
      endDate: dates.endDate,
      description: toRichText(descriptionLines),
    };
  });
}

function parseEducation(lines: string[]): EducationEntry[] {
  return entriesFromBlocks(lines).map((block) => {
    const graduationDate = block.find((line) => /\b(?:19|20)\d{2}\b/.test(line)) ?? "";
    const values = block.filter((line) => line !== graduationDate);
    return {
      id: generateId(),
      degree: values[0] ?? "",
      institution: values[1] ?? "",
      graduationDate: graduationDate.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "",
    };
  });
}

function parseSimpleEntries<T extends AchievementEntry | CertificationEntry | VolunteerEntry>(
  lines: string[],
  createEntry: (title: string, rest: string[], id: string) => T
): T[] {
  return entriesFromBlocks(lines).map((block) => {
    const title = block[0] ?? "";
    return createEntry(title, block.slice(1), generateId());
  });
}

export function parseResumeText(text: string, fileName: string) {
  const resume = createEmptyResume();
  const lines = text.split("\n").map((line) => line.trim());
  const sectionStart = lines.findIndex((line) => isResumeSection(line));
  const preamble = (sectionStart < 0 ? lines : lines.slice(0, sectionStart))
    .filter(Boolean);
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  const phone = text.match(/(?:\+\d[\d\s().-]{6,}\d|\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b)/)?.[0] ?? "";
  const linkedin = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[^\s,|]+/i)?.[0] ?? "";
  const github = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s,|]+/i)?.[0] ?? "";
  const websiteLine = text.split("\n").find(
    (line) =>
      !line.includes("@") &&
      !/linkedin\.com/i.test(line) &&
      !/github\.com/i.test(line) &&
      /(?:https?:\/\/|www\.)/i.test(line)
  );
  const websiteCandidate = websiteLine?.match(
    /(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s,|]*)?/i
  )?.[0] ?? "";
  const contacts = new Set([email, phone, linkedin, github].filter(Boolean));
  const cleanPreamble = preamble.filter(
    (line) =>
      !contacts.has(line) &&
      !line.includes("@") &&
      !/linkedin\.com/i.test(line) &&
      !/github\.com/i.test(line) &&
      !/^(?:https?:\/\/|www\.)/i.test(line)
  );

  resume.metadata.title = fileName.replace(/\.(pdf|docx)$/i, "") || "Imported Resume";
  resume.personalInfo.fullName = cleanPreamble[0] ?? "";
  resume.personalInfo.title = cleanPreamble[1] ?? "";
  resume.personalInfo.email = email;
  resume.personalInfo.phone = phone;
  resume.personalInfo.linkedin = linkedin;
  resume.personalInfo.github = github;
  resume.personalInfo.website = getSafeHttpUrl(websiteCandidate) ?? "";

  const sections = readSections(text);
  const section = (key: ResumeSection) => sections.get(key) ?? [];
  resume.summary = toRichText(section("summary"));
  resume.experience = parseExperience(section("experience"));
  resume.education = parseEducation(section("education"));
  resume.skills = section("skills")
    .flatMap((line) => line.split(/[,;|•]/))
    .map((skill) => skill.replace(/^[\s*-]+/, "").trim())
    .filter((skill) => skill.length > 1 && skill.length <= 80);

  resume.projects = entriesFromBlocks(section("projects")).map((block) => ({
    id: generateId(),
    name: block[0] ?? "",
    description: toRichText(block.slice(1)),
    link: "",
  }));
  resume.achievements = parseSimpleEntries(
    section("achievements"),
    (title, rest, id) => ({
      id,
      title,
      organization: "",
      date: rest.find((line) => /\b(?:19|20)\d{2}\b/.test(line)) ?? "",
      description: toRichText(rest),
    })
  );
  resume.certifications = parseSimpleEntries(
    section("certifications"),
    (name, rest, id) => ({
      id,
      name,
      issuer: rest[0] ?? "",
      issueDate: "",
      expiryDate: "",
      credentialId: "",
      credentialUrl: "",
      proofCheckedByUser: false,
    })
  );
  resume.languages = section("languages")
    .flatMap((line) => line.split(/[,;|•]/))
    .map((language) => language.replace(/^[\s*-]+/, "").trim())
    .filter(Boolean);
  resume.volunteering = parseSimpleEntries(
    section("volunteering"),
    (role, rest, id) => ({
      id,
      role,
      organization: rest[0] ?? "",
      startDate: "",
      endDate: "",
      description: toRichText(rest.slice(1)),
    })
  );

  return resume;
}
