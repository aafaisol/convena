"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Check, ChevronDown, Clock, Database, Fingerprint, KeyRound, ListChecks, Lock, LogIn, Laptop, MonitorSmartphone, MoreVertical, ShieldAlert, ShieldCheck, Smartphone, SquareArrowOutUpRight, TriangleAlert, Users, LogOut, Layers, type LucideIcon } from "lucide-react";

import { revokeOtherSessions, revokeSession, saveSecuritySettings } from "@/app/actions/admin-security";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { Switch } from "@/components/dashboard/switch";
import { ACTIVITY, ADMIN_ACCOUNT_STATS, LOGIN_LIMITS, PASSWORD_RULES, SAVED_SECURITY, SESSION_TIMEOUTS, SESSIONS, type ActivityKind, type AdminSession, type SecuritySettings } from "@/lib/admin-security-data";
import { cn } from "@/lib/utils";
import { validateSecurity } from "@/lib/validation/admin-security";
import type { FieldErrors } from "@/lib/validation/organizer";

import { ConfirmDialog } from "./confirm-dialog";

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";
const box = "rounded-xl border bg-white text-sm text-[#14122B] outline-none transition-shadow";
const boxOk = "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";
const boxBad = "border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/25";
const outlineBtn = "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border bg-white px-4 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50";
const smallBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-white px-4 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50";
const primaryBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgba(106,18,184,0.7)] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const ACTIVITY_STYLE: Record<ActivityKind, { Icon: LucideIcon; tile: string }> = {
  login: { Icon: LogIn, tile: "bg-[#E4F7EE] text-[#0B7A3B]" },
  twofactor: { Icon: ShieldCheck, tile: "bg-[#F1EAFE] text-[#6A12B8]" },
  password: { Icon: KeyRound, tile: "bg-[#F1EAFE] text-[#6A12B8]" },
  failed: { Icon: TriangleAlert, tile: "bg-[#FFF1D6] text-[#B86E00]" },
};

type Level = { label: "Strong" | "Fair" | "Weak"; cls: string };
/** How well protected the platform is, from the settings that are in effect (the saved ones, not unsaved edits). */
function levelOf(s: SecuritySettings): Level {
  const on = [s.twoFactor, s.strongPasswords, s.activityAlerts, s.dataEncryption].filter(Boolean).length;
  if (on === 4) return { label: "Strong", cls: "bg-[#D3F2E2] text-[#0B7A3B]" };
  if (on >= 2) return { label: "Fair", cls: "bg-[#FFF1D6] text-[#9A5B00]" };
  return { label: "Weak", cls: "bg-[#FFE3E1] text-[#B42318]" };
}

