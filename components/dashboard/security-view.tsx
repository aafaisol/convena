"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Bell, CheckCircle2, CircleCheck, Download, Laptop, Lock, MoreVertical, QrCode, ShieldCheck, Smartphone, Trash2, type LucideIcon } from "lucide-react";

import {
  changePassword,
  deleteAccount,
  requestDataExport,
  setLoginAlerts,
  setTwoFactor,
  signOutSession,
} from "@/app/actions/security";
import { formatClock, formatShortDate, loginSessions, securityDefaults, type LoginSession } from "@/lib/dashboard-data";
import { passwordRules } from "@/lib/validation/organizer";
import { changePasswordSchema, DELETE_PHRASE } from "@/lib/validation/security";
import { cn } from "@/lib/utils";

import { menuItemClass, PopoverMenu } from "./popover-menu";
import { Switch } from "./switch";

const card = "rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5";
const iconTile = "grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#14122B]";
const outlineBtn =
  "h-11 shrink-0 rounded-xl border px-5 text-sm font-bold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60";
const purpleOutline = `${outlineBtn} border-[#6D28F2] bg-white text-[#5B1FD1] hover:bg-[#F1EAFE]`;
const field = "h-11 w-full rounded-xl border bg-white px-3 text-sm font-medium text-[#14122B] outline-none focus:ring-2";
const ok = "border-[#E4DAF6] focus:border-[#6D28F2] focus:ring-[#6D28F2]/25";
const bad = "border-[#B42318] focus:ring-[#B42318]/25";

function Row({ Icon, titleId, title, description, children, className }: { Icon: LucideIcon; titleId: string; title: string; description: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3", className)}>
      <span className={iconTile}>
        <Icon className="size-6" strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <h3 id={titleId} className="text-lg font-extrabold leading-tight text-[#14122B]">
          {title}
        </h3>
        <p id={`${titleId}-desc`} className="mt-0.5 text-sm text-[#5B5B70]">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 flex items-start gap-2 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {children}
    </p>
  );
}

function ErrorText({ id, children }: { id: string; children?: string }) {
  return children ? (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
      {children}
    </p>
  ) : null;
}

/* ---------- Password ---------- */

