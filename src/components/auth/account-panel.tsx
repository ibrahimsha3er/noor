"use client";

import { CloudOff, LogOut, Mail, RefreshCw, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth, type AuthIssue } from "@/components/auth/auth-provider";
import { getDict, type Locale } from "@/lib/i18n";
import { readBookmarks, readReadingDays, readReadingLog } from "@/lib/storage";

// Every new link invalidates the previous one, so stop people asking twice.
const RESEND_SECONDS = 60;

function formatStamp(value: number, lang: Locale): string {
  return new Date(value).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function AccountPanel({ lang }: { lang: Locale }) {
  const t = getDict(lang);
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [emailIssue, setEmailIssue] = useState<AuthIssue | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [googleError, setGoogleError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState({ favourites: 0, days: 0, surahs: 0 });

  useEffect(() => {
    const read = () =>
      setCounts({
        favourites: readBookmarks().length,
        days: readReadingDays().length,
        surahs: readReadingLog().length,
      });
    read();
    window.addEventListener("noor:storage", read);
    return () => window.removeEventListener("noor:storage", read);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const sendLink = async () => {
    if (!email.trim() || cooldown > 0) return;
    setBusy(true);
    setEmailIssue(null);
    const result = await auth.signInWithEmail(email.trim());
    setBusy(false);
    if (result.ok) {
      setEmailSent(true);
      setCooldown(RESEND_SECONDS);
    } else {
      setEmailSent(false);
      setEmailIssue(result.issue ?? "send-failed");
    }
  };

  const google = async () => {
    setBusy(true);
    setGoogleError(false);
    const result = await auth.signInWithGoogle();
    setBusy(false);
    if (!result.ok) setGoogleError(true);
  };

  const stats = [
    { label: t["account.statFavourites"], value: counts.favourites },
    { label: t["account.statDays"], value: counts.days },
    { label: t["account.statSurahs"], value: counts.surahs },
  ];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <section className="rounded-3xl border border-border bg-surface p-6">
        {!auth.configured ? (
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-surface-2 text-muted">
              <CloudOff className="h-4.5 w-4.5" strokeWidth={1.8} />
            </span>
            <div>
              <h2 className="text-sm font-semibold">{t["account.offTitle"]}</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{t["account.offBody"]}</p>
            </div>
          </div>
        ) : auth.user ? (
          <div>
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-2xl bg-primary/10 text-primary">
                {auth.user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={auth.user.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <UserRound className="h-5 w-5" strokeWidth={1.8} />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{auth.user.name ?? auth.user.email ?? t["account.signedIn"]}</p>
                {auth.user.email && <p className="truncate text-[12px] text-muted">{auth.user.email}</p>}
              </div>
            </div>

            <p className="mt-4 text-[12px] text-muted">
              {t["account.lastSync"]}:{" "}
              <span dir="ltr" style={{ unicodeBidi: "isolate" }} className="tabular-nums">
                {auth.lastSyncAt ? formatStamp(auth.lastSyncAt, lang) : t["account.neverSynced"]}
              </span>
            </p>
            {auth.lastError && <p className="mt-2 text-[12px] leading-relaxed text-gold">{t["account.syncFailed"]}</p>}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void auth.sync()}
                disabled={auth.syncing}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity disabled:opacity-60"
              >
                <RefreshCw className={auth.syncing ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"} strokeWidth={2} />
                {auth.syncing ? t["account.syncing"] : t["account.syncNow"]}
              </button>
              <button
                type="button"
                onClick={() => void auth.signOut()}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-muted transition-colors hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
                {t["account.signOut"]}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h2 className="text-sm font-semibold">{t["account.localTitle"]}</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{t["account.localBody"]}</p>

            {auth.googleEnabled && (
            <button
              type="button"
              onClick={() => void google()}
              disabled={busy || !auth.ready}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border bg-surface-2 px-4 py-2.5 text-[13px] font-medium transition-colors hover:bg-surface disabled:opacity-60"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4">
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.8Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2a7 7 0 0 1-6.6-4.8H1.4v3.1A12 12 0 0 0 12 24Z"
                />
                <path fill="#FBBC05" d="M5.4 14.5a7.2 7.2 0 0 1 0-4.6V6.8H1.4a12 12 0 0 0 0 10.8l4-3.1Z" />
                <path
                  fill="#EA4335"
                  d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.8l4 3.1A7 7 0 0 1 12 4.8Z"
                />
              </svg>
              {t["account.google"]}
            </button>
            )}
            {googleError && <p className="mt-2 text-[12px] text-gold">{t["account.googleError"]}</p>}

            <div className="mt-5 border-t border-border pt-5">
              <label htmlFor="account-email" className="text-[12px] font-medium text-muted">
                {t["account.emailLabel"]}
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <div className="relative min-w-0 flex-1">
                  <Mail className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-muted" strokeWidth={1.8} />
                  <input
                    id="account-email"
                    type="email"
                    inputMode="email"
                    dir="ltr"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setEmailSent(false);
                      setEmailIssue(null);
                    }}
                    placeholder={t["account.emailPlaceholder"]}
                    className="w-full rounded-full border border-border bg-surface-2 py-2.5 pe-3 ps-9 text-[13px] outline-none focus:border-primary"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void sendLink()}
                  disabled={busy || !email.trim() || !auth.ready || cooldown > 0}
                  className="rounded-full bg-primary px-4 py-2.5 text-[12.5px] font-medium text-primary-foreground transition-opacity disabled:opacity-50"
                >
                  {t["account.emailButton"]}
                </button>
              </div>
              {auth.linkIssue === "expired-link" && !emailSent && (
                <p className="mt-2 text-[12px] leading-relaxed text-gold">{t["account.linkExpired"]}</p>
              )}
              {emailSent && <p className="mt-2 text-[12px] leading-relaxed text-primary">{t["account.emailSent"]}</p>}
              {cooldown > 0 && (
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  {t["account.emailCooldown"].replace("{seconds}", String(cooldown))}
                </p>
              )}
              {emailIssue && (
                <p className="mt-2 text-[12px] leading-relaxed text-gold">
                  {emailIssue === "rate-limit"
                    ? t["account.emailRateLimited"]
                    : emailIssue === "invalid-email"
                      ? t["account.emailInvalid"]
                      : t["account.emailError"]}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-border bg-surface p-6">
        <div className="grid grid-cols-3 gap-2">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl bg-surface-2 p-3">
              <p className="text-[11px] text-muted">{stat.label}</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-primary" dir="ltr">{stat.value.toLocaleString("en-US")}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-4 text-[12.5px] leading-relaxed">
          <div>
            <h2 className="text-sm font-semibold">{t["account.whatSyncs"]}</h2>
            <p className="mt-1 text-muted">{t["account.syncList"]}</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold">{t["account.staysLocal"]}</h2>
            <p className="mt-1 text-muted">{t["account.staysLocalList"]}</p>
          </div>
          <p className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-[12px] text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={1.8} />
            <span>
              {t["account.privacy"]}
              <br />
              {t["account.deleteNote"]}
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}
