"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createEmptyResume } from "@/lib/defaults";
import {
  clearResumeDeletions,
  getAllResumes,
  getResumeDeletions,
  saveResume,
  saveResumes,
} from "@/lib/db";
import { fetchCloudResumes, syncCloudResumes } from "@/lib/cloud-sync";
import type { ResumeDocument } from "@/lib/types";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useResumeStore } from "@/lib/store";

export type CloudStatus =
  | "checking"
  | "local"
  | "syncing"
  | "synced"
  | "error"
  | "unconfigured";

interface CloudWorkspaceValue {
  client: SupabaseClient | null;
  configurationError: string | null;
  user: User | null;
  status: CloudStatus;
  error: string | null;
  retrySync: () => void;
}

const CloudWorkspaceContext = createContext<CloudWorkspaceValue | null>(null);

function documentTimestamp(document: ResumeDocument): number {
  const timestamp = Date.parse(document.metadata.updatedAt);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function signatureFor(documents: ResumeDocument[]): string {
  return documents
    .map((document) => `${document.metadata.id}:${document.metadata.updatedAt}`)
    .sort()
    .join("|");
}

async function ensureOneDraft(
  documents: ResumeDocument[]
): Promise<ResumeDocument[]> {
  if (documents.length) return documents;
  const fresh = createEmptyResume();
  await saveResume(fresh);
  return [fresh];
}

function mergeDocuments(
  localDocuments: ResumeDocument[],
  cloudDocuments: ResumeDocument[],
  userId: string
): ResumeDocument[] {
  const merged = new Map<string, ResumeDocument>();
  for (const document of localDocuments) {
    if (
      document.metadata.cloudOwnerId === null ||
      document.metadata.cloudOwnerId === userId
    ) {
      merged.set(document.metadata.id, document);
    }
  }
  for (const cloudDocument of cloudDocuments) {
    const localDocument = merged.get(cloudDocument.metadata.id);
    const winner =
      localDocument &&
      documentTimestamp(localDocument) >= documentTimestamp(cloudDocument)
        ? localDocument
        : cloudDocument;
    merged.set(cloudDocument.metadata.id, {
      ...winner,
      metadata: { ...winner.metadata, cloudOwnerId: userId },
    });
  }
  return [...merged.values()].sort(
    (left, right) => documentTimestamp(right) - documentTimestamp(left)
  );
}

export function CloudWorkspaceProvider({ children }: { children: ReactNode }) {
  const [configuration] = useState(() => {
    try {
      return { client: getSupabaseBrowserClient(), error: null };
    } catch (error) {
      return {
        client: null,
        error:
          error instanceof Error
            ? error.message
            : "Supabase settings are invalid.",
      };
    }
  });
  const { client, error: configurationError } = configuration;
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [status, setStatus] = useState<CloudStatus>("checking");
  const [error, setError] = useState<string | null>(configurationError);
  const [retryCount, setRetryCount] = useState(0);
  const lastSyncedSignature = useRef<string | null>(null);
  const replaceResumes = useResumeStore((state) => state.replaceResumes);
  const allResumes = useResumeStore((state) => state.allResumes);

  useEffect(() => {
    if (!client) {
      setAuthReady(true);
      return;
    }

    let active = true;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });

    void client.auth
      .getSession()
      .then(({ data: sessionData, error: sessionError }) => {
        if (!active) return;
        if (sessionError) {
          setError(`Could not restore your sign-in: ${sessionError.message}`);
          setUser(null);
        } else {
          setUser(sessionData.session?.user ?? null);
        }
        setAuthReady(true);
      })
      .catch((sessionError: unknown) => {
        if (!active) return;
        setError(
          sessionError instanceof Error
            ? sessionError.message
            : "Could not restore your sign-in."
        );
        setAuthReady(true);
      });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    const userId = user?.id ?? null;
    setWorkspaceReady(false);
    setStatus(userId ? "syncing" : client ? "local" : "unconfigured");
    setError(configurationError);

    const loadWorkspace = async () => {
      let visibleDocuments: ResumeDocument[] = [];
      try {
        const store = useResumeStore.getState();
        if (store.isSaving) await store.persist();

        const localDocuments = await getAllResumes();
        if (!client || !userId) {
          visibleDocuments = await ensureOneDraft(
            localDocuments.filter(
              (document) => document.metadata.cloudOwnerId === null
            )
          );
          if (!active) return;
          replaceResumes(visibleDocuments);
          setStatus(configurationError ? "error" : client ? "local" : "unconfigured");
          setWorkspaceReady(true);
          return;
        }

        const deletions = await getResumeDeletions(userId);
        const deletedIds = new Set(deletions.map((deletion) => deletion.resumeId));
        const cloudDocuments = (await fetchCloudResumes(client, userId)).filter(
          (document) => !deletedIds.has(document.metadata.id)
        );
        visibleDocuments = await ensureOneDraft(
          mergeDocuments(localDocuments, cloudDocuments, userId)
        );
        if (!active) return;
        replaceResumes(visibleDocuments);

        const syncedDocuments = await syncCloudResumes(
          client,
          userId,
          visibleDocuments
        );
        await saveResumes(syncedDocuments);
        await clearResumeDeletions(
          userId,
          deletions.map((deletion) => deletion.resumeId)
        );
        if (!active) return;
        replaceResumes(syncedDocuments);
        lastSyncedSignature.current = signatureFor(syncedDocuments);
        setStatus("synced");
        setError(null);
        setWorkspaceReady(true);
      } catch (loadError) {
        if (!active) return;
        if (!visibleDocuments.length) {
          const localDocuments = await getAllResumes().catch(() => []);
          const allowedDocuments = userId
            ? localDocuments.filter(
                (document) =>
                  document.metadata.cloudOwnerId === null ||
                  document.metadata.cloudOwnerId === userId
              )
            : localDocuments.filter(
                (document) => document.metadata.cloudOwnerId === null
              );
          visibleDocuments = await ensureOneDraft(allowedDocuments);
        }
        replaceResumes(visibleDocuments);
        setStatus("error");
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Cloud sync failed. Your browser-local drafts are still available."
        );
        setWorkspaceReady(true);
      }
    };

    void loadWorkspace();
    return () => {
      active = false;
    };
  }, [authReady, client, configurationError, replaceResumes, retryCount, user?.id]);

  useEffect(() => {
    const userId = user?.id;
    if (!workspaceReady || !client || !userId) return;

    const eligibleDocuments = allResumes.filter(
      (document) =>
        document.metadata.cloudOwnerId === null ||
        document.metadata.cloudOwnerId === userId
    );
    if (!eligibleDocuments.length) return;
    const signature = signatureFor(eligibleDocuments);
    if (signature === lastSyncedSignature.current) return;

    let active = true;
    const timer = window.setTimeout(() => {
      setStatus("syncing");
      void (async () => {
        const tombstones = await getResumeDeletions(userId);
        const deletedIds = new Set(
          tombstones.map((deletion) => deletion.resumeId)
        );
        const latestCloudDocuments = (
          await fetchCloudResumes(client, userId)
        ).filter((document) => !deletedIds.has(document.metadata.id));
        const latestDocuments = mergeDocuments(
          eligibleDocuments,
          latestCloudDocuments,
          userId
        );
        const syncedDocuments = await syncCloudResumes(
          client,
          userId,
          latestDocuments
        );
        return { syncedDocuments, tombstones };
      })()
        .then(async (syncedDocuments) => {
          if (!active || user?.id !== userId) return;
          await saveResumes(syncedDocuments.syncedDocuments);
          await clearResumeDeletions(
            userId,
            syncedDocuments.tombstones.map((deletion) => deletion.resumeId)
          );
          if (!active || user?.id !== userId) return;
          replaceResumes(syncedDocuments.syncedDocuments);
          lastSyncedSignature.current = signatureFor(
            syncedDocuments.syncedDocuments
          );
          setStatus("synced");
          setError(null);
        })
        .catch((syncError: unknown) => {
          if (!active) return;
          setStatus("error");
          setError(
            syncError instanceof Error
              ? syncError.message
              : "Cloud sync failed. Your browser-local drafts are still available."
          );
        });
    }, 900);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [allResumes, client, replaceResumes, retryCount, user, workspaceReady]);

  const retrySync = useCallback(() => {
    lastSyncedSignature.current = null;
    setRetryCount((count) => count + 1);
  }, []);

  const value = useMemo(
    () => ({
      client,
      configurationError,
      user,
      status,
      error,
      retrySync,
    }),
    [client, configurationError, error, retrySync, status, user]
  );

  if (!workspaceReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-zinc-950">
        Preparing your private workspace…
      </main>
    );
  }

  return (
    <CloudWorkspaceContext.Provider value={value}>
      {children}
    </CloudWorkspaceContext.Provider>
  );
}

export function useCloudWorkspace(): CloudWorkspaceValue {
  const context = useContext(CloudWorkspaceContext);
  if (!context) {
    throw new Error("useCloudWorkspace must be used inside CloudWorkspaceProvider.");
  }
  return context;
}
