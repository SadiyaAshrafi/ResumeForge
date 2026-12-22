"use client";

import React, { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowDownToLine, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function PdfExportButton() {
  const [exporting, setExporting] = useState(false);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      // Use the browser's print API for a clean, selectable-text PDF
      window.print();
      toast.success("PDF export ready", {
        description: "Use your browser's print dialog to save as PDF.",
      });
    } catch (error) {
      toast.error("Export failed", {
        description: "Please try again or use Ctrl+P.",
      });
    } finally {
      setExporting(false);
    }
  }, []);

  return (
    <Button onClick={handleExport} disabled={exporting} className="gap-2">
      {exporting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <ArrowDownToLine className="h-4 w-4" />
      )}
      Export PDF
    </Button>
  );
}
