import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type {
  ResumeDocument,
  ExperienceEntry,
  EducationEntry,
  ProjectEntry,
  PersonalInfo,
  SectionKey,
  TemplateId,
  AtsReport,
  AchievementEntry,
  CertificationEntry,
  VolunteerEntry,
} from "./types";
import {
  createEmptyResume,
  createEmptyExperience,
  createEmptyEducation,
  createEmptyProject,
  createEmptyAchievement,
  createEmptyCertification,
  createEmptyVolunteerEntry,
  DEFAULT_SECTION_ORDER,
} from "./defaults";
import { saveResume, saveResumes, getAllResumes, deleteResume as dbDelete, deleteAllData } from "./db";
import { computeAtsReport } from "./ats";
import { generateId } from "./utils";

// ─── State shape ───
interface ResumeState {
  // Data
  resume: ResumeDocument;
  allResumes: ResumeDocument[];
  atsReport: AtsReport;

  // UI state
  activePanel: "editor" | "preview";
  isDarkMode: boolean;
  isSaving: boolean;
  isLoading: boolean;
  hydrated: boolean;
  loadError: string | null;
  saveError: string | null;
  jdText: string;

  // Actions – resume CRUD
  loadResumes: () => Promise<void>;
  createResume: () => Promise<void>;
  importResumes: (resumes: ResumeDocument[]) => Promise<void>;
  replaceResumes: (resumes: ResumeDocument[]) => void;
  switchResume: (id: string) => void;
  deleteResume: (id: string) => Promise<void>;
  persist: () => Promise<void>;
  markDirty: () => void;

  // Actions – field updates
  setPersonalInfo: (field: keyof PersonalInfo, value: string) => void;
  setSummary: (value: string) => void;
  setSkills: (skills: string[]) => void;
  setLanguages: (languages: string[]) => void;
  setTemplateId: (id: TemplateId) => void;
  setTitle: (title: string) => void;

  // Actions – experience
  addExperience: () => void;
  updateExperience: (id: string, data: Partial<ExperienceEntry>) => void;
  removeExperience: (id: string) => void;

  // Actions – education
  addEducation: () => void;
  updateEducation: (id: string, data: Partial<EducationEntry>) => void;
  removeEducation: (id: string) => void;

  // Actions – projects
  addProject: () => void;
  updateProject: (id: string, data: Partial<ProjectEntry>) => void;
  removeProject: (id: string) => void;
  addAchievement: () => void;
  updateAchievement: (id: string, data: Partial<AchievementEntry>) => void;
  removeAchievement: (id: string) => void;
  addCertification: () => void;
  updateCertification: (id: string, data: Partial<CertificationEntry>) => void;
  removeCertification: (id: string) => void;
  addVolunteerEntry: () => void;
  updateVolunteerEntry: (id: string, data: Partial<VolunteerEntry>) => void;
  removeVolunteerEntry: (id: string) => void;

  // Actions – section reorder
  reorderSections: (order: SectionKey[]) => void;
  setPublicSettings: (isPublic: boolean, publicSlug: string | null) => void;
  loadSampleIntoWorkspace: (sample: ResumeDocument) => Promise<void>;
  wipeAllLocalData: () => Promise<void>;

  // Actions – UI
  setActivePanel: (panel: "editor" | "preview") => void;
  toggleDarkMode: () => void;
  setJdText: (text: string) => void;
  recalculateAts: () => void;
}

const emptyAts: AtsReport = {
  score: 0,
  checks: [],
  factors: [],
  suggestions: [],
  keywordMatch: null,
  matchedTerms: [],
  missingTerms: [],
  totalTerms: 0,
};