function Stats({ level, sessions }: { level: Level; sessions: number }) {
  const { admins, withTwoFactor } = ADMIN_ACCOUNT_STATS;
  const items: { label: string; node: ReactNode; Icon: LucideIcon; blob: string }[] = [
    {
      label: "Security Status",
      node: (
        <span className={cn("mt-0.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-extrabold", level.cls)}>
          <ShieldCheck className="size-4" aria-hidden /> {level.label}
        </span>
      ),
      Icon: Lock,
      blob: "text-[#F1EAFE]",
    },
    { label: "Admin Accounts", node: <span className="text-2xl font-extrabold tracking-tight">{admins}</span>, Icon: Users, blob: "text-[#FFF1D6]" },
    { label: "2FA Enabled", node: <span className="text-2xl font-extrabold tracking-tight">{withTwoFactor} ({((withTwoFactor / admins) * 100).toFixed(1)}%)</span>, Icon: KeyRound, blob: "text-[#FFF1D6]" },
    { label: "Active Sessions", node: <span className="text-2xl font-extrabold tracking-tight">{sessions}</span>, Icon: Layers, blob: "text-[#FFF1D6]" },
  ];
  return (
    <section aria-label="Security summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 min-[1700px]:grid-cols-4">
      {items.map(({ label, node, Icon, blob }) => (
        <article key={label} className={cn(card, "relative overflow-hidden p-4")}>
          <svg aria-hidden viewBox="0 0 120 90" className={cn("pointer-events-none absolute -right-2 -bottom-2 w-24", blob)}>
            <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
          </svg>
          <div className="relative flex items-center gap-3">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#F1EAFE] text-[#6A12B8]">
              <Icon className="size-6" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#14122B]">{label}</h3>
              <p className="text-[#14122B]">{node}</p>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}

function Row({ id, Icon, title, description, children, focusKey }: { id: string; Icon: LucideIcon; title: string; description: string; children: ReactNode; focusKey?: string }) {
  return (
    <div data-focus={focusKey} className="flex flex-wrap items-center gap-3 py-3">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
        <Icon className="size-5" strokeWidth={1.75} />
      </span>
      <div className="min-w-[10rem] flex-1">
        <p id={`${id}-label`} className="text-sm font-bold text-[#14122B]">
          {title}
        </p>
        <p id={`${id}-desc`} className="text-xs text-[#5B5B70]">
          {description}
        </p>
      </div>
      {children}
    </div>
  );
}

function Select({ id, labelledBy, value, onChange, options }: { id: string; labelledBy: string; value: string; onChange: (v: string) => void; options: readonly { value: string; label: string }[] }) {
  return (
    <div className={cn(box, boxOk, "relative flex w-40 items-center")}>
      <select id={id} aria-labelledby={labelledBy} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full min-w-0 cursor-pointer appearance-none rounded-xl bg-transparent pr-9 pl-3.5 outline-none">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" aria-hidden />
    </div>
  );
}

type Confirm = { kind: "twoFactor" } | { kind: "encryption" } | { kind: "logoutOthers" } | { kind: "session"; session: AdminSession } | null;

const SHOWN = 3;

export function AdminSecuritySettings() {
  const [saved, setSaved] = useState<SecuritySettings>(SAVED_SECURITY);
  const [v, setV] = useState<SecuritySettings>(SAVED_SECURITY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [sessions, setSessions] = useState<AdminSession[]>(SESSIONS);
  const [showAll, setShowAll] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [logNote, setLogNote] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const level = levelOf(saved);

  function set<K extends keyof SecuritySettings>(key: K, value: SecuritySettings[K]) {
    setV((p) => ({ ...p, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
    setNotice(null);
  }

  function save() {
    const found = validateSecurity(v);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(first === "allowedIps" ? "sec-allowedIps" : `sec-${first}`)?.focus();
      return;
    }
    start(async () => {
      const result = await saveSecuritySettings(v);
      if (result.ok) {
        setSaved(v);
        setNotice("Your changes have been saved.");
      } else setErrors(result.errors);
    });
  }

  const visible = showAll ? sessions : sessions.slice(0, SHOWN);
  const others = sessions.filter((s) => !s.current).length;

  const confirmCopy: Record<string, { title: string; label: string; body: string }> = {
    twoFactor: { title: "Turn off two-factor authentication?", label: "Turn off", body: "Admin accounts will only be protected by a password. Anyone who gets hold of a password can sign in." },
    encryption: { title: "Turn off data encryption?", label: "Turn off", body: "Sensitive data would no longer be encrypted. Only do this if you are sure." },
    logoutOthers: { title: "Log out all other sessions?", label: "Log out", body: `${others} other session${others === 1 ? "" : "s"} will be signed out. You stay signed in on this device.` },
    session: { title: "Log out this session?", label: "Log out", body: "That device will be signed out and will need to sign in again." },
  };

  return (
    <div className="space-y-5">
      <Stats level={level} sessions={sessions.length} />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        className="space-y-5"
      >
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[1700px]:grid-cols-2 min-[1700px]:items-start">
          <div className="space-y-5">
            <section aria-labelledby="sa-title" className={cn(card, "p-5")}>
              <h3 id="sa-title" className="text-xl font-extrabold text-[#14122B]">
                Authentication &amp; Access
              </h3>
              <p className="mb-2 text-sm text-[#5B5B70]">Configure how users and admins access the platform.</p>
              <div className="divide-y divide-[#EFE8FA]">
                <Row id="sa-2fa" Icon={Lock} title="Two-Factor Authentication (2FA)" description="Add an extra layer of security to admin accounts.">
                  <Switch checked={v.twoFactor} onChange={(on) => (on ? set("twoFactor", true) : setConfirm({ kind: "twoFactor" }))} labelledBy="sa-2fa-label" describedBy="sa-2fa-desc" />
                </Row>
                <Row id="sa-pw" Icon={Fingerprint} title="Enforce Strong Passwords" description="Require a minimum password strength for all accounts.">
                  <Switch checked={v.strongPasswords} onChange={(on) => set("strongPasswords", on)} labelledBy="sa-pw-label" describedBy="sa-pw-desc" />
                </Row>
                <Row id="sa-timeout" Icon={Clock} title="Session Timeout" description="Automatically log out inactive users.">
                  <Select id="sec-sessionTimeout" labelledBy="sa-timeout-label" value={v.sessionTimeout} onChange={(x) => set("sessionTimeout", x as SecuritySettings["sessionTimeout"])} options={SESSION_TIMEOUTS} />
                </Row>
                <Row id="sa-limit" Icon={LogIn} title="Login Attempt Limit" description="Limit failed login attempts before temporary lockout.">
                  <Select id="sec-loginLimit" labelledBy="sa-limit-label" value={v.loginLimit} onChange={(x) => set("loginLimit", x as SecuritySettings["loginLimit"])} options={LOGIN_LIMITS} />
                </Row>
              </div>
            </section>

            <section aria-labelledby="pp-title" className={cn(card, "p-5")}>
              <h3 id="pp-title" className="text-xl font-extrabold text-[#14122B]">
                Password Policy
              </h3>
              <p className="mb-3 text-sm text-[#5B5B70]">Set password rules for all platform users.</p>
              <ul className="flex flex-wrap gap-2">
                {PASSWORD_RULES.map((rule) => (
                  <li key={rule} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold", v.strongPasswords ? "bg-[#E4F7EE] text-[#0B7A3B]" : "bg-[#F1EDF7] text-[#5B5B70]")}>
                    <Check className="size-3.5" aria-hidden /> {rule}
                  </li>
                ))}
              </ul>
              {!v.strongPasswords && <p className="mt-3 text-xs text-[#9A5B00]">These rules aren&rsquo;t enforced while &ldquo;Enforce Strong Passwords&rdquo; is off.</p>}
            </section>

            <section aria-labelledby="as-title" className={cn(card, "p-5")}>
              <h3 id="as-title" className="text-xl font-extrabold text-[#14122B]">
                Additional Security
              </h3>
              <p className="mb-2 text-sm text-[#5B5B70]">Enable extra protections to keep your platform and data safe.</p>
              <div className="divide-y divide-[#EFE8FA]">
                <Row id="as-ip" Icon={MonitorSmartphone} title="IP Whitelisting" description="Allow access only from selected IP addresses.">
                  <Switch checked={v.ipWhitelisting} onChange={(on) => set("ipWhitelisting", on)} labelledBy="as-ip-label" describedBy="as-ip-desc" />
                </Row>
                {v.ipWhitelisting && (
                  <div className="py-3">
                    <label htmlFor="sec-allowedIps" className="mb-1.5 block text-sm font-bold text-[#14122B]">
                      Allowed IP addresses
                    </label>
                    <div className={cn(box, errors.allowedIps ? boxBad : boxOk)}>
                      <textarea
                        id="sec-allowedIps"
                        rows={4}
                        value={v.allowedIps}
                        onChange={(e) => set("allowedIps", e.target.value)}
                        aria-invalid={errors.allowedIps ? true : undefined}
                        aria-describedby={errors.allowedIps ? "sec-allowedIps-error" : "sec-allowedIps-hint"}
                        placeholder={"102.89.31.24\n197.210.0.0/16"}
                        className="w-full resize-y rounded-xl bg-transparent px-3.5 py-2.5 font-mono text-sm outline-none"
                      />
                    </div>
                    {errors.allowedIps ? (
                      <p id="sec-allowedIps-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                        {errors.allowedIps}
                      </p>
                    ) : (
                      <p id="sec-allowedIps-hint" className="mt-1.5 text-xs text-[#5B5B70]">
                        One IPv4 address or range per line. Include your own, or you&rsquo;ll be locked out of the admin portal.
                      </p>
                    )}
                  </div>
                )}
                <Row id="as-alerts" Icon={ShieldAlert} title="Activity Alerts" description="Get notified of suspicious or unusual account activity.">
                  <Switch checked={v.activityAlerts} onChange={(on) => set("activityAlerts", on)} labelledBy="as-alerts-label" describedBy="as-alerts-desc" />
                </Row>
                <Row id="as-enc" Icon={Database} title="Data Encryption" description="Ensure sensitive data is encrypted and secure.">
                  <Switch checked={v.dataEncryption} onChange={(on) => (on ? set("dataEncryption", true) : setConfirm({ kind: "encryption" }))} labelledBy="as-enc-label" describedBy="as-enc-desc" />
                </Row>
              </div>
            </section>
          </div>

          <div className="space-y-5">
            <section aria-labelledby="ses-title" className={cn(card, "p-5")}>
              <div className="flex items-start gap-3">
                <Laptop className="mt-1 size-6 shrink-0 text-[#14122B]" strokeWidth={1.75} aria-hidden />
                <div>
                  <h3 id="ses-title" className="text-xl font-extrabold text-[#14122B]">
                    Active Sessions
                  </h3>
                  <p className="mb-3 text-sm text-[#5B5B70]">Manage devices currently signed in to admin accounts.</p>
                </div>
              </div>
              <ul className="divide-y divide-[#EFE8FA] rounded-xl border border-[#EDE5FA] bg-[#FBF8FF]">
                {visible.map((s) => {
                  const Icon = s.device === "phone" ? Smartphone : Laptop;
                  return (
                    <li key={s.id} className="flex items-center gap-3 p-3">
                      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
                        <Icon className="size-5" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-[#14122B]">{s.name}</p>
                        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#5B5B70]">
                          {s.location} •{" "}
                          {s.current ? <span className="rounded-full bg-[#E4F7EE] px-2 py-0.5 font-bold text-[#0B7A3B]">Current Session</span> : <span>{s.seen}</span>}
                        </p>
                      </div>
                      <PopoverMenu
                        label={`Actions for ${s.name}, ${s.location}`}
                        triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                        trigger={<MoreVertical className="size-5" aria-hidden />}
                      >
                        {s.current ? (
                          <p className="px-3 py-2 text-xs text-[#5B5B70]">This is the device you&rsquo;re using now.</p>
                        ) : (
                          <button type="button" className={cn(menuItemClass, "text-[#B42318]")} onClick={() => setConfirm({ kind: "session", session: s })}>
                            Log out this session
                          </button>
                        )}
                      </PopoverMenu>
                    </li>
                  );
                })}
              </ul>
              {sessions.length > SHOWN && (
                <button type="button" aria-expanded={showAll} onClick={() => setShowAll((x) => !x)} className="mt-2 text-sm font-bold text-[#6A12B8] underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                  {showAll ? "Show fewer" : `Show all ${sessions.length} sessions`}
                </button>
              )}
              <button type="button" disabled={others === 0} onClick={() => setConfirm({ kind: "logoutOthers" })} className={cn(outlineBtn, "mt-3 border-[#6A12B8] text-[#6A12B8] hover:bg-[#F6F1FD]")}>
                <LogOut className="size-4" aria-hidden /> Log Out All Other Sessions
              </button>
              <p role="status" className="mt-2 min-h-5 text-sm font-medium text-[#0B7A3B]">
                {sessionNotice}
              </p>
            </section>

            <section aria-labelledby="log-title" className={cn(card, "p-5")}>
              <div className="flex items-start gap-3">
                <ListChecks className="mt-1 size-6 shrink-0 text-[#14122B]" strokeWidth={1.75} aria-hidden />
                <div>
                  <h3 id="log-title" className="text-xl font-extrabold text-[#14122B]">
                    Security Activity Log
                  </h3>
                  <p className="mb-3 text-sm text-[#5B5B70]">A record of important security activities on the platform.</p>
                </div>
              </div>
              <ul className="divide-y divide-[#EFE8FA]">
                {ACTIVITY.map((a) => {
                  const { Icon, tile } = ACTIVITY_STYLE[a.kind];
                  return (
                    <li key={a.id} className="flex items-center gap-3 py-3">
                      <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tile)}>
                        <Icon className="size-5" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-[#14122B]">{a.title}</p>
                        <p className="text-xs text-[#5B5B70]">{a.detail}</p>
                      </div>
                      <p className="shrink-0 text-right text-xs text-[#4A4862]">{a.when}</p>
                    </li>
                  );
                })}
              </ul>
              <button type="button" onClick={() => setLogNote(true)} className={cn(outlineBtn, "mt-3 border-[#6A12B8] text-[#6A12B8] hover:bg-[#F6F1FD]")}>
                <SquareArrowOutUpRight className="size-4" aria-hidden /> View Full Activity Log
              </button>
              {logNote && (
                <p role="status" className="mt-2 text-sm text-[#5B5B70]">
                  The full activity log isn&rsquo;t built yet.
                </p>
              )}
            </section>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#EFE8FA] pt-5">
          <p role="status" className="mr-auto text-sm font-medium text-[#0B7A3B]">
            {notice}
          </p>
          <button
            type="button"
            disabled={!dirty || pending}
            onClick={() => {
              setV(saved);
              setErrors({});
              setNotice(null);
            }}
            className={cn(smallBtn, "border-[#D9C9F5] text-[#6A12B8]")}
          >
            Discard Changes
          </button>
          <button type="submit" disabled={!dirty || pending} className={primaryBtn}>
            <Check className="size-4" aria-hidden /> {pending ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm ? confirmCopy[confirm.kind].title : ""}
        confirmLabel={confirm ? confirmCopy[confirm.kind].label : "Confirm"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === "twoFactor") set("twoFactor", false);
          else if (confirm.kind === "encryption") set("dataEncryption", false);
          else if (confirm.kind === "logoutOthers") {
            setSessions((all) => all.filter((s) => s.current));
            setShowAll(false);
            setSessionNotice("Logged out all other sessions.");
            void revokeOtherSessions();
          } else {
            const target = confirm.session;
            setSessions((all) => all.filter((s) => s.id !== target.id));
            setSessionNotice(`Logged out ${target.name} (${target.location}).`);
            void revokeSession({ id: target.id });
          }
          setConfirm(null);
        }}
      >
        <p>{confirm ? confirmCopy[confirm.kind].body : ""}</p>
        {confirm && (confirm.kind === "twoFactor" || confirm.kind === "encryption") && <p className="mt-2 font-medium">The change only applies once you press Save Changes.</p>}
      </ConfirmDialog>
    </div>
  );
}
