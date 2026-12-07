# ResumeForge

Build a polished, ATS-friendly resume, review a live compatibility estimate, and export a print-ready PDF.

Created by L Sadiya Ashrafi.

## Run locally

Requirements: Node.js 20.9 or later and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. Run `npm run lint` and `npm run build` to check the project.

## Included in this demo

- Welcome screen with a clear path into the free resume builder
- Responsive resume editor with a live preview
- Personal details including optional profile photos, GitHub/LinkedIn links, professional summary, work history, education, skills, projects, achievements, certifications, languages, and volunteering
- Six resume styles: Professional, Modern, Creative, Minimal, Executive, and Photo
- On-device career path suggestions based on resume skills and experience, with practical next-step guidance
- A transparent, on-device resume-readiness estimate with a factor breakdown, checklist, local job-description keyword overlap, and tailored suggestions
- Multiple resume drafts with automatic browser-local saving by default
- Best-effort, browser-local PDF and DOCX text extraction into an editable draft; scanned PDFs that need OCR are not supported
- JSON backup export and validated import for moving or restoring drafts
- A guided completion indicator for essential resume sections
- Optional Supabase email/password accounts with opt-in hybrid cloud sync and per-user row-level security
- Optional, consent-gated Gemini 2.5 Flash resume review; direct contact fields are omitted from the AI request
- A4 print layout; use **Export PDF**, then choose **Save as PDF** in the browser print dialog

Choose **Let’s build** to open the editor. Add your details and work history, then review the live preview and choose a style. Profile photos are optional, resized in the browser, and may be omitted for applications that prefer photo-free resumes. Career path suggestions are generated on-device from the current resume and are ideas to explore, not employment predictions. Paste a job description in the ATS panel to see local keyword overlap; it is not uploaded for the local score. The **ATS Compatibility Score** is a general, deterministic estimate, not a result from an employer's ATS and not a prediction of hiring outcomes. Gemini AI review is a separate advisory score; it runs only after explicit consent, sends resume content without direct contact fields (and the job description if supplied) to Google, and may be inaccurate. Credential proof links and the optional self-review checkbox are user supplied; ResumeForge does not independently verify credentials.

Local drafts work without an account and remain in this browser. Supabase sync is optional; when a user signs in and consents, their drafts sync to their Supabase account. Cloud-linked drafts are hidden from other signed-in accounts on the same device. PDF/DOCX import is parsed in the browser and creates a new draft; parsing is best-effort, and every field should be reviewed. Image-only/scanned PDFs need OCR, which is not included. ResumeForge JSON backups remain available for manual transfer.

## Configure optional services

1. Copy `.env.example` to `.env.local` for local development. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from your Supabase project. The publishable/anon key is intended for browser use; **never** put a Supabase service-role key in the app.
2. Run the SQL in `supabase/schema.sql` in the Supabase SQL Editor. It creates the `resumes` table with row-level security so authenticated users can access only their own rows.
3. Configure Supabase Auth email/password and email-confirmation redirect URLs for your local URL and production domain.
4. Set `GEMINI_API_KEY` as a server-only environment variable in `.env.local` and in Vercel. `GEMINI_MODEL` defaults to `gemini-2.5-flash`. Never prefix the Gemini key with `NEXT_PUBLIC_` or commit it.
5. Restart/redeploy after setting environment variables. Without these settings, local editing and file import continue to work; cloud sync and AI review display setup guidance rather than silently pretending to work.

## Publish publicly

The app can be deployed to a Next.js host such as Vercel. Add the optional environment variables through the hosting platform's settings, execute the Supabase schema, configure the allowed auth redirect URLs, and deploy. Cloud sync and Gemini review remain unavailable until their respective providers are configured.

The local compatibility estimate is not connected to a real employer ATS. A vendor integration would require an authorized provider API. Credential status is applicant self-review only; independent verification requires a verification provider. Review privacy, retention, and provider terms before enabling cloud storage or sending resume content for AI review.

## Stack

Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4, Zustand, Dexie, Framer Motion, React Hook Form, Zod, and Lucide icons.
