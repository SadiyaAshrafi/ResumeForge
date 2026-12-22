"use client";

import React, { useEffect, useState } from "react";
import { useResumeStore } from "@/lib/store";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  WandSparkles,
  Check,
  ArrowUpRight,
  ChevronDown,
  Sparkles,
  LoaderCircle,
  BriefcaseBusiness,
  Plus,
  AlertTriangle,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useCloudWorkspace } from "@/components/account/cloud-workspace";
import {
  aiReviewResponseSchema,
  createAiReviewText,
  type AiReviewResponse,
} from "@/lib/ai-review";
import { getCareerRoleSuggestions } from "@/lib/career-guidance";
import {
  SAMPLE_JOB_DESCRIPTION,
  createSampleTechResume,
} from "@/lib/sample-resumes";
import type { ResumeDocument } from "@/lib/types";
import { toast } from "sonner";

export function AtsPanel() {
  const atsReport = useResumeStore((s) => s.atsReport);
  const jdText = useResumeStore((s) => s.jdText);
  const setJdText = useResumeStore((s) => s.setJdText);
  const recalculate = useResumeStore((s) => s.recalculateAts);
  const resume = useResumeStore((s) => s.resume);
  const setSkills = useResumeStore((s) => s.setSkills);
  const persist = useResumeStore((s) => s.persist);
  const loadSampleIntoWorkspace = useResumeStore((s) => s.loadSampleIntoWorkspace);
  const { client, user } = useCloudWorkspace();

  const [jdOpen, setJdOpen] = useState(true);
  const [aiConsent, setAiConsent] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReview, setAiReview] = useState<AiReviewResponse | null>(null);
  const aiResumeText = createAiReviewText(resume);
  const hasEnoughAiContent = aiResumeText.trim().length >= 20;

  useEffect(() => {
    recalculate();
  }, [resume, jdText, recalculate]);

  useEffect(() => {
    setAiReview(null);
  }, [resume.metadata.id]);

  const addSkillFromSuggestion = (skill: string) => {
    const normalized = skill.trim();
    if (!normalized) return;
    const exists = resume.skills.some(
      (s) => s.toLowerCase() === normalized.toLowerCase()
    );
    if (exists) return;
    setSkills([...resume.skills, normalized]);
    void persist();
    toast.success(`Added "${normalized}" to skills`);
  };

  const requestAiReview = async () => {
    if (!aiConsent) {
      toast.info("Please check the consent box above before running AI analysis.");
      return;
    }
    if (!hasEnoughAiContent) {
      toast.info(
        "Add a title, summary, or skills first (or click 'Load sample' at the top) to analyze."
      );
      return;
    }

    setAiLoading(true);
    try {
      let accessToken: string | undefined;
      if (client && user) {
        const { data } = await client.auth.getSession();
        accessToken = data.session?.access_token;
      }

      const customKey =
        typeof window !== "undefined"
          ? window.localStorage.getItem("resumeforge.gemini.key") || ""
          : "";

      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          ...(customKey ? { "x-gemini-api-key": customKey } : {}),
        },
        body: JSON.stringify({
          resumeText: aiResumeText,
          jobDescription: jdText || undefined,
        }),
      });

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new Error("The AI review service returned an unreadable response.");
      }

      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Could not analyze this resume.";
        throw new Error(message);
      }

      const result = aiReviewResponseSchema.safeParse(payload);
      if (!result.success) {
        throw new Error("The AI review service returned an invalid response.");
      }
      setAiReview(result.data);
      toast.success(
        result.data.engine === "gemini"
          ? "Gemini AI review complete"
          : "Smart ATS review complete"
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not analyze this resume."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const scoreColor =
    atsReport.score >= 80
      ? "text-emerald-600"
      : atsReport.score >= 50
        ? "text-amber-500"
        : "text-red-500";

  const barColor =
    atsReport.score >= 80
      ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
      : atsReport.score >= 50
        ? "bg-gradient-to-r from-amber-500 to-amber-400"
        : "bg-gradient-to-r from-red-500 to-red-400";

  return (
    <div
      id="ats"
      className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <WandSparkles className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-zinc-800 dark:text-white">
            ATS Compatibility Score
          </h3>
          <span className="text-[10px] text-zinc-400">
            Standards-based local estimate · live updates as you type
          </span>
        </div>
        <motion.strong
          key={atsReport.score}
          className={cn("text-xl font-bold", scoreColor)}
          initial={{ scale: 1.25 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          {atsReport.score}
          <small className="text-xs font-normal text-zinc-400">/100</small>
        </motion.strong>
      </div>

      {/* Progress bar */}
      <div className="mt-3 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
        <motion.div
          role="progressbar"
          aria-label="ATS Compatibility Score"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={atsReport.score}
          className={cn("h-full rounded-full", barColor)}
          initial={{ width: 0 }}
          animate={{ width: `${atsReport.score}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      <details className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-900">
        <summary className="cursor-pointer text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
          How this estimate is calculated
        </summary>
        <p className="mt-2 text-[9px] leading-relaxed text-zinc-500">
          Combines contact checks, section coverage, conventional formatting order,
          readable length, measurable results, and optional job-description keyword
          overlap.
        </p>
        <div className="mt-3 grid gap-2">
          {atsReport.factors.map((factor) => (
            <div key={factor.label}>
              <div className="mb-1 flex justify-between text-[9px] text-zinc-500">
                <span>{factor.label}</span>
                <span>
                  {factor.score}/{factor.maxScore}
                </span>
              </div>
              <div
                className="h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700"
                role="progressbar"
                aria-label={factor.label}
                aria-valuemin={0}
                aria-valuemax={factor.maxScore}
                aria-valuenow={factor.score}
              >
                <div
                  className="h-full rounded-full bg-blue-500"
                  style={{
                    width: `${factor.maxScore ? (factor.score / factor.maxScore) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </details>

      {/* AI Resume Review (Works immediately with Gemini OR Built-in Smart Engine) */}
      <div className="mt-4 rounded-lg border border-violet-200 bg-violet-50/40 p-3 dark:border-violet-900/60 dark:bg-violet-950/20">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-600" />
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
                AI Resume Review
              </h4>
              <Badge variant="outline" className="border-violet-200 bg-white text-[9px] text-violet-700 dark:bg-zinc-900 dark:text-violet-300">
                Ready
              </Badge>
            </div>
            <p className="mt-1 text-[9px] leading-relaxed text-zinc-500">
              Analyzes action verbs, quantified impact, structure, and JD overlap.
              Uses Google Gemini when an API key is configured, or runs smart local
              analysis immediately.
            </p>
          </div>
        </div>
        <label className="mt-3 flex items-start gap-2 text-[9px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          <input
            type="checkbox"
            checked={aiConsent}
            onChange={(event) => setAiConsent(event.target.checked)}
            className="mt-0.5 accent-violet-600"
          />
          I consent to analyze my resume content and any pasted job description
          (direct contact details excluded).
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            className="gap-2 bg-violet-600 text-[10px] text-white hover:bg-violet-700"
            disabled={aiLoading}
            onClick={() => void requestAiReview()}
          >
            {aiLoading ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {aiLoading ? "Analyzing…" : "Analyze with AI"}
          </Button>
          {!hasEnoughAiContent && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-[10px]"
              onClick={async () => {
                await loadSampleIntoWorkspace(createSampleTechResume());
                toast.success("Loaded Alex Developer sample resume");
              }}
            >
              Load sample resume
            </Button>
          )}
        </div>

        {aiReview && (
          <div className="mt-3 border-t border-violet-200 pt-3 dark:border-violet-900/60">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <strong className="text-[10px] text-zinc-700 dark:text-zinc-200">
                  AI compatibility signal
                </strong>
                <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[8px] font-semibold text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
                  {aiReview.engine === "gemini" ? "Google Gemini" : "Smart Engine"}
                </span>
              </div>
              <span className="text-sm font-bold text-violet-700 dark:text-violet-300">
                {aiReview.compatibilityScore}/100
              </span>
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              {aiReview.summary}
            </p>
            {aiReview.strengths.length > 0 && (
              <div className="mt-2">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Strengths
                </p>
                <ul className="mt-1 grid gap-1">
                  {aiReview.strengths.map((strength) => (
                    <li key={strength} className="text-[9px] text-zinc-600 dark:text-zinc-300">
                      + {strength}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {aiReview.improvements.length > 0 && (
              <div className="mt-2">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  Actionable Improvements
                </p>
                <ul className="mt-1 grid gap-1">
                  {aiReview.improvements.map((improvement) => (
                    <li key={improvement} className="text-[9px] text-zinc-600 dark:text-zinc-300">
                      · {improvement}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {aiReview.formattingWarnings.length > 0 && (
              <div className="mt-2 rounded bg-amber-50 p-2 dark:bg-amber-950/30">
                <p className="text-[9px] font-semibold text-amber-800 dark:text-amber-200">
                  Formatting checks
                </p>
                <ul className="mt-1 grid gap-1">
                  {aiReview.formattingWarnings.map((warning) => (
                    <li key={warning} className="text-[9px] text-amber-800 dark:text-amber-200">
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Career Path Suggestions */}
      <CareerPathPanel
        resume={resume}
        onAddSkill={addSkillFromSuggestion}
        onLoadSample={async () => {
          await loadSampleIntoWorkspace(createSampleTechResume());
          toast.success("Loaded Alex Developer sample resume");
        }}
      />

      {/* JD Match Expander */}
      <div className="mt-4 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <button
          type="button"
          className="flex w-full items-center justify-between p-3 text-left"
          onClick={() => setJdOpen(!jdOpen)}
        >
          <span>
            <strong className="block text-[10px] font-semibold text-zinc-700 dark:text-zinc-200">
              Match a job description
            </strong>
            <small className="text-[9px] text-zinc-400">
              {atsReport.keywordMatch === null
                ? "Paste a job post to see Match Score & missing keywords"
                : `${atsReport.keywordMatch}% keyword match (${atsReport.missingTerms.length} missing)`}
            </small>
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-zinc-400 transition",
              jdOpen && "rotate-180"
            )}
          />
        </button>
        {jdOpen && (
          <div className="border-t border-zinc-100 p-3 dark:border-zinc-800">
            <Textarea
              value={jdText}
              onChange={(e) => {
                setJdText(e.target.value);
                recalculate();
              }}
              placeholder="Paste the full job description here…"
              rows={4}
              className="text-xs"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="h-7 gap-1.5 text-[10px]"
                  onClick={() => {
                    if (!jdText.trim()) {
                      setJdText(SAMPLE_JOB_DESCRIPTION);
                      recalculate();
                      toast.success("Loaded sample JD & analyzed match");
                    } else {
                      recalculate();
                      toast.success(`Job match analyzed: ${atsReport.keywordMatch ?? 0}%`);
                    }
                  }}
                >
                  <Search className="h-3 w-3" />
                  {jdText.trim() ? "Analyze Match" : "Try Sample JD"}
                </Button>
                {jdText.trim() && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[10px] text-zinc-500"
                    onClick={() => {
                      setJdText("");
                      recalculate();
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
              <p className="text-[9px] text-zinc-400">
                Compared locally in this browser.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Keyword match & Missing Keywords */}
      {atsReport.keywordMatch !== null && (
        <div className="mt-3 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-zinc-700 dark:text-zinc-200">
              Job Description Match Score
            </span>
            <strong
              className={cn(
                "text-sm font-bold",
                atsReport.keywordMatch >= 65
                  ? "text-emerald-600"
                  : atsReport.keywordMatch >= 40
                    ? "text-amber-600"
                    : "text-red-500"
              )}
            >
              {atsReport.keywordMatch}%
            </strong>
          </div>
          <p className="mt-0.5 text-[9px] text-zinc-400">
            {atsReport.matchedTerms.length} of {atsReport.totalTerms} job terms found in your resume
          </p>

          {atsReport.matchedTerms.length > 0 && (
            <div className="mt-2.5">
              <span className="text-[9px] font-semibold text-emerald-700 dark:text-emerald-400">
                Matched keywords
              </span>
              <div className="mt-1 flex flex-wrap gap-1">
                {atsReport.matchedTerms.slice(0, 12).map((term) => (
                  <span
                    key={term}
                    className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[9px] font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  >
                    ✓ {term}
                  </span>
                ))}
              </div>
            </div>
          )}

          {atsReport.missingTerms.length > 0 && (
            <div className="mt-2.5">
              <span className="flex items-center gap-1 text-[9px] font-semibold text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-3 w-3" />
                Missing keywords (click to add to skills if you have them)
              </span>
              <div className="mt-1 flex flex-wrap gap-1">
                {atsReport.missingTerms.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => addSkillFromSuggestion(term)}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-medium text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
                  >
                    <Plus className="h-2.5 w-2.5" />
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Checks */}
      <div className="mt-4 grid gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        {atsReport.checks.map((check) => (
          <div
            key={check.label}
            className={cn(
              "flex items-center gap-2 text-[10px]",
              check.complete ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-400"
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded-full",
                check.complete ? "bg-emerald-500 text-white" : "bg-zinc-100 dark:bg-zinc-800"
              )}
            >
              {check.complete ? (
                <Check className="h-2.5 w-2.5" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-300" />
              )}
            </span>
            {check.label}
          </div>
        ))}
      </div>

      {/* Suggestions */}
      {atsReport.suggestions.length > 0 ? (
        <ul className="mt-3 grid gap-2">
          {atsReport.suggestions.map((s) => (
            <li
              key={s}
              className="flex items-start gap-1.5 text-[10px] text-zinc-500"
            >
              <ArrowUpRight className="mt-0.5 h-3 w-3 flex-shrink-0 text-amber-500" />
              {s}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-[10px] text-emerald-600">
          <Check className="h-3 w-3" /> Strong start. Keep tailoring for each
          role.
        </p>
      )}
    </div>
  );
}

function CareerPathPanel({
  resume,
  onAddSkill,
  onLoadSample,
}: {
  resume: ResumeDocument;
  onAddSkill: (skill: string) => void;
  onLoadSample: () => Promise<void>;
}) {
  const suggestions = getCareerRoleSuggestions(resume);

  return (
    <section className="mt-4 rounded-lg border border-sky-200 bg-sky-50/50 p-3 dark:border-sky-900/60 dark:bg-sky-950/20">
      <div className="flex items-start gap-2">
        <BriefcaseBusiness className="mt-0.5 h-4 w-4 flex-shrink-0 text-sky-700 dark:text-sky-300" />
        <div>
          <h4 className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
            Career path suggestions
          </h4>
          <p className="mt-1 text-[9px] leading-relaxed text-zinc-500">
            Automatically matched on this device using your skills, title, and experience.
          </p>
        </div>
      </div>
      {suggestions.length > 0 ? (
        <div className="mt-3 grid gap-2">
          {suggestions.map((suggestion) => (
            <article
              key={suggestion.title}
              className="rounded-md border border-sky-100 bg-white p-2.5 dark:border-sky-900/50 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="text-[10px] text-zinc-800 dark:text-zinc-100">
                  {suggestion.title}
                </strong>
                <span className="shrink-0 text-[9px] font-medium text-sky-700 dark:text-sky-300">
                  {suggestion.matchingSkills.length} matching skills
                </span>
              </div>
              <p className="mt-1 text-[9px] text-zinc-500">
                Matched: {suggestion.matchingSkills.join(" · ")}
              </p>
              {suggestion.recommendedSkills.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1">
                  <span className="text-[8px] text-zinc-400">Next skills:</span>
                  {suggestion.recommendedSkills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => onAddSkill(skill)}
                      className="inline-flex items-center gap-0.5 rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[8px] font-medium text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300"
                    >
                      <Plus className="h-2.5 w-2.5" />
                      {skill}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-1.5 text-[9px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                Tip: {suggestion.guidance}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md bg-white p-2.5 text-[9px] text-zinc-500 dark:bg-zinc-900">
          <span>
            Add a title or skills (e.g. React, SQL, Figma) to see matching career paths.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 px-2 text-[9px]"
            onClick={() => void onLoadSample()}
          >
            Preview with sample
          </Button>
        </div>
      )}
    </section>
  );
}
