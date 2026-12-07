"use client";

import React from "react";
import Image from "next/image";
import { useResumeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { TemplateId } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getSafeHttpUrl } from "@/lib/utils";

function HtmlContent({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function LivePreview() {
  const resume = useResumeStore((s) => s.resume);
  const templateId = resume.metadata.templateId;

  return (
    <motion.aside
      className="min-w-0"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.16 }}
    >
      {/* Template picker header */}
      <div className="mb-3 flex items-center justify-between rounded-t-2xl border border-b-0 border-[#e2e9df] bg-white/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <span className="text-[9px] font-bold uppercase tracking-[.15em] text-[#849184]">
            Live Preview
          </span>
          <h2 className="text-base font-semibold text-[#294b3a] dark:text-white">
            Your resume
          </h2>
        </div>
      </div>

      {/* Template selector */}
      <TemplateSelector />

      {/* Paper stage */}
      <div className="rounded-2xl border border-[#dfe7dc] bg-[#e9eee7] p-3 shadow-inner sm:p-5 dark:border-zinc-800 dark:bg-zinc-900" id="paper-stage">
        <AnimatePresence mode="wait">
          <motion.div
            key={templateId}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.2 }}
          >
            <ResumePreviewPaper />
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.aside>
  );
}

function TemplateSelector() {
  const templateId = useResumeStore((s) => s.resume.metadata.templateId);
  const setTemplateId = useResumeStore((s) => s.setTemplateId);
  const persist = useResumeStore((s) => s.persist);

  const templates: { id: TemplateId; label: string; accent: string }[] = [
    { id: "standard-pro", label: "Professional", accent: "bg-[#70946d]" },
    { id: "tech-modern", label: "Modern", accent: "bg-emerald-600" },
    { id: "creative", label: "Creative", accent: "bg-[#c96e45]" },
    { id: "minimal", label: "Minimal", accent: "bg-zinc-500" },
    { id: "executive", label: "Executive", accent: "bg-[#315b43]" },
    { id: "photo-forward", label: "Photo", accent: "bg-teal-600" },
  ];

  return (
    <div id="templates" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border border-[#e2e9df] bg-white/90 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <span className="text-[10px] font-semibold text-[#718074]">Choose a style</span>
      <div className="flex flex-wrap justify-end gap-1.5">
        {templates.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTemplateId(t.id);
              void persist().catch(() => {
                toast.error("Could not save your selected style");
              });
            }}
            aria-pressed={templateId === t.id}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[10px] transition",
              templateId === t.id
                ? "bg-[#edf3e6] font-semibold text-[#315b43] shadow-sm dark:bg-zinc-700 dark:text-white"
                : "text-[#7e8d7f] hover:bg-[#f6f8f3] hover:text-[#315b43]"
            )}
          >
            <span className={cn("h-2 w-2 rounded-full", t.accent)} />
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResumePreviewPaper() {
  const resume = useResumeStore((s) => s.resume);
  const {
    personalInfo,
    summary,
    experience,
    education,
    skills,
    projects,
    achievements,
    certifications,
    languages,
    volunteering,
    metadata,
    settings,
  } = resume;
  const templateId = metadata.templateId;

  const templateStyles = {
    "standard-pro": {
      headerBorder: "border-[#70946d]",
      headingColor: "text-[#52794e]",
      h1Size: "text-2xl",
      paperClass: "",
      headerClass: "",
      photoClass: "rounded-full",
      photoSize: 64,
    },
    "tech-modern": {
      headerBorder: "border-emerald-500",
      headingColor: "text-emerald-600",
      h1Size: "text-xl",
      paperClass: "",
      headerClass: "",
      photoClass: "rounded-lg",
      photoSize: 64,
    },
    creative: {
      headerBorder: "border-orange-500",
      headingColor: "text-orange-500",
      h1Size: "text-2xl",
      paperClass: "",
      headerClass: "",
      photoClass: "rounded-2xl",
      photoSize: 64,
    },
    minimal: {
      headerBorder: "border-zinc-300",
      headingColor: "text-zinc-700",
      h1Size: "text-2xl",
      paperClass: "font-light",
      headerClass: "",
      photoClass: "rounded-full grayscale",
      photoSize: 64,
    },
    executive: {
      headerBorder: "border-indigo-900",
      headingColor: "text-indigo-900",
      h1Size: "text-3xl",
      paperClass: "",
      headerClass: "",
      photoClass: "rounded-md",
      photoSize: 64,
    },
    "photo-forward": {
      headerBorder: "border-teal-600",
      headingColor: "text-teal-700",
      h1Size: "text-2xl",
      paperClass: "",
      headerClass: "rounded-lg bg-teal-50 px-4 py-3",
      photoClass: "h-20 w-20 rounded-xl",
      photoSize: 80,
    },
  };

  const style = templateStyles[templateId];
  const contactItems = [
    personalInfo.email,
    personalInfo.phone,
    personalInfo.location,
    personalInfo.linkedin,
    personalInfo.github,
    personalInfo.website,
  ].filter(Boolean);

  // Render sections in configured order
  const sectionContent: Record<string, React.ReactNode> = {
    personalInfo: null, // Handled in header
    summary: summary ? (
      <section className="mb-3" key="summary">
        <h2 className={cn("mb-1.5 border-b pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor, "border-zinc-200")}>
          Profile
        </h2>
        <HtmlContent html={summary} className="text-[9px] leading-relaxed text-zinc-600" />
      </section>
    ) : null,
    experience: experience.length > 0 ? (
      <section className="mb-3" key="experience">
        <h2 className={cn("mb-1.5 border-b pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Experience
        </h2>
        {experience.map((exp) => (
          <div key={exp.id} className="mb-2">
            <div className="flex items-baseline justify-between">
              <strong className="text-[9px] text-zinc-800">{exp.title || "Role"}</strong>
              <span className="text-[8px] text-zinc-400">
                {exp.startDate} — {exp.endDate || "Present"}
              </span>
            </div>
            <div className="text-[8px] text-zinc-500">{exp.company}</div>
            {exp.description && (
              <HtmlContent
                html={exp.description}
                className="mt-1 text-[9px] leading-relaxed text-zinc-600 [&_li]:ml-3 [&_li]:list-disc [&_ul]:mt-0.5"
              />
            )}
          </div>
        ))}
      </section>
    ) : null,
    education: education.length > 0 ? (
      <section className="mb-3" key="education">
        <h2 className={cn("mb-1.5 border-b pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Education
        </h2>
        {education.map((edu) => (
          <div key={edu.id} className="mb-1">
            <div className="flex items-baseline justify-between">
              <strong className="text-[9px] text-zinc-800">{edu.degree || "Degree"}</strong>
              <span className="text-[8px] text-zinc-400">{edu.graduationDate}</span>
            </div>
            <div className="text-[8px] text-zinc-500">{edu.institution}</div>
          </div>
        ))}
      </section>
    ) : null,
    skills: skills.length > 0 ? (
      <section className="mb-3" key="skills">
        <h2 className={cn("mb-1.5 border-b pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Core Skills
        </h2>
        <p className="text-[9px] text-zinc-600">{skills.join("  ·  ")}</p>
      </section>
    ) : null,
    projects: projects.length > 0 ? (
      <section className="mb-3" key="projects">
        <h2 className={cn("mb-1.5 border-b pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Projects
        </h2>
        {projects.map((proj) => (
          <div key={proj.id} className="mb-2">
            <strong className="text-[9px] text-zinc-800">{proj.name || "Project"}</strong>
            {proj.link && (
              <span className="ml-2 text-[8px] text-blue-500">{proj.link}</span>
            )}
            {proj.description && (
              <HtmlContent
                html={proj.description}
                className="mt-0.5 text-[9px] leading-relaxed text-zinc-600"
              />
            )}
          </div>
        ))}
      </section>
    ) : null,
    achievements: achievements.length > 0 ? (
      <section className="mb-3" key="achievements">
        <h2 className={cn("mb-1.5 border-b border-zinc-200 pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Achievements
        </h2>
        {achievements.map((entry) => (
          <div key={entry.id} className="mb-2">
            <div className="flex items-baseline justify-between">
              <strong className="text-[9px] text-zinc-800">{entry.title || "Achievement"}</strong>
              <span className="text-[8px] text-zinc-400">{entry.date}</span>
            </div>
            {entry.organization && <div className="text-[8px] text-zinc-500">{entry.organization}</div>}
            {entry.description && (
              <HtmlContent html={entry.description} className="mt-1 text-[9px] leading-relaxed text-zinc-600" />
            )}
          </div>
        ))}
      </section>
    ) : null,
    certifications: certifications.length > 0 ? (
      <section className="mb-3" key="certifications">
        <h2 className={cn("mb-1.5 border-b border-zinc-200 pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Certifications
        </h2>
        {certifications.map((entry) => {
          const credentialUrl = getSafeHttpUrl(entry.credentialUrl);
          return (
            <div key={entry.id} className="mb-2">
              <div className="flex items-baseline justify-between">
                <strong className="text-[9px] text-zinc-800">{entry.name || "Certification"}</strong>
                <span className="text-[8px] text-zinc-400">
                  {entry.issueDate}{entry.expiryDate ? ` – ${entry.expiryDate}` : ""}
                </span>
              </div>
              <div className="text-[8px] text-zinc-500">{entry.issuer}</div>
              {entry.credentialId && (
                <div className="text-[8px] text-zinc-500">Credential ID: {entry.credentialId}</div>
              )}
              {credentialUrl && (
                <a
                  href={credentialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[8px] text-blue-600 underline"
                >
                  Issuer proof link
                </a>
              )}
            </div>
          );
        })}
      </section>
    ) : null,
    languages: languages.length > 0 ? (
      <section className="mb-3" key="languages">
        <h2 className={cn("mb-1.5 border-b border-zinc-200 pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Languages
        </h2>
        <p className="text-[9px] text-zinc-600">{languages.join(" · ")}</p>
      </section>
    ) : null,
    volunteering: volunteering.length > 0 ? (
      <section className="mb-3" key="volunteering">
        <h2 className={cn("mb-1.5 border-b border-zinc-200 pb-1 text-[9px] font-bold uppercase tracking-wider", style.headingColor)}>
          Volunteering
        </h2>
        {volunteering.map((entry) => (
          <div key={entry.id} className="mb-2">
            <div className="flex items-baseline justify-between">
              <strong className="text-[9px] text-zinc-800">{entry.role || "Volunteer role"}</strong>
              <span className="text-[8px] text-zinc-400">
                {entry.startDate}{entry.endDate ? ` – ${entry.endDate}` : ""}
              </span>
            </div>
            <div className="text-[8px] text-zinc-500">{entry.organization}</div>
            {entry.description && (
              <HtmlContent html={entry.description} className="mt-1 text-[9px] leading-relaxed text-zinc-600" />
            )}
          </div>
        ))}
      </section>
    ) : null,
  };

  return (
    <article
      className={cn(
        "mx-auto w-full bg-white font-[Arial,Helvetica,sans-serif] text-zinc-800 shadow-lg",
        "min-h-[570px] p-8",
        style.paperClass
      )}
      aria-label="Live resume preview"
    >
      {/* Header */}
      <header className={cn("mb-4 flex items-center justify-between gap-4 border-b-2 pb-3", style.headerBorder, style.headerClass)}>
        <div className="min-w-0 flex-1">
          <h1 className={cn(style.h1Size, "font-bold leading-tight text-zinc-900")}>
            {personalInfo.fullName || "Your Name"}
          </h1>
          <p className={cn("mt-1 text-[10px] font-bold", style.headingColor)}>
            {personalInfo.title || "Your Professional Title"}
          </p>
          {contactItems.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[8px] text-zinc-500">
              {contactItems.map((item) => (
                <ContactItem key={item} value={item} />
              ))}
            </div>
          )}
        </div>
        {personalInfo.photo && (
          <Image
            src={personalInfo.photo}
            alt=""
            width={style.photoSize}
            height={style.photoSize}
            unoptimized
            className={cn(
              "shrink-0 object-cover",
              style.photoClass,
              templateId !== "photo-forward" && "h-16 w-16"
            )}
          />
        )}
      </header>

      {/* Render sections in order */}
      {settings.order.map((key) => sectionContent[key])}
    </article>
  );
}

function ContactItem({ value }: { value: string }) {
  const url = getSafeHttpUrl(value);
  return (
    <span>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="underline decoration-zinc-300 underline-offset-2"
        >
          {value}
        </a>
      ) : value}
    </span>
  );
}
