"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ArchiveRestore, Download, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useResumeStore } from "@/lib/store";
import { createResumeBackup, parseResumeBackup } from "@/lib/backup";
import { Button } from "@/components/ui/button";

export function ResumeBackupControls() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [working, setWorking] = useState(false);
  const persist = useResumeStore((state) => state.persist);
  const importResumes = useResumeStore((state) => state.importResumes);

  const exportBackup = async () => {
    setWorking(true);
    try {
      await persist();
      const resumes = useResumeStore.getState().allResumes;
      const backup = createResumeBackup(resumes);
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `resumeforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Exported ${resumes.length} resume${resumes.length === 1 ? "" : "s"}`);
    } catch (error) {
      toast.error("Could not export a backup", {
        description:
          error instanceof Error ? error.message : "Please check browser storage and try again.",
      });
    } finally {
      setWorking(false);
    }
  };

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Backup is too large", {
        description: "Choose a JSON backup smaller than 10 MB.",
      });
      input.value = "";
      return;
    }

    setWorking(true);
    try {
      const resumes = parseResumeBackup(await file.text());
      await importResumes(resumes);
      toast.success(`Imported ${resumes.length} resume${resumes.length === 1 ? "" : "s"}`);
    } catch (error) {
      toast.error("Could not import this backup", {
        description:
          error instanceof Error ? error.message : "The file could not be read.",
      });
    } finally {
      input.value = "";
      setWorking(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Choose a ResumeForge backup"
        onChange={importBackup}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2 text-xs"
        disabled={working}
        onClick={() => fileInput.current?.click()}
      >
        <ArchiveRestore className="h-3.5 w-3.5" />
        Import backup
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2 text-xs"
        disabled={working}
        onClick={() => void exportBackup()}
      >
        {working ? (
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
        Export backup
      </Button>
    </div>
  );
}
