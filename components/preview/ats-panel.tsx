"use client";

import React, { useEffect, useState } from "react";
import { useResumeStore } from "@/lib/store";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  WandSparkles,
  Check,
  ArrowUpRight,
  ChevronDown,
  Sparkles,
  LoaderCircle,
  BriefcaseBusiness,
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
import type { ResumeDocument } from "@/lib/types";
import { toast } from "sonner";

export function AtsPanel() {
  const atsReport = useResumeStore((s) => s.atsReport);
  const jdText = useResumeStore((s) => s.jdText);
  const setJdText = useResumeStore((s) => s.setJdText);
  const recalculate = useResumeStore((s) => s.recalculateAts);
  const resume = useResumeStore((s) => s.resume);
  const { client, user } = useCloudWorkspace();
  const [jdOpen, setJdOpen] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReview, setAiReview] = useState<AiReviewResponse | null>(null);

  useEffect(() => {
    recalculate();
  }, [resume, jdText, recalculate]);

  useEffect(() => {
    setAiConsent(false);
    setAiReview(null);
  }, [resume, jdText]);

  const requestAiReview = async () => {
    if (!client || !user || !aiConsent) return;
    setAiLoading(true);
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error("Please sign in again before analysis.");

      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          resumeText: createAiReviewText(resume),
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
    <div id="ats" className="mt-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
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
            Standards-based estimate · not a vendor result
          </span>
        </div>
        <motion.strong
          key={atsReport.score}
          className={cn("text-xl font-bold", scoreColor)}
          initial={{ scale: 1.3 }}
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
          This local score combines contact checks, section coverage, conventional
          formatting order, readable length, measurable results, and optional
          job-description keyword overlap. Employers use different ATS products
          and settings, so this is not a score from an employer’s system and
          cannot predict hiring outcomes.
        </p>
        <div className="mt-3 grid gap-2">
          {atsReport.factors.map((factor) => (
            <div key={factor.label}>
              <div className="mb-1 flex justify-between text-[9px] text-zinc-500">
                <span>{factor.label}</span>
                <span>{factor.score}/{factor.maxScore}</span>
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
                  style={{ width: `${factor.maxScore ? (factor.score / factor.maxScore) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </details>

      <div className="mt-4 rounded-lg border border-violet-200 bg-violet-50/40 p-3 dark:border-violet-900/60 dark:bg-violet-950/20">
        <div className="flex items-start gap-2">
          <Sparkles className="mt-0.5 h-4 w-4 flex-shrink-0 text-violet-600" />
          <div>
            <h4 className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
              Optional Gemini AI review
            </h4>
            <p className="mt-1 text-[9px] leading-relaxed text-zinc-500">
              Separate AI-generated advice, not part of the local score and not
              an employer ATS result. It may be wrong; verify every suggestion.
              Direct contact details are excluded.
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
          I consent to send resume content and any pasted job description to
          Google Gemini for this analysis.
        </label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-3 gap-2 text-[10px]"
          disabled={!client || !user || !aiConsent || aiLoading}
          onClick={() => void requestAiReview()}
        >
          {aiLoading ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {aiLoading ? "Reviewing…" : "Analyze with Gemini"}
        </Button>
        {!user && (
          <p className="mt-2 text-[9px] text-zinc-500">
            Sign in with a configured Supabase account to use AI review.
          </p>
        )}
        {aiReview && (
          <div className="mt-3 border-t border-violet-200 pt-3 dark:border-violet-900/60">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-[10px] text-zinc-700 dark:text-zinc-200">
                AI compatibility signal
              </strong>
              <span className="text-sm font-bold text-violet-700 dark:text-violet-300">
                {aiReview.compatibilityScore}/100
              </span>
            </div>
            <p className="mt-2 text-[9px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              {aiReview.summary}
            </p>
            {aiReview.strengths.length > 0 && (
              <ul className="mt-2 grid gap-1">
                {aiReview.strengths.map((strength) => (
                  <li key={strength} className="text-[9px] text-zinc-600 dark:text-zinc-300">
                    + {strength}
                  </li>
                ))}
              </ul>
            )}
            {aiReview.improvements.length > 0 && (
              <ul className="mt-2 grid gap-1">
                {aiReview.improvements.map((improvement) => (
                  <li key={improvement} className="text-[9px] text-zinc-600 dark:text-zinc-300">
                    · {improvement}
                  </li>
                ))}
              </ul>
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

      <CareerPathPanel resume={resume} />

      {/* JD Match Expander */}
      <div className="mt-4 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <button
          className="flex w-full items-center justify-between p-3 text-left"
          onClick={() => setJdOpen(!jdOpen)}
        >
          <span>
            <strong className="block text-[10px] font-semibold text-zinc-700 dark:text-zinc-200">
              Match a job description
            </strong>
            <small className="text-[9px] text-zinc-400">
              {atsReport.keywordMatch === null
                ? "Paste a job post to compare"
                : `${atsReport.keywordMatch}% keyword overlap`}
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
              rows={5}
              className="text-xs"
            />
            <p className="mt-1.5 text-[9px] text-zinc-400">
              Compared locally in this browser. Nothing is uploaded.
            </p>
          </div>
        )}
      </div>

      {/* Keyword match */}
      {atsReport.keywordMatch !== null && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md bg-emerald-50/50 px-3 py-2 text-[10px] text-zinc-600 dark:bg-emerald-900/20">
          <span>Job post keyword overlap</span>
          <strong className="text-sm text-emerald-600">
            {atsReport.keywordMatch}%
          </strong>
          <small className="ml-auto text-zinc-400">
            {atsReport.matchedTerms.length} of {atsReport.totalTerms} terms
          </small>
        </div>
      )}

      {/* Checks */}
      <div className="mt-4 grid gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        {atsReport.checks.map((check) => (
          <div
            key={check.label}
            className={cn(
              "flex items-center gap-2 text-[10px]",
              check.complete ? "text-zinc-700" : "text-zinc-400"
            )}
          >
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded-full",
                check.complete ? "bg-emerald-500 text-white" : "bg-zinc-100"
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

function CareerPathPanel({ resume }: { resume: ResumeDocument }) {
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
            Automatically matched on this device using the skills and experience in your resume.
            These are ideas to explore, not a hiring prediction.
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
                <span className="shrink-0 text-[9px] text-sky-700 dark:text-sky-300">
                  {suggestion.matchingSkills.length} matching skills
                </span>
              </div>
              <p className="mt-1 text-[9px] text-zinc-500">
                Evidence: {suggestion.matchingSkills.join(" · ")}
              </p>
              <p className="mt-1.5 text-[9px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                Next step: {suggestion.guidance}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-md bg-white p-2.5 text-[9px] text-zinc-500 dark:bg-zinc-900">
          Add skills, a professional title, or experience to see role directions that fit your resume.
        </p>
      )}
    </section>
  );
}
