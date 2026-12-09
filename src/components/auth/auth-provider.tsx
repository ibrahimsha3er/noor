"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getSupabaseBrowser, supabaseConfigured } from "@/lib/supabase";
import { SYNC_META_KEY, isSettingKey, isSyncTriggerKey, readSyncMeta, syncApplying, syncNow, writeSyncMeta } from "@/lib/sync";

export type AccountUser = { id: string; email: string | null; name: string | null; avatarUrl: string | null };

export type AuthIssue = "expired-link" | "rate-limit" | "invalid-email" | "send-failed";

type SignInResult = { ok: boolean; error?: string; issue?: AuthIssue };

// A magic link that has expired or was already used comes back in the URL
// fragment (implicit flow). Read it before the Supabase client consumes the
// fragment, so the account page can say what actually happened instead of
// silently showing the sign-in form again.
const initialLinkIssue: AuthIssue | null = (() => {
  if (typeof window === "undefined") return null;
  const raw = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : window.location.search.slice(1);
  const params = new URLSearchParams(raw);
  const code = params.get("error_code") ?? params.get("error");
  if (!code) return null;
  const description = params.get("error_description") ?? "";
  return code === "otp_expired" || /expired/i.test(description) ? "expired-link" : "send-failed";
})();

type AuthContextValue = {
  ready: boolean;
  configured: boolean;
  googleEnabled: boolean;
  user: AccountUser | null;
  syncing: boolean;
  lastSyncAt: number | null;
  lastError: string | null;
  linkIssue: AuthIssue | null;
  sync: () => Promise<void>;
  signInWithGoogle: () => Promise<SignInResult>;
  signInWithEmail: (email: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toAccountUser(user: User): AccountUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name = (meta.full_name ?? meta.name ?? null) as string | null;
  const avatarUrl = (meta.avatar_url ?? meta.picture ?? null) as string | null;
  return { id: user.id, email: user.email ?? null, name, avatarUrl };
}

export function AuthProvider({ lang, children }: { lang: string; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [linkIssue] = useState<AuthIssue | null>(initialLinkIssue);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [meta, setMeta] = useState<{ lastSyncAt: number | null; lastError: string | null }>({ lastSyncAt: null, lastError: null });
  // Only offer Google when the project actually has the provider switched on,
  // so the button is never decorative.
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const userIdRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const configured = supabaseConfigured();

  useEffect(() => {
    if (!initialLinkIssue) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);

  const runSync = useCallback(async () => {
    const id = userIdRef.current;
    if (!id) return;
    setSyncing(true);
    const result = await syncNow(id);
    const next = readSyncMeta();
    setMeta({ lastSyncAt: next.lastSyncAt, lastError: result.ok ? null : (result.error ?? "sync-failed") });
    setSyncing(false);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setReady(true);
      return;
    }
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const sessionUser = data.session?.user ?? null;
        userIdRef.current = sessionUser?.id ?? null;
        setUser(sessionUser ? toAccountUser(sessionUser) : null);
        const stored = readSyncMeta();
        setMeta({ lastSyncAt: stored.lastSyncAt, lastError: stored.lastError });
        setReady(true);
        if (sessionUser) void runSync();
      })
      .catch(() => {
        if (active) setReady(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sessionUser = session?.user ?? null;
      const changed = (sessionUser?.id ?? null) !== userIdRef.current;
      userIdRef.current = sessionUser?.id ?? null;
      setUser(sessionUser ? toAccountUser(sessionUser) : null);
      if (sessionUser && changed) void runSync();
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [runSync]);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    let active = true;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { external?: Record<string, boolean> } | null) => {
        if (active && data?.external) setGoogleEnabled(Boolean(data.external.google));
      })
      .catch(() => {
        if (active) setGoogleEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Local writes schedule a debounced sync; writes that came from a pull are ignored.
  useEffect(() => {
    if (!configured) return;
    const onStorage = (event: Event) => {
      if (syncApplying()) return;
      const key = (event as CustomEvent<{ key?: string }>).detail?.key;
      if (!key || key === SYNC_META_KEY) return;
      if (isSettingKey(key)) writeSyncMeta({ settingsAt: Date.now() });
      if (!userIdRef.current || !isSyncTriggerKey(key)) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void runSync(), 1500);
    };
    const onOnline = () => void runSync();
    window.addEventListener("noor:storage", onStorage);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("noor:storage", onStorage);
      window.removeEventListener("online", onOnline);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [configured, runSync]);

  const signInWithGoogle = useCallback(async (): Promise<SignInResult> => {
    const supabase = getSupabaseBrowser();
    if (!supabase) return { ok: false, error: "not-configured" };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/${lang}/account` },
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  }, [lang]);

  const signInWithEmail = useCallback(
    async (email: string): Promise<SignInResult> => {
      const supabase = getSupabaseBrowser();
      if (!supabase) return { ok: false, error: "not-configured" };
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/${lang}/account` },
      });
      if (!error) return { ok: true };
      const message = error.message.toLowerCase();
      const issue: AuthIssue = message.includes("rate limit")
        ? "rate-limit"
        : message.includes("email") && message.includes("invalid")
          ? "invalid-email"
          : "send-failed";
      return { ok: false, error: error.message, issue };
    },
    [lang],
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowser();
    userIdRef.current = null;
    setUser(null);
    if (supabase) await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      configured,
      googleEnabled,
      user,
      syncing,
      lastSyncAt: meta.lastSyncAt,
      lastError: meta.lastError,
      linkIssue,
      sync: runSync,
      signInWithGoogle,
      signInWithEmail,
      signOut,
    }),
    [ready, configured, googleEnabled, user, syncing, meta.lastSyncAt, meta.lastError, linkIssue, runSync, signInWithGoogle, signInWithEmail, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
