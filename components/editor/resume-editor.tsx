"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import Image from "next/image";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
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
  GripVertical,
  ArrowUp,
  ArrowDown,
  Sparkles,
  LoaderCircle,
  Minus,
  Briefcase,
  FileText,
} from "lucide-react";
import { cn, toPlainText } from "@/lib/utils";
import type { SectionKey } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { getResumeProgress } from "@/lib/progress";
import type { EnhanceResponse } from "@/lib/ai-review";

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

interface SlashItem {
  command: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

// ─── TipTap Rich Text Field with Toolbar, Slash Commands & AI Impact Amplifier ───
function RichTextField({
  content,
  onUpdate,
  placeholder,
  enhanceContext,
  onQuickAddExperience,
  onJumpToSummary,
}: {
  content: string;
  onUpdate: (html: string) => void;
  placeholder?: string;
  enhanceContext?: string;
  onQuickAddExperience?: () => void;
  onJumpToSummary?: () => void;
}) {
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashFilter, setSlashFilter] = useState("");
  const [slashIndex, setSlashIndex] = useState(0);
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceResult, setEnhanceResult] = useState<EnhanceResponse | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
      }),
      Placeholder.configure({
        placeholder: placeholder ?? "Start typing… (type / for commands)",
      }),
      Underline,
      Highlight,
      Typography,
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onUpdate(editor.getHTML());

      // Detect slash command trigger at caret
      const { from } = editor.state.selection;
      const textBefore = editor.state.doc.textBetween(
        Math.max(0, from - 24),
        from,
        " "
      );
      const match = textBefore.match(/(?:^|\s)\/([a-z-]*)$/i);
      if (match) {
        setSlashOpen(true);
        setSlashFilter(match[1].toLowerCase());
        setSlashIndex(0);
      } else {
        setSlashOpen(false);
      }
    },
    editorProps: {
      attributes: {
        class:
          "prose prose-sm max-w-none focus:outline-none min-h-[84px] p-3 text-sm text-zinc-700 dark:text-zinc-200",
      },
    },
  });

  useEffect(() => {
    if (editor && !editor.isFocused && editor.getHTML() !== content) {
      editor.commands.setContent(content || "", { emitUpdate: false });
    }
  }, [content, editor]);

  const removeSlashText = useCallback(() => {
    if (!editor) return;
    const { from } = editor.state.selection;
    const textBefore = editor.state.doc.textBetween(
      Math.max(0, from - 24),
      from,
      " "
    );
    const match = textBefore.match(/\/([a-z-]*)$/i);
    if (match) {
      editor
        .chain()
        .focus()
        .deleteRange({ from: from - match[0].length, to: from })
        .run();
    }
  }, [editor]);

  const triggerEnhance = useCallback(async () => {
    if (!editor) return;
    const selected = editor.state.doc
      .textBetween(editor.state.selection.from, editor.state.selection.to, " ")
      .trim();
    const rawText = selected || toPlainText(editor.getHTML());
    if (rawText.trim().length < 5) {
      toast.info("Type a short phrase first (e.g. 'Built a website') to enhance it.");
      return;
    }

    setEnhancing(true);
    try {
      const customKey =
        typeof window !== "undefined"
          ? window.localStorage.getItem("resumeforge.gemini.key") || ""
          : "";
      const response = await fetch("/api/ai/enhance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customKey ? { "x-gemini-api-key": customKey } : {}),
        },
        body: JSON.stringify({ text: rawText, context: enhanceContext }),
      });
      const data = (await response.json()) as EnhanceResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Could not enhance text.");
      }
      setEnhanceResult(data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not enhance this text."
      );
    } finally {
      setEnhancing(false);
    }
  }, [editor, enhanceContext]);

  const applyVariation = (text: string) => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    if (from !== to) {
      editor.chain().focus().insertContentAt({ from, to }, text).run();
    } else if (editor.isActive("bulletList") || editor.getHTML().includes("<ul>")) {
      const html = `<ul><li>${text}</li></ul>`;
      editor.commands.setContent(html, { emitUpdate: true });
    } else {
      editor.commands.setContent(`<p>${text}</p>`, { emitUpdate: true });
    }
    setEnhanceResult(null);
    toast.success("Applied enhanced wording");
  };

  const slashItems: SlashItem[] = [
    {
      command: "/ai-enhance",
      label: "AI Impact Amplifier",
      description: "Rewrite into 3 quantified bullet options",
      icon: Sparkles,
      action: () => {
        removeSlashText();
        setSlashOpen(false);
        void triggerEnhance();
      },
    },
    {
      command: "/summary",
      label: "Summary section",
      description: "Jump to or insert a professional summary starter",
      icon: FileText,
      action: () => {
        removeSlashText();
        setSlashOpen(false);
        if (onJumpToSummary) {
          onJumpToSummary();
        } else {
          editor
            ?.chain()
            .focus()
            .insertContent(
              "Results-driven professional with [X]+ years of experience delivering measurable impact across "
            )
            .run();
        }
      },
    },
    {
      command: "/experience",
      label: "Add experience role",
      description: "Create a new role entry in Experience",
      icon: Briefcase,
      action: () => {
        removeSlashText();
        setSlashOpen(false);
        if (onQuickAddExperience) {
          onQuickAddExperience();
          toast.success("Added a new Experience role");
        } else {
          editor?.chain().focus().toggleBulletList().run();
        }
      },
    },
    {
      command: "/divider",
      label: "Divider",
      description: "Insert a horizontal rule",
      icon: Minus,
      action: () => {
        removeSlashText();
        setSlashOpen(false);
        editor?.chain().focus().setHorizontalRule().run();
      },
    },
  ];

  const filteredSlash = slashItems.filter(
    (item) =>
      item.command.includes(slashFilter) ||
      item.label.toLowerCase().includes(slashFilter)
  );

  return (
    <div className="relative rounded-xl border border-[#dfe7dc] bg-[#fbfcf9] transition focus-within:border-[#94af8e] focus-within:ring-2 focus-within:ring-[#94af8e]/25 dark:border-zinc-700 dark:bg-zinc-900">
      {/* Compact Formatting & AI Enhance Toolbar */}
      {editor && (
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[#edf2ea] px-2 py-1.5 dark:border-zinc-800">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              title="Bold"
              aria-label="Bold"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={cn(
                "rounded p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                editor.isActive("bold") && "bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white"
              )}
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Italic"
              aria-label="Italic"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={cn(
                "rounded p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                editor.isActive("italic") && "bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white"
              )}
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Underline"
              aria-label="Underline"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={cn(
                "rounded p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                editor.isActive("underline") && "bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white"
              )}
            >
              <UnderlineIcon className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-zinc-200 dark:bg-zinc-700" />
            <button
              type="button"
              title="Bullet list"
              aria-label="Bullet list"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={cn(
                "rounded p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                editor.isActive("bulletList") && "bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white"
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Numbered list"
              aria-label="Numbered list"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={cn(
                "rounded p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
                editor.isActive("orderedList") && "bg-zinc-200/80 text-zinc-900 dark:bg-zinc-700 dark:text-white"
              )}
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={enhancing}
            onClick={() => void triggerEnhance()}
            className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-1 text-[10px] font-semibold text-violet-700 transition hover:bg-violet-100 disabled:opacity-50 dark:bg-violet-950/60 dark:text-violet-300"
          >
            {enhancing ? (
              <LoaderCircle className="h-3 w-3 animate-spin" />
            ) : (
              <Sparkles className="h-3 w-3" />
            )}
            {enhancing ? "Enhancing…" : "✨ Enhance"}
          </button>
        </div>
      )}

      {/* Selection BubbleMenu */}
      {editor && (
        <BubbleMenu
          editor={editor}
          className="flex gap-1 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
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
            onClick={() => void triggerEnhance()}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold text-violet-600 transition hover:bg-violet-50"
          >
            <Sparkles className="h-3 w-3" /> Enhance
          </button>
        </BubbleMenu>
      )}

      {/* Editor input */}
      <div
        onKeyDown={(event) => {
          if (!slashOpen || filteredSlash.length === 0) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setSlashIndex((i) => (i + 1) % filteredSlash.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setSlashIndex((i) => (i - 1 + filteredSlash.length) % filteredSlash.length);
          } else if (event.key === "Enter") {
            event.preventDefault();
            filteredSlash[slashIndex]?.action();
          } else if (event.key === "Escape") {
            setSlashOpen(false);
          }
        }}
      >
        <EditorContent editor={editor} />
      </div>

      {/* Slash Command Dropdown */}
      {slashOpen && filteredSlash.length > 0 && (
        <div className="absolute left-3 top-full z-40 mt-1 w-72 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-zinc-400">
            Slash commands
          </div>
          {filteredSlash.map((item, idx) => (
            <button
              key={item.command}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                item.action();
              }}
              className={cn(
                "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition",
                idx === slashIndex
                  ? "bg-emerald-50 text-emerald-950 dark:bg-zinc-800 dark:text-white"
                  : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
              )}
            >
              <item.icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span>{item.label}</span>
                  <code className="rounded bg-zinc-100 px-1 text-[9px] text-zinc-500 dark:bg-zinc-800">
                    {item.command}
                  </code>
                </div>
                <p className="text-[10px] text-zinc-400">{item.description}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Impact Amplifier 3-Option Popover */}
      {enhanceResult && (
        <div className="border-t border-violet-200 bg-violet-50/70 p-3 dark:border-violet-900/60 dark:bg-violet-950/30">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              Impact Amplifier — Click an option to apply
            </span>
            <button
              type="button"
              onClick={() => setEnhanceResult(null)}
              className="rounded p-0.5 text-zinc-400 hover:text-zinc-700"
              aria-label="Close suggestions"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-2">
            {(
              [
                { key: "leadership", label: "Leadership", text: enhanceResult.variations.leadership },
                { key: "technical", label: "Technical Depth", text: enhanceResult.variations.technical },
                { key: "business", label: "Business Impact", text: enhanceResult.variations.business },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => applyVariation(opt.text)}
                className="group rounded-lg border border-violet-200/80 bg-white p-2.5 text-left transition hover:border-violet-400 hover:shadow-sm dark:border-violet-800 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    {opt.label}
                  </span>
                  <span className="text-[9px] font-semibold text-zinc-400 group-hover:text-violet-600">
                    Use this →
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-200">
                  {opt.text}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Collapsible + Draggable Section Wrapper ───
function EditorSection({
  id,
  step,
  title,
  subtitle,
  defaultOpen = true,
  draggable = false,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  isDragTarget = false,
  children,
}: {
  id: SectionKey;
  step: string;
  title: string;
  subtitle: string;
  defaultOpen?: boolean;
  draggable?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDragStart?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: () => void;
  isDragTarget?: boolean;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div
      id={id}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={cn(
        "group/section border-b border-[#edf0e9] transition-colors dark:border-zinc-800",
        isDragTarget && "rounded-xl bg-emerald-50/70 ring-2 ring-emerald-400/50 dark:bg-emerald-950/20"
      )}
    >
      <div className="flex items-center gap-1.5 py-4">
        {draggable && (
          <span
            title="Drag to reorder section"
            className="cursor-grab text-zinc-300 opacity-60 transition group-hover/section:opacity-100 hover:text-zinc-600 active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </span>
        )}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="group flex flex-1 items-center gap-3 text-left"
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
        {draggable && (
          <div className="flex items-center gap-0.5 opacity-60 transition group-hover/section:opacity-100">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={onMoveUp}
              title="Move section up"
              aria-label={`Move ${title} up`}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-25 dark:hover:bg-zinc-800"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={onMoveDown}
              title="Move section down"
              aria-label={`Move ${title} down`}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-25 dark:hover:bg-zinc-800"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className={cn("pb-5", draggable ? "pl-14" : "pl-10")}>{children}</div>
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
  const reorderSections = useResumeStore((s) => s.reorderSections);
  const persist = useResumeStore((s) => s.persist);
  const photoInput = useRef<HTMLInputElement>(null);

  const sectionOrder = resume.settings.order;
  const [skillInput, setSkillInput] = useState(resume.skills.join(", "));
  const [languageInput, setLanguageInput] = useState(resume.languages.join(", "));
  const [draggedKey, setDraggedKey] = useState<SectionKey | null>(null);
  const [dragOverKey, setDragOverKey] = useState<SectionKey | null>(null);

  const progressSteps = getResumeProgress(resume);
  const completedSteps = progressSteps.filter((step) => step.complete).length;
  const nextStep = progressSteps.find((step) => !step.complete);

  // Sync comma-separated inputs when skills/languages are modified externally (e.g. + Add skill from JD Matcher)
  useEffect(() => {
    const parsedCurrent = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (JSON.stringify(parsedCurrent) !== JSON.stringify(resume.skills)) {
      setSkillInput(resume.skills.join(", "));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume.skills]);

  useEffect(() => {
    const parsedCurrent = languageInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (JSON.stringify(parsedCurrent) !== JSON.stringify(resume.languages)) {
      setLanguageInput(resume.languages.join(", "));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume.languages]);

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
    }, 600);
  }, [markDirty, persist]);

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const moveSection = (key: SectionKey, direction: -1 | 1) => {
    const idx = sectionOrder.indexOf(key);
    const targetIdx = idx + direction;
    if (idx <= 0 || targetIdx <= 0 || targetIdx >= sectionOrder.length) return;
    const next = [...sectionOrder];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    reorderSections(next);
    triggerSave();
  };

  const handleDropSection = (targetKey: SectionKey) => {
    if (!draggedKey || draggedKey === targetKey || targetKey === "personalInfo") {
      setDraggedKey(null);
      setDragOverKey(null);
      return;
    }
    const next = sectionOrder.filter((k) => k !== draggedKey);
    const targetIndex = next.indexOf(targetKey);
    next.splice(targetIndex, 0, draggedKey);
    reorderSections(next);
    setDraggedKey(null);
    setDragOverKey(null);
    triggerSave();
    toast.success("Section order updated");
  };

  const jumpToSummary = () => {
    const el = document.getElementById("summary");
    const toggle = el?.querySelector("button[aria-expanded]");
    if (toggle?.getAttribute("aria-expanded") === "false") {
      (toggle as HTMLButtonElement).click();
    }
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const reorderProps = (key: SectionKey) => {
    const idx = sectionOrder.indexOf(key);
    return {
      draggable: key !== "personalInfo",
      canMoveUp: idx > 1,
      canMoveDown: idx > 0 && idx < sectionOrder.length - 1,
      onMoveUp: () => moveSection(key, -1),
      onMoveDown: () => moveSection(key, 1),
      onDragStart: () => setDraggedKey(key),
      onDragOver: (e: React.DragEvent) => {
        if (key !== "personalInfo") {
          e.preventDefault();
          setDragOverKey(key);
        }
      },
      onDrop: () => handleDropSection(key),
      isDragTarget: dragOverKey === key && draggedKey !== key,
    };
  };

  const stepNum = (key: SectionKey) =>
    String(sectionOrder.indexOf(key) + 1).padStart(2, "0");

  // Render sections in draggable order
  const sectionRenderers: Record<SectionKey, () => React.ReactNode> = {
    personalInfo: () => (
      <EditorSection
        id="personalInfo"
        step={stepNum("personalInfo")}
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
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          </div>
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
        step={stepNum("summary")}
        title="Professional Summary"
        subtitle="A focused intro to your work"
        {...reorderProps("summary")}
      >
        <RichTextField
          content={resume.summary}
          onUpdate={(html) => { setSummary(html); triggerSave(); }}
          placeholder="Share your experience, strengths, and the impact you bring… (type / for commands)"
          enhanceContext={resume.personalInfo.title || "Professional Summary"}
          onQuickAddExperience={() => { addExperience(); triggerSave(); }}
        />
        <p className="mt-2 text-[10px] text-zinc-400">
          Aim for 2–4 sentences. Highlight text or click ✨ Enhance to amplify impact.
        </p>
      </EditorSection>
    ),

    experience: () => (
      <EditorSection
        id="experience"
        step={stepNum("experience")}
        title="Experience"
        subtitle="Show the impact behind your work"
        {...reorderProps("experience")}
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
                    Achievements & responsibilities (type / for slash commands)
                  </span>
                  <RichTextField
                    content={exp.description}
                    onUpdate={(html) => { updateExperience(exp.id, { description: html }); triggerSave(); }}
                    placeholder="• Led migration to Next.js, improving LCP by 40%."
                    enhanceContext={`${exp.title} ${exp.company}`.trim()}
                    onQuickAddExperience={() => { addExperience(); triggerSave(); }}
                    onJumpToSummary={jumpToSummary}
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
        step={stepNum("education")}
        title="Education"
        subtitle="Degrees, training, and coursework"
        defaultOpen={false}
        {...reorderProps("education")}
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
        step={stepNum("skills")}
        title="Skills"
        subtitle="Relevant tools and technologies"
        defaultOpen={false}
        {...reorderProps("skills")}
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
              <Badge key={skill} variant="secondary" className="gap-1 text-[10px]">
                {skill}
                <button
                  type="button"
                  aria-label={`Remove ${skill}`}
                  onClick={() => {
                    const next = resume.skills.filter((s) => s !== skill);
                    setSkills(next);
                    setSkillInput(next.join(", "));
                    triggerSave();
                  }}
                  className="ml-0.5 text-zinc-400 hover:text-red-500"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        )}
      </EditorSection>
    ),

    achievements: () => (
      <EditorSection
        id="achievements"
        step={stepNum("achievements")}
        title="Achievements"
        subtitle="Awards, recognition, and measurable wins"
        defaultOpen={false}
        {...reorderProps("achievements")}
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
                    enhanceContext={entry.title || "Achievement"}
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
        step={stepNum("certifications")}
        title="Certifications"
        subtitle="Credentials and optional issuer proof links"
        defaultOpen={false}
        {...reorderProps("certifications")}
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
        step={stepNum("languages")}
        title="Languages"
        subtitle="Include proficiency when relevant"
        defaultOpen={false}
        {...reorderProps("languages")}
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
        step={stepNum("volunteering")}
        title="Volunteering"
        subtitle="Community and nonprofit contributions"
        defaultOpen={false}
        {...reorderProps("volunteering")}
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
                    enhanceContext={entry.role || "Volunteering"}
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
        step={stepNum("projects")}
        title="Projects"
        subtitle="Work that shows what you can do"
        defaultOpen={false}
        {...reorderProps("projects")}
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
                    enhanceContext={proj.name || "Project"}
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
            Your Details · Drag sections to reorder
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
              toast.success("Started a fresh resume draft");
            } catch {
              toast.error("Could not create a new resume");
            }
          }}
        >
          Start fresh
        </Button>
      </div>

      <div className="mx-5 mb-2 mt-4 rounded-2xl border border-[#e0e9d8] bg-gradient-to-r from-[#f3f7ed] to-[#f8f8f2] p-3.5 dark:border-blue-900/50 dark:bg-blue-950/30">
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
                const toggle = section?.querySelector("button[aria-expanded]");
                if (toggle?.getAttribute("aria-expanded") === "false") {
                  (toggle as HTMLButtonElement).click();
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
