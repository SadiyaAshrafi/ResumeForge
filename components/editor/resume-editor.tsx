"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import Image from "next/image";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import Typography from "@tiptap/extension-typography";
import { useResumeStore } from "@/lib/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  ImagePlus,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SectionKey } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getResumeProgress } from "@/lib/progress";

async function prepareProfilePhoto(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 5 MB.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width > 10_000 || bitmap.height > 10_000) {
      throw new Error("This image is too large to use.");
    }

    const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The image could not be processed.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const photo = canvas.toDataURL("image/jpeg", 0.82);
    if (photo.length > 800_000) {
      throw new Error("This image could not be compressed enough. Choose another.");
    }
    return photo;
  } finally {
    bitmap.close();
  }
}

// ─── TipTap Rich Text Field ───
function RichTextField({
  content,
  onUpdate,
  placeholder,
}: {
  content: string;
  onUpdate: (html: string) => void;
  placeholder?: string;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
      }),
      Placeholder.configure({
        placeholder: placeholder ?? "Start typing…",
      }),
      Highlight,
      Typography,
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onUpdate(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class:
          "prose prose-sm max-w-none focus:outline-none min-h-[80px] p-3 text-sm text-zinc-700 dark:text-zinc-200",
      },
    },
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== content) {
      editor.commands.setContent(content, { emitUpdate: false });
    }
  }, [content, editor]);

  return (
    <div className="rounded-xl border border-[#dfe7dc] bg-[#fbfcf9] transition focus-within:border-[#94af8e] focus-within:ring-2 focus-within:ring-[#94af8e]/25 dark:border-zinc-700 dark:bg-zinc-900">
      {editor && (
        <BubbleMenu editor={editor} className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={cn(
              "rounded p-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800",
              editor.isActive("bold") && "bg-zinc-100 dark:bg-zinc-800"
            )}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={cn(
              "rounded p-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800",
              editor.isActive("italic") && "bg-zinc-100 dark:bg-zinc-800"
            )}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={cn(
              "rounded p-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800",
              editor.isActive("underline") && "bg-zinc-100 dark:bg-zinc-800"
            )}
          >
            <UnderlineIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={cn(
              "rounded p-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800",
              editor.isActive("bulletList") && "bg-zinc-100 dark:bg-zinc-800"
            )}
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={cn(
              "rounded p-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800",
              editor.isActive("orderedList") && "bg-zinc-100 dark:bg-zinc-800"
            )}
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
        </BubbleMenu>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

// ─── Collapsible Section Wrapper ───
function EditorSection({
  id,
  step,
  title,
  subtitle,
  defaultOpen = true,
  children,
}: {
  id: SectionKey;
  step: string;
  title: string;
  subtitle: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div id={id} className="border-b border-[#edf0e9] dark:border-zinc-800">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="group flex w-full items-center gap-3 py-4 text-left"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#edf3e6] text-[10px] font-bold text-[#557a53] transition group-hover:bg-[#dfead5] dark:bg-zinc-800">
          {step}
        </span>
        <span className="flex-1">
          <strong className="block text-[13px] font-semibold text-[#294b3a] dark:text-zinc-100">
            {title}
          </strong>
          <small className="text-[10px] text-zinc-400">{subtitle}</small>
        </span>
        <span className="text-zinc-400">
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pb-5 pl-10">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main Editor Component ───
export function ResumeEditor() {
  const resume = useResumeStore((s) => s.resume);
  const setPersonalInfo = useResumeStore((s) => s.setPersonalInfo);
  const markDirty = useResumeStore((s) => s.markDirty);
  const createResume = useResumeStore((s) => s.createResume);
  const setSummary = useResumeStore((s) => s.setSummary);
  const setSkills = useResumeStore((s) => s.setSkills);
  const setLanguages = useResumeStore((s) => s.setLanguages);
  const addExperience = useResumeStore((s) => s.addExperience);
  const updateExperience = useResumeStore((s) => s.updateExperience);
  const removeExperience = useResumeStore((s) => s.removeExperience);
  const addEducation = useResumeStore((s) => s.addEducation);
  const updateEducation = useResumeStore((s) => s.updateEducation);
  const removeEducation = useResumeStore((s) => s.removeEducation);
  const addProject = useResumeStore((s) => s.addProject);
  const updateProject = useResumeStore((s) => s.updateProject);
  const removeProject = useResumeStore((s) => s.removeProject);
  const addAchievement = useResumeStore((s) => s.addAchievement);
  const updateAchievement = useResumeStore((s) => s.updateAchievement);
  const removeAchievement = useResumeStore((s) => s.removeAchievement);
  const addCertification = useResumeStore((s) => s.addCertification);
  const updateCertification = useResumeStore((s) => s.updateCertification);
  const removeCertification = useResumeStore((s) => s.removeCertification);
  const addVolunteerEntry = useResumeStore((s) => s.addVolunteerEntry);
  const updateVolunteerEntry = useResumeStore((s) => s.updateVolunteerEntry);
  const removeVolunteerEntry = useResumeStore((s) => s.removeVolunteerEntry);
  const persist = useResumeStore((s) => s.persist);
  const photoInput = useRef<HTMLInputElement>(null);

  const sectionOrder = resume.settings.order;
  const [skillInput, setSkillInput] = useState(resume.skills.join(", "));
  const [languageInput, setLanguageInput] = useState(resume.languages.join(", "));
  const progressSteps = getResumeProgress(resume);
  const completedSteps = progressSteps.filter((step) => step.complete).length;
  const nextStep = progressSteps.find((step) => !step.complete);

  // Autosave debounce
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const triggerSave = useCallback(() => {
    markDirty();
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void persist().catch(() => {
        toast.error("Could not save your resume", {
          description: "Your changes are still open. Please check your browser storage.",
        });
      });
    }, 800);
  }, [markDirty, persist]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  // Render sections in draggable order
  const sectionRenderers: Record<SectionKey, () => React.ReactNode> = {
    personalInfo: () => (
      <EditorSection
        id="personalInfo"
        step="01"
        title="Personal Information"
        subtitle="How employers can reach you"
      >
        <div className="grid gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-[10px] font-semibold text-zinc-500">Full name</span>
              <Input
                value={resume.personalInfo.fullName}
                onChange={(e) => { setPersonalInfo("fullName", e.target.value); triggerSave(); }}
                placeholder="e.g. Alex Developer"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[10px] font-semibold text-zinc-500">Professional title</span>
              <Input
                value={resume.personalInfo.title}
                onChange={(e) => { setPersonalInfo("title", e.target.value); triggerSave(); }}
                placeholder="e.g. Senior Frontend Engineer"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-[10px] font-semibold text-zinc-500">Email</span>
              <Input
                type="email"
                value={resume.personalInfo.email}
                onChange={(e) => { setPersonalInfo("email", e.target.value); triggerSave(); }}
                placeholder="alex@example.com"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[10px] font-semibold text-zinc-500">Phone</span>
              <Input
                type="tel"
                value={resume.personalInfo.phone}
                onChange={(e) => { setPersonalInfo("phone", e.target.value); triggerSave(); }}
                placeholder="+1-555-0199"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-[10px] font-semibold text-zinc-500">Location</span>
              <Input
                value={resume.personalInfo.location}
                onChange={(e) => { setPersonalInfo("location", e.target.value); triggerSave(); }}
                placeholder="San Francisco, CA"
              />
            </label>
            <label className="grid gap-1.5">
              <span className="text-[10px] font-semibold text-zinc-500">LinkedIn</span>
              <Input
                value={resume.personalInfo.linkedin}
                onChange={(e) => { setPersonalInfo("linkedin", e.target.value); triggerSave(); }}
                placeholder="linkedin.com/in/alexdev"
              />
            </label>
          </div>
          <label className="grid gap-1.5">
            <span className="text-[10px] font-semibold text-zinc-500">Website</span>
            <Input
              value={resume.personalInfo.website}
              onChange={(e) => { setPersonalInfo("website", e.target.value); triggerSave(); }}
              placeholder="alexdev.com"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[10px] font-semibold text-zinc-500">GitHub</span>
            <Input
              value={resume.personalInfo.github}
              onChange={(e) => { setPersonalInfo("github", e.target.value); triggerSave(); }}
              placeholder="github.com/alexdev"
            />
          </label>
          <div className="grid gap-1.5">
            <span className="text-[10px] font-semibold text-zinc-500">Resume photo</span>
            <input
              ref={photoInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              aria-label="Choose a profile photo"
              onChange={async (event) => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                try {
                  const photo = await prepareProfilePhoto(file);
                  setPersonalInfo("photo", photo);
                  triggerSave();
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Could not process this photo."
                  );
                } finally {
                  input.value = "";
                }
              }}
            />
            <div className="flex items-center gap-3">
              {resume.personalInfo.photo ? (
                <Image
                  src={resume.personalInfo.photo}
                  alt="Resume profile"
                  width={56}
                  height={56}
                  unoptimized
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
                  <ImagePlus className="h-5 w-5" />
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 text-xs"
                onClick={() => photoInput.current?.click()}
              >
                <ImagePlus className="h-3.5 w-3.5" />
                {resume.personalInfo.photo ? "Change photo" : "Upload photo"}
              </Button>
              {resume.personalInfo.photo && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-xs text-zinc-500"
                  onClick={() => {
                    setPersonalInfo("photo", "");
                    triggerSave();
                  }}
                >
                  <X className="h-3.5 w-3.5" /> Remove
                </Button>
              )}
            </div>
            <p className="text-[10px] text-zinc-400">
              Optional. Resized before saving; some employers prefer photo-free resumes.
            </p>
          </div>
        </div>
      </EditorSection>
    ),

    summary: () => (
      <EditorSection
        id="summary"
        step="02"
        title="Professional Summary"
        subtitle="A focused intro to your work"
      >
        <RichTextField
          content={resume.summary}
          onUpdate={(html) => { setSummary(html); triggerSave(); }}
          placeholder="Share your experience, strengths, and the impact you bring…"
        />
        <p className="mt-2 text-[10px] text-zinc-400">
          Aim for 2–4 sentences. Use specific, measurable outcomes.
        </p>
      </EditorSection>
    ),

    experience: () => (
      <EditorSection
        id="experience"
        step="03"
        title="Experience"
        subtitle="Show the impact behind your work"
      >
        <div className="grid gap-4">
          {resume.experience.map((exp, i) => (
            <Card key={exp.id} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Role {i + 1}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500"
                    onClick={() => { removeExperience(exp.id); triggerSave(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Job title</span>
                    <Input
                      value={exp.title}
                      onChange={(e) => { updateExperience(exp.id, { title: e.target.value }); triggerSave(); }}
                      placeholder="e.g. Senior Frontend Engineer"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Company</span>
                    <Input
                      value={exp.company}
                      onChange={(e) => { updateExperience(exp.id, { company: e.target.value }); triggerSave(); }}
                      placeholder="TechCorp Inc."
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Start date</span>
                    <Input
                      value={exp.startDate}
                      onChange={(e) => { updateExperience(exp.id, { startDate: e.target.value }); triggerSave(); }}
                      placeholder="2023-01"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">End date</span>
                    <Input
                      value={exp.endDate}
                      onChange={(e) => { updateExperience(exp.id, { endDate: e.target.value }); triggerSave(); }}
                      placeholder="present"
                    />
                  </label>
                </div>
                <div>
                  <span className="mb-1.5 block text-[10px] font-semibold text-zinc-500">
                    Achievements & responsibilities
                  </span>
                  <RichTextField
                    content={exp.description}
                    onUpdate={(html) => { updateExperience(exp.id, { description: html }); triggerSave(); }}
                    placeholder="• Led migration to Next.js, improving LCP by 40%."
                  />
                </div>
              </CardContent>
            </Card>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { addExperience(); triggerSave(); }}
            className="justify-start gap-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add experience
          </Button>
        </div>
      </EditorSection>
    ),

    education: () => (
      <EditorSection
        id="education"
        step="04"
        title="Education"
        subtitle="Degrees, training, and coursework"
        defaultOpen={false}
      >
        <div className="grid gap-4">
          {resume.education.map((edu, i) => (
            <Card key={edu.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Education {i + 1}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500"
                    onClick={() => { removeEducation(edu.id); triggerSave(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Degree</span>
                  <Input
                    value={edu.degree}
                    onChange={(e) => { updateEducation(edu.id, { degree: e.target.value }); triggerSave(); }}
                    placeholder="B.S. Computer Science"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Institution</span>
                  <Input
                    value={edu.institution}
                    onChange={(e) => { updateEducation(edu.id, { institution: e.target.value }); triggerSave(); }}
                    placeholder="University of Technology"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Graduation date</span>
                  <Input
                    value={edu.graduationDate}
                    onChange={(e) => { updateEducation(edu.id, { graduationDate: e.target.value }); triggerSave(); }}
                    placeholder="2022-05"
                  />
                </label>
              </CardContent>
            </Card>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { addEducation(); triggerSave(); }}
            className="justify-start gap-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add education
          </Button>
        </div>
      </EditorSection>
    ),

    skills: () => (
      <EditorSection
        id="skills"
        step="05"
        title="Skills"
        subtitle="Relevant tools and technologies"
        defaultOpen={false}
      >
        <label className="grid gap-1.5">
          <span className="text-[10px] font-semibold text-zinc-500">
            Skills (comma-separated)
          </span>
          <Input
            value={skillInput}
            onChange={(e) => {
              setSkillInput(e.target.value);
              const skills = e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              setSkills(skills);
              triggerSave();
            }}
            placeholder="React, TypeScript, Next.js, Tailwind CSS…"
          />
        </label>
        {resume.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {resume.skills.map((skill) => (
              <Badge key={skill} variant="secondary" className="text-[10px]">
                {skill}
              </Badge>
            ))}
          </div>
        )}
      </EditorSection>
    ),

    achievements: () => (
      <EditorSection
        id="achievements"
        step="07"
        title="Achievements"
        subtitle="Awards, recognition, and measurable wins"
        defaultOpen={false}
      >
        <div className="grid gap-4">
          {resume.achievements.map((entry, index) => (
            <Card key={entry.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Achievement {index + 1}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500"
                    aria-label={`Remove achievement ${index + 1}`}
                    onClick={() => { removeAchievement(entry.id); triggerSave(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Achievement</span>
                  <Input
                    value={entry.title}
                    onChange={(event) => { updateAchievement(entry.id, { title: event.target.value }); triggerSave(); }}
                    placeholder="Award or measurable accomplishment"
                  />
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Organization</span>
                    <Input
                      value={entry.organization}
                      onChange={(event) => { updateAchievement(entry.id, { organization: event.target.value }); triggerSave(); }}
                      placeholder="Organization"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Date</span>
                    <Input
                      value={entry.date}
                      onChange={(event) => { updateAchievement(entry.id, { date: event.target.value }); triggerSave(); }}
                      placeholder="2025"
                    />
                  </label>
                </div>
                <div>
                  <span className="mb-1.5 block text-[10px] font-semibold text-zinc-500">Details</span>
                  <RichTextField
                    content={entry.description}
                    onUpdate={(html) => { updateAchievement(entry.id, { description: html }); triggerSave(); }}
                    placeholder="Describe the result and your contribution."
                  />
                </div>
              </CardContent>
            </Card>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { addAchievement(); triggerSave(); }}
            className="justify-start gap-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add achievement
          </Button>
        </div>
      </EditorSection>
    ),

    certifications: () => (
      <EditorSection
        id="certifications"
        step="08"
        title="Certifications"
        subtitle="Credentials and optional issuer proof links"
        defaultOpen={false}
      >
        <div className="grid gap-4">
          {resume.certifications.map((entry, index) => (
            <Card key={entry.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Certification {index + 1}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500"
                    aria-label={`Remove certification ${index + 1}`}
                    onClick={() => { removeCertification(entry.id); triggerSave(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Credential</span>
                    <Input
                      value={entry.name}
                      onChange={(event) => { updateCertification(entry.id, { name: event.target.value }); triggerSave(); }}
                      placeholder="Certification name"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Issuer</span>
                    <Input
                      value={entry.issuer}
                      onChange={(event) => { updateCertification(entry.id, { issuer: event.target.value }); triggerSave(); }}
                      placeholder="Issuing organization"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Issued</span>
                    <Input
                      value={entry.issueDate}
                      onChange={(event) => { updateCertification(entry.id, { issueDate: event.target.value }); triggerSave(); }}
                      placeholder="2024"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Expires (optional)</span>
                    <Input
                      value={entry.expiryDate}
                      onChange={(event) => { updateCertification(entry.id, { expiryDate: event.target.value }); triggerSave(); }}
                      placeholder="2027"
                    />
                  </label>
                </div>
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Credential ID (optional)</span>
                  <Input
                    value={entry.credentialId}
                    onChange={(event) => { updateCertification(entry.id, { credentialId: event.target.value }); triggerSave(); }}
                    placeholder="ID provided by the issuer"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Issuer proof link (optional)</span>
                  <Input
                    type="url"
                    value={entry.credentialUrl}
                    onChange={(event) => { updateCertification(entry.id, { credentialUrl: event.target.value }); triggerSave(); }}
                    placeholder="https://issuer.example/verify/..."
                  />
                </label>
                <label className="flex items-start gap-2 text-[10px] text-zinc-600 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={entry.proofCheckedByUser}
                    onChange={(event) => { updateCertification(entry.id, { proofCheckedByUser: event.target.checked }); triggerSave(); }}
                    className="mt-0.5 accent-blue-600"
                  />
                  I checked this link against the issuer’s source.
                </label>
                <p className="text-[10px] text-amber-700 dark:text-amber-300">
                  This records your review only. ResumeForge does not independently verify credentials.
                </p>
              </CardContent>
            </Card>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { addCertification(); triggerSave(); }}
            className="justify-start gap-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add certification
          </Button>
        </div>
      </EditorSection>
    ),

    languages: () => (
      <EditorSection
        id="languages"
        step="09"
        title="Languages"
        subtitle="Include proficiency when relevant"
        defaultOpen={false}
      >
        <label className="grid gap-1.5">
          <span className="text-[10px] font-semibold text-zinc-500">Languages (comma-separated)</span>
          <Input
            value={languageInput}
            onChange={(event) => {
              setLanguageInput(event.target.value);
              setLanguages(event.target.value.split(",").map((language) => language.trim()).filter(Boolean));
              triggerSave();
            }}
            placeholder="English — fluent, Hindi — native"
          />
        </label>
        {resume.languages.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {resume.languages.map((language) => (
              <Badge key={language} variant="secondary" className="text-[10px]">{language}</Badge>
            ))}
          </div>
        )}
      </EditorSection>
    ),

    volunteering: () => (
      <EditorSection
        id="volunteering"
        step="10"
        title="Volunteering"
        subtitle="Community and nonprofit contributions"
        defaultOpen={false}
      >
        <div className="grid gap-4">
          {resume.volunteering.map((entry, index) => (
            <Card key={entry.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Volunteer role {index + 1}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500"
                    aria-label={`Remove volunteer role ${index + 1}`}
                    onClick={() => { removeVolunteerEntry(entry.id); triggerSave(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Role</span>
                    <Input
                      value={entry.role}
                      onChange={(event) => { updateVolunteerEntry(entry.id, { role: event.target.value }); triggerSave(); }}
                      placeholder="Volunteer coordinator"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Organization</span>
                    <Input
                      value={entry.organization}
                      onChange={(event) => { updateVolunteerEntry(entry.id, { organization: event.target.value }); triggerSave(); }}
                      placeholder="Organization"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">Start date</span>
                    <Input
                      value={entry.startDate}
                      onChange={(event) => { updateVolunteerEntry(entry.id, { startDate: event.target.value }); triggerSave(); }}
                      placeholder="2023"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-[10px] font-semibold text-zinc-500">End date</span>
                    <Input
                      value={entry.endDate}
                      onChange={(event) => { updateVolunteerEntry(entry.id, { endDate: event.target.value }); triggerSave(); }}
                      placeholder="Present"
                    />
                  </label>
                </div>
                <div>
                  <span className="mb-1.5 block text-[10px] font-semibold text-zinc-500">Contribution</span>
                  <RichTextField
                    content={entry.description}
                    onUpdate={(html) => { updateVolunteerEntry(entry.id, { description: html }); triggerSave(); }}
                    placeholder="Describe your contribution and its impact."
                  />
                </div>
              </CardContent>
            </Card>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { addVolunteerEntry(); triggerSave(); }}
            className="justify-start gap-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add volunteer role
          </Button>
        </div>
      </EditorSection>
    ),

    projects: () => (
      <EditorSection
        id="projects"
        step="06"
        title="Projects"
        subtitle="Work that shows what you can do"
        defaultOpen={false}
      >
        <div className="grid gap-4">
          {resume.projects.map((proj, i) => (
            <Card key={proj.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Project {i + 1}</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-zinc-400 hover:text-red-500"
                    onClick={() => { removeProject(proj.id); triggerSave(); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-3">
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Project name</span>
                  <Input
                    value={proj.name}
                    onChange={(e) => { updateProject(proj.id, { name: e.target.value }); triggerSave(); }}
                    placeholder="ResumeForge"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Description</span>
                  <RichTextField
                    content={proj.description}
                    onUpdate={(html) => { updateProject(proj.id, { description: html }); triggerSave(); }}
                    placeholder="What did you build, and what changed because of it?"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-[10px] font-semibold text-zinc-500">Link</span>
                  <Input
                    value={proj.link}
                    onChange={(e) => { updateProject(proj.id, { link: e.target.value }); triggerSave(); }}
                    placeholder="github.com/alex/resumeforge"
                  />
                </label>
              </CardContent>
            </Card>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { addProject(); triggerSave(); }}
            className="justify-start gap-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add project
          </Button>
        </div>
      </EditorSection>
    ),
  };

  return (
    <motion.section
      className="rounded-[22px] border border-[#e1e8de] bg-white shadow-[0_14px_45px_-30px_rgba(27,65,48,.24)] dark:border-zinc-800 dark:bg-zinc-950"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.08 }}
    >
      {/* Panel heading */}
      <div className="flex items-center justify-between border-b border-[#eef1eb] px-5 py-5 dark:border-zinc-800">
        <div>
          <span className="text-[9px] font-bold uppercase tracking-[.15em] text-[#839383]">
            Your Details
          </span>
          <h2 className="mt-0.5 text-base font-semibold text-[#294b3a] dark:text-white">
            Resume content
          </h2>
        </div>
        <Button
          variant="link"
          size="sm"
          className="text-xs"
          onClick={async () => {
            try {
              await createResume();
            } catch {
              toast.error("Could not create a new resume");
            }
          }}
        >
          Start fresh
        </Button>
      </div>

      <div className="mx-5 mb-2 rounded-2xl border border-[#e0e9d8] bg-gradient-to-r from-[#f3f7ed] to-[#f8f8f2] p-3.5 dark:border-blue-900/50 dark:bg-blue-950/30">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-[#294b3a] dark:text-zinc-100">
              Essential sections
            </p>
            <p className="text-[10px] text-zinc-500">
              {completedSteps} of {progressSteps.length} ready
            </p>
          </div>
          {nextStep && (
            <button
              type="button"
              className="text-right text-[10px] font-semibold text-[#52794e] hover:underline dark:text-blue-300"
              onClick={() => {
                const section = document.getElementById(nextStep.section);
                const toggle = section?.querySelector("button");
                if (toggle?.getAttribute("aria-expanded") === "false") {
                  toggle.click();
                }
                section?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            >
              Continue: {nextStep.label}
            </button>
          )}
        </div>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e1eadb] dark:bg-blue-900/60"
          role="progressbar"
          aria-label="Essential resume sections complete"
          aria-valuemin={0}
          aria-valuemax={progressSteps.length}
          aria-valuenow={completedSteps}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#709b68] to-[#a5bd78] transition-all"
            style={{ width: `${(completedSteps / progressSteps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Sections */}
      <div className="px-5 pb-5" id="editor">
        {sectionOrder.map((key) => (
          <React.Fragment key={key}>{sectionRenderers[key]()}</React.Fragment>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 border-t border-[#edf0e9] px-5 py-3 text-[10px] text-zinc-400 dark:border-zinc-800">
        <span className="text-[#82a979]">●</span>
        Your resume stays in this browser. You control what you share.
      </div>
    </motion.section>
  );
}
