"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { FileUp, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { extractResumeText, parseResumeText } from "@/lib/resume-import";
import { useResumeStore } from "@/lib/store";

export function ResumeFileImport() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const importResumes = useResumeStore((state) => state.importResumes);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setWorking(true);
    try {
      const text = await extractResumeText(file);
      await importResumes([parseResumeText(text, file.name)]);
      toast.success("Resume imported as a new draft", {
        description: "Parsing is best-effort. Review every field before using it.",
      });
    } catch (error) {
      toast.error("Could not import this resume", {
        description:
          error instanceof Error ? error.message : "The file could not be read.",
      });
    } finally {
      input.value = "";
      setWorking(false);
    }
  };

  return (
    <div>
      <input
        ref={fileInput}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        aria-label="Choose a PDF or DOCX resume"
        onChange={handleFile}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2 text-xs"
        disabled={working}
        onClick={() => fileInput.current?.click()}
      >
        {working ? (
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <FileUp className="h-3.5 w-3.5" />
        )}
        Import PDF/DOCX
      </Button>
    </div>
  );
}
