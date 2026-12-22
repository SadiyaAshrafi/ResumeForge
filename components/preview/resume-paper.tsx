"use client";

import React from "react";
import Image from "next/image";
import { cn, getSafeHttpUrl } from "@/lib/utils";
import type { ResumeDocument, SectionKey } from "@/lib/types";
import { Mail, Phone, MapPin, Globe, Briefcase, Code2 } from "lucide-react";

function HtmlContent({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

function ContactLink({ value, className }: { value: string; className?: string }) {
  const url = getSafeHttpUrl(value);
  return url ? (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn("underline decoration-current/40 underline-offset-2", className)}
    >
      {value}
    </a>
  ) : (
    <span className={className}>{value}</span>
  );
}

function getContactEntries(resume: ResumeDocument) {
  const p = resume.personalInfo;
  return [
    { icon: Mail, value: p.email },
    { icon: Phone, value: p.phone },
    { icon: MapPin, value: p.location },
    { icon: Briefcase, value: p.linkedin },
    { icon: Code2, value: p.github },
    { icon: Globe, value: p.website },
  ].filter((item) => item.value?.trim());
}

export function ResumePaper({
  resume,
  className,
}: {
  resume: ResumeDocument;
  className?: string;
}) {
  switch (resume.metadata.templateId) {
    case "tech-modern":
      return <TechModernTemplate resume={resume} className={className} />;
    case "creative":
      return <CreativeTemplate resume={resume} className={className} />;
    case "minimal":
      return <MinimalTemplate resume={resume} className={className} />;
    case "executive":
      return <ExecutiveTemplate resume={resume} className={className} />;
    case "photo-forward":
      return <PhotoForwardTemplate resume={resume} className={className} />;
    case "standard-pro":
    default:
      return <StandardProTemplate resume={resume} className={className} />;
  }
}

// ─── Shared ordered main section blocks ───
function renderSectionBody(
  key: SectionKey,
  resume: ResumeDocument,
  variant: {
    textClass?: string;
    mutedClass?: string;
    titleClass?: string;
    chipClass?: string;
    skillsAsChips?: boolean;
  }
) {
  const {
    summary,
    experience,
    education,
    skills,
    projects,
    achievements,
    certifications,
    languages,
    volunteering,
  } = resume;

  const textCls = variant.textClass ?? "text-[9px] leading-relaxed text-zinc-600";
  const mutedCls = variant.mutedClass ?? "text-[8px] text-zinc-500";
  const titleCls = variant.titleClass ?? "text-[9.5px] font-bold text-zinc-900";

  if (key === "summary" && summary) {
    return <HtmlContent html={summary} className={textCls} />;
  }

  if (key === "experience" && experience.length > 0) {
    return (
      <div className="space-y-2.5">
        {experience.map((exp) => (
          <div key={exp.id}>
            <div className="flex items-baseline justify-between gap-2">
              <strong className={titleCls}>{exp.title || "Role"}</strong>
              <span className={cn("shrink-0", mutedCls)}>
                {exp.startDate}
                {exp.startDate || exp.endDate ? " — " : ""}
                {exp.endDate || (exp.startDate ? "Present" : "")}
              </span>
            </div>
            {exp.company && <div className={cn("font-medium", mutedCls)}>{exp.company}</div>}
            {exp.description && (
              <HtmlContent
                html={exp.description}
                className={cn(
                  textCls,
                  "mt-1 [&_li]:ml-3.5 [&_li]:list-disc [&_ul]:mt-0.5"
                )}
              />
            )}
          </div>
        ))}
      </div>
    );
  }

  if (key === "projects" && projects.length > 0) {
    return (
      <div className="space-y-2">
        {projects.map((proj) => (
          <div key={proj.id}>
            <div className="flex flex-wrap items-baseline gap-2">
              <strong className={titleCls}>{proj.name || "Project"}</strong>
              {proj.link && (
                <ContactLink value={proj.link} className="text-[8px] text-blue-600" />
              )}
            </div>
            {proj.description && (
              <HtmlContent
                html={proj.description}
                className={cn(textCls, "mt-0.5 [&_li]:ml-3.5 [&_li]:list-disc")}
              />
            )}
          </div>
        ))}
      </div>
    );
  }

  if (key === "education" && education.length > 0) {
    return (
      <div className="space-y-1.5">
        {education.map((edu) => (
          <div key={edu.id} className="flex items-baseline justify-between gap-2">
            <div>
              <strong className={titleCls}>{edu.degree || "Degree"}</strong>
              {edu.institution && <div className={mutedCls}>{edu.institution}</div>}
            </div>
            <span className={cn("shrink-0", mutedCls)}>{edu.graduationDate}</span>
          </div>
        ))}
      </div>
    );
  }

  if (key === "skills" && skills.length > 0) {
    if (variant.skillsAsChips) {
      return (
        <div className="flex flex-wrap gap-1">
          {skills.map((skill) => (
            <span
              key={skill}
              className={cn(
                "rounded px-1.5 py-0.5 text-[8px] font-medium",
                variant.chipClass ?? "bg-zinc-100 text-zinc-700"
              )}
            >
              {skill}
            </span>
          ))}
        </div>
      );
    }
    return <p className={textCls}>{skills.join("  ·  ")}</p>;
  }

  if (key === "achievements" && achievements.length > 0) {
    return (
      <div className="space-y-2">
        {achievements.map((entry) => (
          <div key={entry.id}>
            <div className="flex items-baseline justify-between gap-2">
              <strong className={titleCls}>{entry.title || "Achievement"}</strong>
              <span className={mutedCls}>{entry.date}</span>
            </div>
            {entry.organization && <div className={mutedCls}>{entry.organization}</div>}
            {entry.description && <HtmlContent html={entry.description} className={cn(textCls, "mt-0.5")} />}
          </div>
        ))}
      </div>
    );
  }

  if (key === "certifications" && certifications.length > 0) {
    return (
      <div className="space-y-1.5">
        {certifications.map((entry) => {
          const url = getSafeHttpUrl(entry.credentialUrl);
          return (
            <div key={entry.id}>
              <div className="flex items-baseline justify-between gap-2">
                <strong className={titleCls}>{entry.name || "Certification"}</strong>
                <span className={mutedCls}>
                  {entry.issueDate}
                  {entry.expiryDate ? ` – ${entry.expiryDate}` : ""}
                </span>
              </div>
              {entry.issuer && <div className={mutedCls}>{entry.issuer}</div>}
              {entry.credentialId && (
                <div className={mutedCls}>ID: {entry.credentialId}</div>
              )}
              {url && (
                <a href={url} target="_blank" rel="noreferrer" className="text-[8px] text-blue-600 underline">
                  Verify credential
                </a>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (key === "languages" && languages.length > 0) {
    return <p className={textCls}>{languages.join("  ·  ")}</p>;
  }

  if (key === "volunteering" && volunteering.length > 0) {
    return (
      <div className="space-y-2">
        {volunteering.map((entry) => (
          <div key={entry.id}>
            <div className="flex items-baseline justify-between gap-2">
              <strong className={titleCls}>{entry.role || "Volunteer"}</strong>
              <span className={mutedCls}>
                {entry.startDate}
                {entry.endDate ? ` – ${entry.endDate}` : ""}
              </span>
            </div>
            {entry.organization && <div className={mutedCls}>{entry.organization}</div>}
            {entry.description && <HtmlContent html={entry.description} className={cn(textCls, "mt-0.5")} />}
          </div>
        ))}
      </div>
    );
  }

  return null;
}

const SECTION_TITLES: Record<SectionKey, string> = {
  personalInfo: "Personal Info",
  summary: "Professional Summary",
  experience: "Experience",
  projects: "Projects",
  education: "Education",
  skills: "Core Skills",
  achievements: "Achievements",
  certifications: "Certifications",
  languages: "Languages",
  volunteering: "Volunteering",
};

// ──────────────────────────────────────────────────────────────
// 1. STANDARD PRO (Classic Word ATS Single-Column Serif/Clean)
// ──────────────────────────────────────────────────────────────
function StandardProTemplate({ resume, className }: { resume: ResumeDocument; className?: string }) {
  const { personalInfo, settings } = resume;
  const contacts = getContactEntries(resume);

  return (
    <article
      className={cn(
        "mx-auto min-h-[570px] w-full bg-white p-8 font-[Georgia,serif] text-zinc-900 shadow-lg",
        className
      )}
      aria-label="Live resume preview — Professional"
    >
      <header className="mb-4 border-b-2 border-zinc-800 pb-3 text-center">
        <h1 className="text-2xl font-bold tracking-wide text-zinc-900">
          {personalInfo.fullName || "Your Name"}
        </h1>
        <p className="mt-0.5 font-sans text-[10px] font-semibold uppercase tracking-[.16em] text-blue-700">
          {personalInfo.title || "Your Professional Title"}
        </p>
        {contacts.length > 0 && (
          <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 font-sans text-[8px] text-zinc-600">
            {contacts.map((c, idx) => (
              <React.Fragment key={c.value}>
                {idx > 0 && <span className="text-zinc-300">|</span>}
                <ContactLink value={c.value} />
              </React.Fragment>
            ))}
          </div>
        )}
      </header>

      <div className="space-y-3 font-sans">
        {settings.order.map((key) => {
          if (key === "personalInfo") return null;
          const body = renderSectionBody(key, resume, {});
          if (!body) return null;
          return (
            <section key={key}>
              <h2 className="mb-1.5 border-b border-zinc-300 pb-0.5 font-serif text-[9.5px] font-bold uppercase tracking-wider text-zinc-900">
                {SECTION_TITLES[key]}
              </h2>
              {body}
            </section>
          );
        })}
      </div>
    </article>
  );
}

// ──────────────────────────────────────────────────────────────
// 2. TECH MODERN (Word Two-Column Dark Slate Sidebar + Monospace Pills)
// ──────────────────────────────────────────────────────────────
function TechModernTemplate({ resume, className }: { resume: ResumeDocument; className?: string }) {
  const { personalInfo, settings } = resume;
  const contacts = getContactEntries(resume);
  const sidebarKeys: SectionKey[] = ["skills", "languages", "certifications"];

  return (
    <article
      data-fullbleed="true"
      className={cn(
        "mx-auto grid min-h-[570px] w-full grid-cols-[34%_1fr] overflow-hidden bg-white font-sans text-zinc-800 shadow-lg",
        className
      )}
      aria-label="Live resume preview — Modern Tech"
    >
      {/* Left Dark Sidebar */}
      <aside className="flex flex-col gap-4 bg-slate-900 p-5 text-slate-100">
        {personalInfo.photo && (
          <div className="flex justify-center">
            <Image
              src={personalInfo.photo}
              alt=""
              width={72}
              height={72}
              unoptimized
              className="h-[72px] w-[72px] rounded-xl border-2 border-emerald-400/70 object-cover"
            />
          </div>
        )}

        <div>
          <h3 className="mb-2 border-b border-slate-700 pb-1 font-mono text-[8.5px] font-bold uppercase tracking-widest text-emerald-400">
            Contact
          </h3>
          <div className="space-y-1.5 text-[8px] text-slate-300">
            {contacts.length > 0 ? (
              contacts.map((c) => (
                <div key={c.value} className="flex items-start gap-1.5 break-all">
                  <c.icon className="mt-0.5 h-2.5 w-2.5 shrink-0 text-emerald-400" />
                  <ContactLink value={c.value} />
                </div>
              ))
            ) : (
              <span className="text-slate-500">Add contact info</span>
            )}
          </div>
        </div>

        {sidebarKeys.map((key) => {
          const body = renderSectionBody(key, resume, {
            skillsAsChips: true,
            chipClass: "border border-emerald-500/30 bg-slate-800 font-mono text-emerald-300",
            textClass: "text-[8px] leading-relaxed text-slate-300",
            mutedClass: "text-[7.5px] text-slate-400",
            titleClass: "text-[8.5px] font-semibold text-white",
          });
          if (!body) return null;
          return (
            <div key={key}>
              <h3 className="mb-2 border-b border-slate-700 pb-1 font-mono text-[8.5px] font-bold uppercase tracking-widest text-emerald-400">
                {SECTION_TITLES[key]}
              </h3>
              {body}
            </div>
          );
        })}
      </aside>

      {/* Right Main Column */}
      <div className="p-6">
        <header className="mb-4 border-b-2 border-emerald-500 pb-3">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {personalInfo.fullName || "Your Name"}
          </h1>
          <p className="mt-0.5 font-mono text-[10px] font-semibold text-emerald-600">
            {personalInfo.title || "Your Professional Title"}
          </p>
        </header>

        <div className="space-y-3.5">
          {settings.order.map((key) => {
            if (key === "personalInfo" || sidebarKeys.includes(key)) return null;
            const body = renderSectionBody(key, resume, {});
            if (!body) return null;
            return (
              <section key={key}>
                <h2 className="mb-1.5 flex items-center gap-2 font-mono text-[9px] font-bold uppercase tracking-wider text-slate-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {SECTION_TITLES[key]}
                </h2>
                {body}
              </section>
            );
          })}
        </div>
      </div>
    </article>
  );
}

// ──────────────────────────────────────────────────────────────
// 3. CREATIVE (Word Bold Terracotta Top Banner + Asymmetric Right Rail)
// ──────────────────────────────────────────────────────────────
function CreativeTemplate({ resume, className }: { resume: ResumeDocument; className?: string }) {
  const { personalInfo, settings } = resume;
  const contacts = getContactEntries(resume);
  const railKeys: SectionKey[] = ["skills", "education", "certifications", "languages"];

  return (
    <article
      data-fullbleed="true"
      className={cn(
        "mx-auto flex min-h-[570px] w-full flex-col overflow-hidden bg-white font-sans text-zinc-800 shadow-lg",
        className
      )}
      aria-label="Live resume preview — Creative"
    >
      {/* Top Color Hero Banner */}
      <header className="flex items-center justify-between gap-4 bg-[#c96e45] px-7 py-5 text-white">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {personalInfo.fullName || "Your Name"}
          </h1>
          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-widest text-orange-100">
            {personalInfo.title || "Your Professional Title"}
          </p>
          {contacts.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[8px] text-orange-50">
              {contacts.map((c) => (
                <ContactLink key={c.value} value={c.value} />
              ))}
            </div>
          )}
        </div>
        {personalInfo.photo && (
          <Image
            src={personalInfo.photo}
            alt=""
            width={68}
            height={68}
            unoptimized
            className="h-[68px] w-[68px] shrink-0 rounded-2xl border-2 border-white/80 object-cover shadow"
          />
        )}
      </header>

      {/* Asymmetric 2-Column Body */}
      <div className="grid flex-1 grid-cols-[1fr_34%]">
        <div className="space-y-3.5 p-6">
          {settings.order.map((key) => {
            if (key === "personalInfo" || railKeys.includes(key)) return null;
            const body = renderSectionBody(key, resume, {});
            if (!body) return null;
            return (
              <section key={key}>
                <h2 className="mb-1.5 border-l-4 border-[#c96e45] pl-2 text-[9.5px] font-bold uppercase tracking-wider text-[#9e4f2d]">
                  {SECTION_TITLES[key]}
                </h2>
                {body}
              </section>
            );
          })}
        </div>

        <aside className="space-y-3.5 border-l border-orange-100 bg-orange-50/60 p-5">
          {railKeys.map((key) => {
            const body = renderSectionBody(key, resume, {
              skillsAsChips: true,
              chipClass: "border border-orange-200 bg-white text-[#9e4f2d]",
            });
            if (!body) return null;
            return (
              <section key={key}>
                <h2 className="mb-1.5 text-[9px] font-bold uppercase tracking-wider text-[#9e4f2d]">
                  {SECTION_TITLES[key]}
                </h2>
                {body}
              </section>
            );
          })}
        </aside>
      </div>
    </article>
  );
}

// ──────────────────────────────────────────────────────────────
// 4. MINIMAL (Word Swiss Grid — Left Label Column + Airy Typography)
// ──────────────────────────────────────────────────────────────
function MinimalTemplate({ resume, className }: { resume: ResumeDocument; className?: string }) {
  const { personalInfo, settings } = resume;
  const contacts = getContactEntries(resume);

  return (
    <article
      className={cn(
        "mx-auto min-h-[570px] w-full bg-white p-8 font-sans text-zinc-800 shadow-lg",
        className
      )}
      aria-label="Live resume preview — Minimal"
    >
      <header className="mb-5 border-b border-zinc-200 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-light tracking-tight text-zinc-900">
              {personalInfo.fullName || "Your Name"}
            </h1>
            <p className="mt-0.5 text-[10px] font-medium text-zinc-500">
              {personalInfo.title || "Your Professional Title"}
            </p>
          </div>
          {contacts.length > 0 && (
            <div className="flex flex-col items-end gap-0.5 text-[7.5px] text-zinc-400">
              {contacts.map((c) => (
                <ContactLink key={c.value} value={c.value} />
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="divide-y divide-zinc-100">
        {settings.order.map((key) => {
          if (key === "personalInfo") return null;
          const body = renderSectionBody(key, resume, {});
          if (!body) return null;
          return (
            <section key={key} className="grid grid-cols-[95px_1fr] gap-4 py-2.5">
              <h2 className="pt-0.5 text-[8px] font-semibold uppercase tracking-widest text-zinc-400">
                {SECTION_TITLES[key]}
              </h2>
              <div>{body}</div>
            </section>
          );
        })}
      </div>
    </article>
  );
}

// ──────────────────────────────────────────────────────────────
// 5. EXECUTIVE (Word Navy Header Block + Gold Accent + Callout Box)
// ──────────────────────────────────────────────────────────────
function ExecutiveTemplate({ resume, className }: { resume: ResumeDocument; className?: string }) {
  const { personalInfo, summary, settings } = resume;
  const contacts = getContactEntries(resume);

  return (
    <article
      data-fullbleed="true"
      className={cn(
        "mx-auto min-h-[570px] w-full overflow-hidden bg-white font-sans text-zinc-800 shadow-lg",
        className
      )}
      aria-label="Live resume preview — Executive"
    >
      {/* Navy Executive Header */}
      <header className="border-b-4 border-amber-500 bg-[#16253b] px-8 py-5 text-white">
        <h1 className="font-serif text-[25px] font-bold tracking-wide">
          {personalInfo.fullName || "Your Name"}
        </h1>
        <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[.2em] text-amber-300">
          {personalInfo.title || "Executive Leadership"}
        </p>
        {contacts.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[8px] text-slate-300">
            {contacts.map((c) => (
              <ContactLink key={c.value} value={c.value} />
            ))}
          </div>
        )}
      </header>

      <div className="space-y-3.5 p-7">
        {summary && (
          <section className="rounded-r-md border-l-4 border-[#16253b] bg-slate-50 p-3">
            <h2 className="mb-1 font-serif text-[9px] font-bold uppercase tracking-wider text-[#16253b]">
              Executive Profile
            </h2>
            <HtmlContent html={summary} className="text-[9px] leading-relaxed text-slate-700" />
          </section>
        )}

        {settings.order.map((key) => {
          if (key === "personalInfo" || key === "summary") return null;
          const body = renderSectionBody(key, resume, {
            skillsAsChips: true,
            chipClass: "border border-slate-200 bg-slate-50 text-slate-800",
          });
          if (!body) return null;
          return (
            <section key={key}>
              <h2 className="mb-1.5 border-b-2 border-slate-200 pb-0.5 font-serif text-[9.5px] font-bold uppercase tracking-wider text-[#16253b]">
                {SECTION_TITLES[key]}
              </h2>
              {body}
            </section>
          );
        })}
      </div>
    </article>
  );
}

// ──────────────────────────────────────────────────────────────
// 6. PHOTO-FORWARD (Word Contemporary Teal Split-Card + Left Accent Sections)
// ──────────────────────────────────────────────────────────────
function PhotoForwardTemplate({ resume, className }: { resume: ResumeDocument; className?: string }) {
  const { personalInfo, settings } = resume;
  const contacts = getContactEntries(resume);
  const initials =
    personalInfo.fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "RF";

  return (
    <article
      className={cn(
        "mx-auto min-h-[570px] w-full bg-white p-7 font-sans text-zinc-800 shadow-lg",
        className
      )}
      aria-label="Live resume preview — Photo Forward"
    >
      {/* Contemporary Teal Split Header */}
      <header className="mb-5 flex items-center gap-5 rounded-xl bg-teal-50 p-4 ring-1 ring-teal-200/70">
        {personalInfo.photo ? (
          <Image
            src={personalInfo.photo}
            alt=""
            width={76}
            height={76}
            unoptimized
            className="h-[76px] w-[76px] shrink-0 rounded-2xl border-2 border-white object-cover shadow-md"
          />
        ) : (
          <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-lg font-bold text-white shadow-md">
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-teal-950">
            {personalInfo.fullName || "Your Name"}
          </h1>
          <p className="mt-0.5 text-[10px] font-semibold text-teal-700">
            {personalInfo.title || "Your Professional Title"}
          </p>
          {contacts.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[8px] text-teal-800/80">
              {contacts.map((c) => (
                <ContactLink key={c.value} value={c.value} />
              ))}
            </div>
          )}
        </div>
      </header>

      <div className="space-y-3">
        {settings.order.map((key) => {
          if (key === "personalInfo") return null;
          const body = renderSectionBody(key, resume, {
            skillsAsChips: true,
            chipClass: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
          });
          if (!body) return null;
          return (
            <section key={key} className="border-l-2 border-teal-600 pl-3">
              <h2 className="mb-1 text-[9px] font-bold uppercase tracking-wider text-teal-800">
                {SECTION_TITLES[key]}
              </h2>
              {body}
            </section>
          );
        })}
      </div>
    </article>
  );
}