function PasswordCard() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const button = useRef<HTMLButtonElement>(null);
  const order = ["current", "next", "confirm"] as const;

  function close() {
    setOpen(false);
    setValues({ current: "", next: "", confirm: "" });
    setErrors({});
    button.current?.focus();
  }

  function focusFirst(errs: Record<string, string>) {
    const first = order.find((k) => errs[k]);
    if (first) document.getElementById(`pw-${first}`)?.focus();
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      focusFirst(next);
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await changePassword(parsed.data);
      if (!result.ok) {
        setErrors(result.errors);
        focusFirst(result.errors);
        return;
      }
      setOpen(false);
      setValues({ current: "", next: "", confirm: "" });
      setNotice("Your password has been changed.");
      button.current?.focus();
    });
  }

  const inputs: { key: (typeof order)[number]; label: string; autoComplete: string }[] = [
    { key: "current", label: "Current password", autoComplete: "current-password" },
    { key: "next", label: "New password", autoComplete: "new-password" },
    { key: "confirm", label: "Confirm new password", autoComplete: "new-password" },
  ];

  return (
    <section aria-labelledby="pw-title" className={card}>
      <Row Icon={Lock} titleId="pw-title" title="Password" description="Update your password regularly to keep your account secure.">
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="pw-form"
          onClick={() => {
            setNotice(null);
            setOpen((v) => !v);
          }}
          className={purpleOutline}
        >
          Change Password
        </button>
      </Row>
      <div role="status" aria-live="polite">{notice && <Notice>{notice}</Notice>}</div>
      <form id="pw-form" hidden={!open} onSubmit={onSubmit} noValidate className="mt-4 space-y-4 border-t border-[#EFE8FA] pt-4">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
          {inputs.map(({ key, label, autoComplete }) => (
            <div key={key}>
              <label htmlFor={`pw-${key}`} className="mb-1.5 block text-sm font-bold text-[#14122B]">
                {label}
              </label>
              <input
                id={`pw-${key}`}
                type="password"
                autoComplete={autoComplete}
                value={values[key]}
                disabled={pending}
                aria-invalid={errors[key] ? true : undefined}
                aria-describedby={errors[key] ? `pw-${key}-error` : key === "next" ? "pw-rules" : undefined}
                onChange={(e) => {
                  setValues((v) => ({ ...v, [key]: e.target.value }));
                  setErrors((p) => ({ ...p, [key]: "" }));
                }}
                className={cn(field, errors[key] ? bad : ok)}
              />
              <ErrorText id={`pw-${key}-error`}>{errors[key]}</ErrorText>
            </div>
          ))}
        </div>
        <ul id="pw-rules" className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#5B5B70]">
          {passwordRules.map((r) => {
            const met = r.test(values.next);
            return (
              <li key={r.id} className={cn("flex items-center gap-1.5", met && "font-bold text-[#0B7A3B]")}>
                <CircleCheck className={cn("size-3.5", met ? "text-[#12A150]" : "text-[#B9B2C9]")} aria-hidden />
                {r.label}
                <span className="sr-only">{met ? " (met)" : " (not met yet)"}</span>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={pending} onClick={close} className={`${outlineBtn} border-[#E4DAF6] bg-white text-[#14122B] hover:bg-[#F6F1FD]`}>
            Cancel
          </button>
          <button type="submit" disabled={pending} className="h-11 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-6 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-70">
            {pending ? "Updating…" : "Update Password"}
          </button>
        </div>
      </form>
    </section>
  );
}

/* ---------- Two-factor ---------- */

function TwoFactorCard() {
  const [enabled, setEnabled] = useState(securityDefaults.twoFactor);
  const [confirmOff, setConfirmOff] = useState(false);
  const [managing, setManaging] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function apply(next: boolean) {
    setMessage(null);
    startTransition(async () => {
      const result = await setTwoFactor(next);
      if (!result.ok) {
        setMessage({ tone: "error", text: result.message });
        return;
      }
      setEnabled(next);
      setConfirmOff(false);
      setManaging(false);
      setMessage({ tone: "ok", text: next ? "Two-factor authentication is on." : "Two-factor authentication is off." });
    });
  }

  return (
    <section aria-labelledby="tfa-title" className={card}>
      <Row Icon={Smartphone} titleId="tfa-title" title="Two-Factor Authentication (2FA)" description="Add an extra layer of security to your account.">
        <Switch
          checked={enabled || confirmOff}
          disabled={pending}
          labelledBy="tfa-title"
          describedBy="tfa-title-desc"
          onChange={(next) => (next ? apply(true) : setConfirmOff(true))}
        />
      </Row>

      {enabled && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-[#F1EAFE] p-3 sm:p-4">
          <QrCode className="size-9 shrink-0 text-[#14122B]" strokeWidth={1.5} aria-hidden />
          <div className="min-w-0 flex-1 basis-48">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#D3F2E2] px-2.5 py-0.5 text-sm font-bold text-[#0B7A3B]">
              <CircleCheck className="size-4" aria-hidden /> 2FA is enabled
            </p>
            <p className="mt-1 text-sm text-[#4A4862]">Your account is protected with an authenticator app.</p>
          </div>
          <button type="button" aria-expanded={managing} aria-controls="tfa-manage" onClick={() => setManaging((v) => !v)} className={purpleOutline}>
            Manage 2FA
          </button>
        </div>
      )}
      <div id="tfa-manage" hidden={!(enabled && managing)} className="mt-3 rounded-xl border border-[#E4DAF6] p-4 text-sm text-[#4A4862]">
        <p>Sign-ins ask for a code from your authenticator app. If you lose access to the app, you won&rsquo;t be able to sign in until you recover your account.</p>
        <button type="button" onClick={() => setConfirmOff(true)} className="mt-3 font-bold text-[#B42318] underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-[#B42318]">
          Turn off 2FA
        </button>
      </div>

      {confirmOff && (
        <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFE3E1] px-4 py-3 text-sm text-[#7A1A12]">
          <p className="font-medium">Turn off two-factor authentication? Your account will be easier to break into.</p>
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => setConfirmOff(false)} className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#14122B] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              Keep it on
            </button>
            <button type="button" disabled={pending} onClick={() => apply(false)} className="rounded-lg bg-[#B42318] px-3 py-1.5 text-xs font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2 disabled:opacity-70">
              {pending ? "Turning off…" : "Turn off"}
            </button>
          </div>
        </div>
      )}
      <div role="status" aria-live="polite">
        {message && (message.tone === "ok" ? <Notice>{message.text}</Notice> : <p role="alert" className="mt-3 text-sm font-medium text-[#B42318]">{message.text}</p>)}
      </div>
    </section>
  );
}

/* ---------- Sessions ---------- */

function SessionsCard() {
  const [sessions, setSessions] = useState<LoginSession[]>(loginSessions);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function signOut(s: LoginSession) {
    setError(null);
    startTransition(async () => {
      const result = await signOutSession(s.id);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSessions((prev) => prev.filter((x) => x.id !== s.id));
      setNotice(`Signed out ${s.device} · ${s.browser}.`);
    });
  }

  return (
    <section aria-labelledby="sess-title" className={card}>
      <Row Icon={Laptop} titleId="sess-title" title="Login Sessions" description="See where you're logged in and manage active sessions." />
      <ul className="mt-4 divide-y divide-[#EFE8FA] rounded-xl border border-[#EFE8FA]">
        {sessions.map((s) => {
          const Icon = s.kind === "phone" ? Smartphone : Laptop;
          return (
            <li key={s.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#14122B]">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-[#14122B]">
                  {s.device} <span aria-hidden>&bull;</span> {s.browser}
                </p>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#4A4862]">
                  <span>{s.location}</span>
                  <span aria-hidden>&bull;</span>
                  {s.lastActive ? (
                    <span>
                      {formatShortDate(s.lastActive)}, {formatClock(s.lastActive)}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#D3F2E2] px-2 py-0.5 text-xs font-bold text-[#0B7A3B]">Active now</span>
                  )}
                </p>
                {s.current && <span className="mt-1.5 inline-block rounded-full bg-[#F1EAFE] px-2.5 py-0.5 text-xs font-bold text-[#5B1FD1] sm:hidden">This Device</span>}
              </div>
              {s.current && <span className="hidden shrink-0 rounded-full bg-[#F1EAFE] px-3 py-1 text-xs font-bold text-[#5B1FD1] sm:inline">This Device</span>}
              <PopoverMenu
                label={`Actions for ${s.device} ${s.browser} session`}
                triggerClassName="grid size-9 shrink-0 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                trigger={<MoreVertical className="size-[18px]" aria-hidden />}
              >
                {s.current ? (
                  <p className="max-w-52 px-3 py-2 text-xs text-[#5B5B70]">This is the device you&rsquo;re using. Use Log out in the account menu to sign out here.</p>
                ) : (
                  <button type="button" onClick={() => signOut(s)} className={cn(menuItemClass, "text-[#B42318]")}>
                    <Trash2 className="size-4" aria-hidden /> Sign out this session
                  </button>
                )}
              </PopoverMenu>
            </li>
          );
        })}
      </ul>
      <div role="status" aria-live="polite">{notice && <Notice>{notice}</Notice>}</div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-[#B42318]">{error}</p>}
    </section>
  );
}

/* ---------- Login alerts ---------- */

function LoginAlertsCard() {
  const [enabled, setEnabled] = useState(securityDefaults.loginAlerts);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onChange(next: boolean) {
    setError(null);
    setEnabled(next);
    startTransition(async () => {
      const result = await setLoginAlerts(next);
      if (!result.ok) {
        setEnabled(!next);
        setError(result.message);
      }
    });
  }

  return (
    <section aria-labelledby="alerts-title" className={card}>
      <Row Icon={Bell} titleId="alerts-title" title="Login Alerts" description="Get notified when there's a new sign-in to your account.">
        <Switch checked={enabled} disabled={pending} labelledBy="alerts-title" describedBy="alerts-title-desc" onChange={onChange} />
      </Row>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-[#B42318]">{error}</p>}
    </section>
  );
}

/* ---------- Account protection ---------- */

function AccountProtectionCard() {
  const [confirming, setConfirming] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const deleteButton = useRef<HTMLButtonElement>(null);

  function onDelete(event: React.FormEvent) {
    event.preventDefault();
    if (phrase !== DELETE_PHRASE) {
      setError(`Type ${DELETE_PHRASE} to confirm`);
      document.getElementById("delete-phrase")?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await deleteAccount(phrase);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setConfirming(false);
      setPhrase("");
      setNotice("Your deletion request has been received. We'll email you the next steps.");
      deleteButton.current?.focus();
    });
  }

  function onDownload() {
    setNotice(null);
    startTransition(async () => {
      const result = await requestDataExport();
      setNotice(result.ok ? "We'll email you a link to download your data when it's ready." : result.message);
    });
  }

  return (
    <section aria-labelledby="protect-title" className={card}>
      <Row Icon={ShieldCheck} titleId="protect-title" title="Account Protection" description="Additional actions to keep your account safe.">
        <div className="flex flex-wrap gap-3">
          <button
            ref={deleteButton}
            type="button"
            aria-expanded={confirming}
            aria-controls="delete-form"
            onClick={() => {
              setNotice(null);
              setConfirming((v) => !v);
            }}
            className={`${outlineBtn} inline-flex items-center gap-2 border-[#F2A9A3] bg-[#FFF5F4] text-[#B42318] hover:bg-[#FFE3E1]`}
          >
            <Trash2 className="size-4" aria-hidden /> Delete Account
          </button>
          <button type="button" disabled={pending} onClick={onDownload} className={`${outlineBtn} inline-flex items-center gap-2 border-[#E4DAF6] bg-white text-[#14122B] hover:bg-[#F6F1FD]`}>
            <Download className="size-4" aria-hidden /> Download My Data
          </button>
        </div>
      </Row>
      <div role="status" aria-live="polite">{notice && <Notice>{notice}</Notice>}</div>
      <form id="delete-form" hidden={!confirming} onSubmit={onDelete} noValidate className="mt-4 rounded-xl bg-[#FFE3E1] p-4 text-sm text-[#7A1A12]">
        <p className="font-bold">Delete your Convena account?</p>
        <p className="mt-1">This removes your organizer profile and can&rsquo;t be undone once it&rsquo;s processed. Type {DELETE_PHRASE} to confirm.</p>
        <label htmlFor="delete-phrase" className="sr-only">
          Type {DELETE_PHRASE} to confirm
        </label>
        <input
          id="delete-phrase"
          autoComplete="off"
          value={phrase}
          disabled={pending}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "delete-error" : undefined}
          onChange={(e) => {
            setPhrase(e.target.value);
            setError(null);
          }}
          className={cn(field, "mt-3 max-w-xs", error ? bad : "border-[#F2A9A3] focus:border-[#B42318] focus:ring-[#B42318]/25")}
        />
        <ErrorText id="delete-error">{error ?? undefined}</ErrorText>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setConfirming(false);
              setPhrase("");
              setError(null);
              deleteButton.current?.focus();
            }}
            className="h-10 rounded-xl bg-white px-4 text-sm font-bold text-[#14122B] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
          >
            Cancel
          </button>
          <button type="submit" disabled={pending} className="h-10 rounded-xl bg-[#B42318] px-4 text-sm font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#B42318] focus-visible:ring-offset-2 disabled:opacity-70">
            {pending ? "Deleting…" : "Delete my account"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function SecurityView() {
  return (
    <section aria-labelledby="section-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <ShieldCheck aria-hidden className="size-10 shrink-0 text-[#6A12B8]" strokeWidth={1.5} />
        <div>
          <h2 id="section-title" className="text-2xl font-extrabold text-[#14122B]">
            Security
          </h2>
          <p className="text-[#5B5B70]">Keep your account safe and secure.</p>
        </div>
      </div>
      <div className="mt-6 space-y-4">
        <PasswordCard />
        <TwoFactorCard />
        <SessionsCard />
        <LoginAlertsCard />
        <AccountProtectionCard />
      </div>
    </section>
  );
}