export const useResumeStore = create<ResumeState>()(
  subscribeWithSelector((set, get) => ({
    resume: createEmptyResume(),
    allResumes: [],
    atsReport: emptyAts,
    activePanel: "editor",
    isDarkMode: false,
    isSaving: false,
    isLoading: false,
    hydrated: false,
    loadError: null,
    saveError: null,
    jdText: "",

    // ── Load from IndexedDB ──
    loadResumes: async () => {
      if (get().isLoading) return;
      set({ isLoading: true, loadError: null, hydrated: false });
      try {
        const resumes = await getAllResumes();
        if (resumes.length === 0) {
          const fresh = createEmptyResume();
          await saveResume(fresh);
          set({
            resume: fresh,
            allResumes: [fresh],
            hydrated: true,
            isLoading: false,
            loadError: null,
          });
        } else {
          const legacyDefaultOrder = [
            "personalInfo",
            "summary",
            "experience",
            "projects",
            "education",
            "skills",
          ];
          const migratedResumes = resumes.map((resume) => {
            const existingOrder = resume.settings?.order ?? [];
            const isLegacyDefault =
              JSON.stringify(existingOrder) === JSON.stringify(legacyDefaultOrder);
            const validOrder = existingOrder.filter(
              (key, index, order) =>
                DEFAULT_SECTION_ORDER.includes(key) && order.indexOf(key) === index
            );
            const order = isLegacyDefault
              ? [...DEFAULT_SECTION_ORDER]
              : [
                  ...validOrder,
                  ...DEFAULT_SECTION_ORDER.filter((key) => !validOrder.includes(key)),
                ];

            return {
              ...resume,
              metadata: {
                ...resume.metadata,
                cloudOwnerId: resume.metadata.cloudOwnerId ?? null,
              },
              personalInfo: {
                ...resume.personalInfo,
                github: resume.personalInfo.github ?? "",
                photo: resume.personalInfo.photo ?? "",
              },
              achievements: resume.achievements ?? [],
              certifications: (resume.certifications ?? []).map((certification) => ({
                ...certification,
                proofCheckedByUser: certification.proofCheckedByUser ?? false,
              })),
              languages: resume.languages ?? [],
              volunteering: resume.volunteering ?? [],
              settings: {
                ...resume.settings,
                order,
              },
            };
          });
          set({
            resume: migratedResumes[0],
            allResumes: migratedResumes,
            hydrated: true,
            isLoading: false,
            loadError: null,
          });
        }
        get().recalculateAts();
      } catch {
        set({
          hydrated: false,
          isLoading: false,
          loadError: "Your local drafts could not be opened. Check browser storage and try again.",
        });
      }
    },

    createResume: async () => {
      await get().persist();
      const fresh = createEmptyResume();
      await saveResume(fresh);
      set((s) => ({
        resume: fresh,
        allResumes: [fresh, ...s.allResumes],
        jdText: "",
      }));
      get().recalculateAts();
    },

    importResumes: async (documents) => {
      if (documents.length === 0) {
        throw new Error("The backup contains no resumes.");
      }
      await get().persist();
      const imported = documents.map((document) => {
        const now = new Date().toISOString();
        return {
          ...document,
          metadata: {
            ...document.metadata,
            id: generateId(),
            title: `${document.metadata.title || "Resume"} (Imported)`,
            createdAt: now,
            updatedAt: now,
            cloudOwnerId: null,
          },
          experience: document.experience.map((entry) => ({ ...entry, id: generateId() })),
          education: document.education.map((entry) => ({ ...entry, id: generateId() })),
          projects: document.projects.map((entry) => ({ ...entry, id: generateId() })),
          achievements: document.achievements.map((entry) => ({ ...entry, id: generateId() })),
          certifications: document.certifications.map((entry) => ({ ...entry, id: generateId() })),
          volunteering: document.volunteering.map((entry) => ({ ...entry, id: generateId() })),
        };
      });

      await saveResumes(imported);
      set((state) => ({
        allResumes: [...imported, ...state.allResumes],
        resume: imported[0],
        jdText: "",
      }));
      get().recalculateAts();
    },

    replaceResumes: (documents) => {
      if (documents.length === 0) {
        throw new Error("A resume workspace must keep at least one draft.");
      }
      const state = get();
      const currentDocument = documents.find(
        (document) => document.metadata.id === state.resume.metadata.id
      );
      const current =
        state.isSaving && currentDocument
          ? {
              ...state.resume,
              metadata: {
                ...state.resume.metadata,
                cloudOwnerId: currentDocument.metadata.cloudOwnerId,
              },
            }
          : currentDocument;
      set({
        allResumes: documents,
        resume: current ?? documents[0],
        jdText: "",
      });
      get().recalculateAts();
    },

    switchResume: (id) => {
      const found = get().allResumes.find((r) => r.metadata.id === id);
      if (found) {
        set({ resume: found, jdText: "" });
        get().recalculateAts();
      }
    },

    deleteResume: async (id) => {
      await dbDelete(id);
      const remaining = get().allResumes.filter((r) => r.metadata.id !== id);
      const deletingCurrent = get().resume.metadata.id === id;
      if (remaining.length === 0) {
        const fresh = createEmptyResume();
        await saveResume(fresh);
        set({
          resume: fresh,
          allResumes: [fresh],
          ...(deletingCurrent ? { jdText: "" } : {}),
        });
      } else {
        const current = deletingCurrent ? remaining[0] : get().resume;
        set({
          allResumes: remaining,
          resume: current,
          ...(deletingCurrent ? { jdText: "" } : {}),
        });
      }
      get().recalculateAts();
    },

    persist: async () => {
      set({ isSaving: true, saveError: null });
      const resume = structuredClone(get().resume);
      try {
        await saveResume(resume);
        set((s) => ({
          isSaving: false,
          saveError: null,
          resume:
            s.resume.metadata.id === resume.metadata.id
              ? { ...s.resume, metadata: { ...s.resume.metadata, updatedAt: resume.metadata.updatedAt } }
              : s.resume,
          allResumes: s.allResumes.map((r) =>
            r.metadata.id === resume.metadata.id ? resume : r
          ),
        }));
      } catch (error) {
        set({
          isSaving: false,
          saveError: "Your latest changes could not be saved in this browser.",
        });
        throw error;
      }
    },
    markDirty: () => set({ isSaving: true, saveError: null }),

    // ── Personal info ──
    setPersonalInfo: (field, value) => {
      set((s) => ({
        resume: {
          ...s.resume,
          personalInfo: { ...s.resume.personalInfo, [field]: value },
        },
      }));
    },

    setSummary: (value) =>
      set((s) => ({ resume: { ...s.resume, summary: value } })),

    setSkills: (skills) =>
      set((s) => ({ resume: { ...s.resume, skills } })),

    setLanguages: (languages) =>
      set((s) => ({ resume: { ...s.resume, languages } })),

    setTemplateId: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          metadata: { ...s.resume.metadata, templateId: id },
        },
      })),

    setTitle: (title) =>
      set((s) => ({
        resume: {
          ...s.resume,
          metadata: { ...s.resume.metadata, title },
        },
      })),

    // ── Experience ──
    addExperience: () =>
      set((s) => ({
        resume: {
          ...s.resume,
          experience: [...s.resume.experience, createEmptyExperience()],
        },
      })),

    updateExperience: (id, data) =>
      set((s) => ({
        resume: {
          ...s.resume,
          experience: s.resume.experience.map((e) =>
            e.id === id ? { ...e, ...data } : e
          ),
        },
      })),

    removeExperience: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          experience: s.resume.experience.filter((e) => e.id !== id),
        },
      })),

    // ── Education ──
    addEducation: () =>
      set((s) => ({
        resume: {
          ...s.resume,
          education: [...s.resume.education, createEmptyEducation()],
        },
      })),

    updateEducation: (id, data) =>
      set((s) => ({
        resume: {
          ...s.resume,
          education: s.resume.education.map((e) =>
            e.id === id ? { ...e, ...data } : e
          ),
        },
      })),

    removeEducation: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          education: s.resume.education.filter((e) => e.id !== id),
        },
      })),

    // ── Projects ──
    addProject: () =>
      set((s) => ({
        resume: {
          ...s.resume,
          projects: [...s.resume.projects, createEmptyProject()],
        },
      })),

    updateProject: (id, data) =>
      set((s) => ({
        resume: {
          ...s.resume,
          projects: s.resume.projects.map((p) =>
            p.id === id ? { ...p, ...data } : p
          ),
        },
      })),

    removeProject: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          projects: s.resume.projects.filter((p) => p.id !== id),
        },
      })),

    // ── Achievements ──
    addAchievement: () =>
      set((s) => ({
        resume: {
          ...s.resume,
          achievements: [...s.resume.achievements, createEmptyAchievement()],
        },
      })),

    updateAchievement: (id, data) =>
      set((s) => ({
        resume: {
          ...s.resume,
          achievements: s.resume.achievements.map((entry) =>
            entry.id === id ? { ...entry, ...data } : entry
          ),
        },
      })),

    removeAchievement: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          achievements: s.resume.achievements.filter((entry) => entry.id !== id),
        },
      })),

    // ── Certifications ──
    addCertification: () =>
      set((s) => ({
        resume: {
          ...s.resume,
          certifications: [...s.resume.certifications, createEmptyCertification()],
        },
      })),

    updateCertification: (id, data) =>
      set((s) => ({
        resume: {
          ...s.resume,
          certifications: s.resume.certifications.map((entry) =>
            entry.id === id ? { ...entry, ...data } : entry
          ),
        },
      })),

    removeCertification: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          certifications: s.resume.certifications.filter((entry) => entry.id !== id),
        },
      })),

    // ── Volunteering ──
    addVolunteerEntry: () =>
      set((s) => ({
        resume: {
          ...s.resume,
          volunteering: [...s.resume.volunteering, createEmptyVolunteerEntry()],
        },
      })),

    updateVolunteerEntry: (id, data) =>
      set((s) => ({
        resume: {
          ...s.resume,
          volunteering: s.resume.volunteering.map((entry) =>
            entry.id === id ? { ...entry, ...data } : entry
          ),
        },
      })),

    removeVolunteerEntry: (id) =>
      set((s) => ({
        resume: {
          ...s.resume,
          volunteering: s.resume.volunteering.filter((entry) => entry.id !== id),
        },
      })),

    // ── Section reorder ──
    reorderSections: (order) =>
      set((s) => ({
        resume: {
          ...s.resume,
          settings: { ...s.resume.settings, order },
        },
      })),

    setPublicSettings: (isPublic, publicSlug) =>
      set((s) => ({
        resume: {
          ...s.resume,
          settings: { ...s.resume.settings, isPublic, publicSlug },
        },
      })),

    loadSampleIntoWorkspace: async (sample) => {
      await get().persist();
      await saveResume(sample);
      set((s) => ({
        resume: sample,
        allResumes: [sample, ...s.allResumes],
      }));
      get().recalculateAts();
    },

    wipeAllLocalData: async () => {
      await deleteAllData();
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("resumeforge.shared.resumes.v1");
        window.localStorage.removeItem("resumeforge.gemini.key");
      }
      const fresh = createEmptyResume();
      await saveResume(fresh);
      set({
        resume: fresh,
        allResumes: [fresh],
        jdText: "",
      });
      get().recalculateAts();
    },

    // ── UI ──
    setActivePanel: (panel) => set({ activePanel: panel }),
    toggleDarkMode: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
    setJdText: (text) => set({ jdText: text }),

    recalculateAts: () => {
      const { resume, jdText } = get();
      const report = computeAtsReport(resume, jdText);
      set({ atsReport: report });
    },
  }))
);
