"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Cloud,
  LoaderCircle,
  LogOut,
  RefreshCw,
  UserRoundPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCloudWorkspace } from "./cloud-workspace";

export function CloudAccountControls() {
  const {
    client,
    configurationError,
    user,
    status,
    error,
    retrySync,
  } = useCloudWorkspace();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [working, setWorking] = useState(false);

  const statusLabel = {
    checking: "Checking account",
    local: "Local drafts only",
    syncing: "Syncing resumes",
    synced: "Cloud sync is current",
    error: "Cloud sync needs attention",
    unconfigured: "Cloud setup required",
  }[status];

  const submitAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!client || !consent) return;
    setWorking(true);
    try {
      if (mode === "signUp") {
        const { data, error: signUpError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          toast.success("Check your email to confirm your account");
        } else {
          toast.success("Account created. Your drafts are syncing.");
        }
      } else {
        const { error: signInError } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        toast.success("Signed in. Your drafts are syncing.");
      }
    } catch (authError) {
      toast.error(
        authError instanceof Error ? authError.message : "Could not sign in."
      );
    } finally {
      setWorking(false);
    }
  };

  const resetPassword = async () => {
    if (!client || !email.trim()) {
      toast.error("Enter your account email first.");
      return;
    }
    setWorking(true);
    try {
      const { error: resetError } = await client.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: window.location.origin }
      );
      if (resetError) throw resetError;
      toast.success("If the account exists, a reset email is on its way.");
    } catch (resetError) {
      toast.error(
        resetError instanceof Error
          ? resetError.message
          : "Could not request a password reset."
      );
    } finally {
      setWorking(false);
    }
  };

  const signOut = async () => {
    if (!client) return;
    setWorking(true);
    try {
      const { error: signOutError } = await client.auth.signOut();
      if (signOutError) throw signOutError;
      toast.success("Signed out. Cloud-owned drafts are hidden on this device.");
    } catch (signOutError) {
      toast.error(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not sign out."
      );
    } finally {
      setWorking(false);
    }
  };

  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl border border-[#e3e9df] bg-white px-3 py-2 text-[10px] font-medium text-[#526957] hover:bg-[#f7f9f5] max-sm:h-9 max-sm:w-9 max-sm:justify-center max-sm:px-0 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800">
        <Cloud className="h-3.5 w-3.5 shrink-0 text-[#70946d]" />
        <span className="max-w-32 truncate max-sm:hidden">{user?.email ?? "Account"}</span>
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-[min(90vw,360px)] rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-xl dark:border-zinc-700 dark:bg-zinc-950">
        <div className="flex items-start gap-2">
          {status === "syncing" || status === "checking" ? (
            <LoaderCircle className="mt-0.5 h-4 w-4 animate-spin text-blue-500" />
          ) : status === "error" || configurationError ? (
            <AlertCircle className="mt-0.5 h-4 w-4 text-amber-500" />
          ) : (
            <Cloud className="mt-0.5 h-4 w-4 text-emerald-500" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
              {statusLabel}
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-zinc-500">
              {user
                ? `Signed in as ${user.email ?? "your account"}. This device keeps an offline copy.`
                : "Sign in to sync your drafts across devices."}
            </p>
          </div>
        </div>

        {configurationError && (
          <p role="alert" className="mt-3 rounded-md bg-amber-50 p-2 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {configurationError}
          </p>
        )}
        {!client && !configurationError && (
          <p className="mt-3 rounded-md bg-blue-50 p-2 text-[10px] leading-relaxed text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
            Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in
            the deployment environment, then restart the app. Local drafts
            remain available without cloud setup.
          </p>
        )}
        {error && !configurationError && (
          <p role="alert" className="mt-3 rounded-md bg-amber-50 p-2 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            {error}
          </p>
        )}

        {client && user && (
          <div className="mt-3 flex items-center justify-between gap-2">
            {status === "error" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 text-[10px]"
                disabled={working}
                onClick={retrySync}
              >
                <RefreshCw className="h-3 w-3" /> Retry sync
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto gap-1.5 text-[10px]"
              disabled={working}
              onClick={() => void signOut()}
            >
              <LogOut className="h-3 w-3" /> Sign out
            </Button>
          </div>
        )}

        {client && !user && (
          <form className="mt-4 grid gap-3" onSubmit={submitAuth}>
            <label className="grid gap-1">
              <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                Email
              </span>
              <Input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label className="grid gap-1">
              <span className="text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                Password
              </span>
              <Input
                type="password"
                autoComplete={mode === "signUp" ? "new-password" : "current-password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <label className="flex items-start gap-2 text-[10px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-0.5 accent-blue-600"
              />
              I consent to storing and syncing my resume drafts in my Supabase
              account. Drafts linked to another account on this device stay
              hidden.
            </label>
            <Button
              type="submit"
              size="sm"
              className="gap-2 text-xs"
              disabled={working || !consent}
            >
              {working ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <UserRoundPlus className="h-3.5 w-3.5" />
              )}
              {mode === "signUp" ? "Create account" : "Sign in"}
            </Button>
            <div className="flex justify-between gap-3 text-[10px]">
              <button
                type="button"
                className="text-blue-600 hover:underline dark:text-blue-400"
                onClick={() => setMode(mode === "signIn" ? "signUp" : "signIn")}
              >
                {mode === "signIn" ? "Create an account" : "Already registered? Sign in"}
              </button>
              {mode === "signIn" && (
                <button
                  type="button"
                  className="text-zinc-500 hover:underline"
                  disabled={working}
                  onClick={() => void resetPassword()}
                >
                  Forgot password?
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </details>
  );
}
