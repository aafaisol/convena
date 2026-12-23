"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { ArrowUp, Bell, Building2, CalendarCheck, CheckCircle2, ChevronDown, Clock, Coins, Copy, Download, Layers, MoreVertical, Pencil, Search, ShieldAlert, Wallet, XCircle } from "lucide-react";

import { savePayoutConfig, savePlatformBank, setOrganizerAccountStatus } from "@/app/actions/admin-payout-settings";
import { Pagination } from "@/components/dashboard/pagination";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { Switch } from "@/components/dashboard/switch";
import {
  ACCOUNT_STATUSES,
  NIGERIAN_BANKS,
  ORGANIZER_ACCOUNTS,
  PAYOUT_CONFIG,
  PAYOUT_METHODS,
  PAYOUT_SCHEDULES,
  PAYOUT_SETTINGS_STATS,
  PLATFORM_BANK,
  PROCESSING_TIMES,
  spaceAccountNumber,
  type AccountStatus,
  type OrganizerBankAccount,
  type PayoutConfig,
  type PlatformBank,
} from "@/lib/admin-payout-settings-data";
import { downloadCsv } from "@/lib/csv";
import { formatNaira, MOCK_TODAY } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";
import { validatePayoutConfig, validatePlatformBank } from "@/lib/validation/admin-payout-settings";
import type { FieldErrors } from "@/lib/validation/organizer";

import { ConfirmDialog } from "./confirm-dialog";

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";
const box = "rounded-xl border bg-white text-sm text-[#14122B] outline-none transition-shadow";
const boxOk = "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";
const boxBad = "border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/25";
const outlineBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-white px-4 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50";
const primaryBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgba(106,18,184,0.7)] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const fmtDay = (day: string) => dateFmt.format(new Date(`${day}T00:00:00Z`));

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/* ---------- Summary cards ---------- */

function Stats() {
  const s = PAYOUT_SETTINGS_STATS;
  const items = [
    { label: "Total Payouts", value: formatNaira(s.total), pill: "+32.4%", up: true, Icon: Wallet, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Organizer Earnings", value: formatNaira(s.organizerEarnings), pill: "+31.8%", up: true, Icon: Layers, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Platform Commissions", value: formatNaira(s.commissions), pill: "+38.1%", up: true, Icon: Coins, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Pending Payouts", value: formatNaira(s.pending), pill: `${s.pendingRequests} payout requests`, up: false, Icon: Clock, tile: "bg-[#FFF1D6] text-[#B86E00]", blob: "text-[#FFF1D6]", pillCls: "bg-[#FFF1D6] text-[#9A5B00]" },
  ];
  return (
    <section aria-label="Payout summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 min-[1700px]:grid-cols-4">
      {items.map(({ label, value, pill, up, Icon, tile, blob, pillCls }) => (
        <article key={label} className={cn(card, "relative overflow-hidden p-4")}>
          <svg aria-hidden viewBox="0 0 120 90" className={cn("pointer-events-none absolute -right-2 -bottom-2 w-24", blob)}>
            <path d="M120 0C70 6 40 30 28 90H120Z" fill="currentColor" />
          </svg>
          <div className="relative flex items-center gap-3">
            <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", tile)}>
              <Icon className="size-6" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#14122B]">{label}</h3>
              <p className="truncate text-2xl font-extrabold tracking-tight text-[#14122B]">{value}</p>
            </div>
          </div>
          <p className="relative mt-3 text-xs">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold", pillCls)}>
              {up && <ArrowUp className="size-3" aria-hidden />}
              {up && <span className="sr-only">Up </span>}
              {pill}
            </span>
          </p>
        </article>
      ))}
    </section>
  );
}

/* ---------- Shared bits ---------- */

function Field({ id, label, error, children, stacked = false }: { id: string; label: string; error?: string; children: ReactNode; stacked?: boolean }) {
  return (
    <div className={cn(!stacked && "sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center sm:gap-4")}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-[#14122B] sm:mb-0">
        {label}
      </label>
      <div className="min-w-0">
        {children}
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function Select({ id, value, onChange, error, icon, children }: { id: string; value: string; onChange: (v: string) => void; error?: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className={cn(box, error ? boxBad : boxOk, "relative flex items-center")}>
      {icon && <span aria-hidden className="pointer-events-none absolute left-3 text-[#6A12B8]">{icon}</span>}
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className={cn("h-11 w-full min-w-0 cursor-pointer appearance-none rounded-xl bg-transparent pr-9 outline-none", icon ? "pl-10" : "pl-3.5")}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" aria-hidden />
    </div>
  );
}

/* ---------- Payout configuration ---------- */

function ToggleRow({ id, Icon, title, description, checked, onChange, error }: { id: string; Icon: typeof Bell; title: string; description: string; checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p id={`${id}-label`} className="text-sm font-bold text-[#14122B]">
            {title}
          </p>
          <p id={`${id}-desc`} className="text-xs text-[#5B5B70]">
            {description}
          </p>
        </div>
        <Switch checked={checked} onChange={onChange} labelledBy={`${id}-label`} describedBy={error ? `${id}-error` : `${id}-desc`} />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 pl-[3.25rem] text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

function PayoutConfiguration() {
  const [saved, setSaved] = useState<PayoutConfig>(PAYOUT_CONFIG);
  const [v, setV] = useState<PayoutConfig>(PAYOUT_CONFIG);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);

  function set<K extends keyof PayoutConfig>(key: K, value: PayoutConfig[K]) {
    setV((prev) => {
      const next = { ...prev, [key]: value };
      // Auto-approving only makes sense while organizers can ask for payouts.
      if (key === "allowRequests" && value === false) next.autoApprove = false;
      return next;
    });
    setErrors((e) => ({ ...e, [key]: "" }));
    setNotice(null);
  }

  function save() {
    const found = validatePayoutConfig(v);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      document.getElementById(first === "minimumAmount" ? "pc-minimum" : `pc-${first}`)?.focus();
      return;
    }
    start(async () => {
      const result = await savePayoutConfig(v);
      if (result.ok) {
        setSaved(v);
        setNotice("Payout settings saved.");
      } else setErrors(result.errors);
    });
  }

  return (
    <section aria-labelledby="pc-title" className={cn(card, "p-5")}>
      <h3 id="pc-title" className="text-xl font-extrabold text-[#14122B]">
        Payout Configuration
      </h3>
      <p className="mb-5 text-sm text-[#5B5B70]">Set how and when organizers receive their earnings.</p>

      <div className="space-y-4">
        <Field id="pc-method" label="Payout Method" error={errors.method}>
          <Select id="pc-method" value={v.method} onChange={(x) => set("method", x as PayoutConfig["method"])} error={errors.method} icon={<Building2 className="size-4" />}>
            {PAYOUT_METHODS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="pc-schedule" label="Payout Schedule" error={errors.schedule}>
          <Select id="pc-schedule" value={v.schedule} onChange={(x) => set("schedule", x as PayoutConfig["schedule"])} error={errors.schedule}>
            {PAYOUT_SCHEDULES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="pc-minimum" label="Minimum Payout Amount" error={errors.minimumAmount}>
          <div className={cn(box, errors.minimumAmount ? boxBad : boxOk, "flex items-center")}>
            <span aria-hidden className="pl-3.5 font-semibold text-[#5B5B70]">₦</span>
            <input
              id="pc-minimum"
              inputMode="numeric"
              autoComplete="off"
              value={v.minimumAmount ? Number(v.minimumAmount.replace(/\D/g, "")).toLocaleString("en-NG") : ""}
              onChange={(e) => set("minimumAmount", e.target.value.replace(/\D/g, "").slice(0, 9))}
              aria-invalid={errors.minimumAmount ? true : undefined}
              aria-describedby={errors.minimumAmount ? "pc-minimum-error" : undefined}
              className="h-11 w-0 min-w-0 flex-1 rounded-xl bg-transparent pr-3 pl-1.5 outline-none"
            />
          </div>
        </Field>
        <Field id="pc-processing" label="Payout Processing Time" error={errors.processingTime}>
          <Select id="pc-processing" value={v.processingTime} onChange={(x) => set("processingTime", x as PayoutConfig["processingTime"])} error={errors.processingTime}>
            {PROCESSING_TIMES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-5 space-y-4 border-t border-[#EFE8FA] pt-5">
        <ToggleRow id="pc-allow" Icon={CalendarCheck} title="Allow Organizer Payout Requests" description="Let organizers request a withdrawal of their earnings." checked={v.allowRequests} onChange={(x) => set("allowRequests", x)} />
        <ToggleRow id="pc-auto" Icon={CheckCircle2} title="Auto-approve Payouts" description="Automatically approve payout requests that meet the rules." checked={v.autoApprove} onChange={(x) => set("autoApprove", x)} error={errors.autoApprove} />
        <ToggleRow id="pc-notify" Icon={Bell} title="Notify Organizer on Payout" description="Send an email when a payout is processed." checked={v.notifyOrganizer} onChange={(x) => set("notifyOrganizer", x)} />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-[#EFE8FA] pt-4">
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
          className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8]")}
        >
          Discard Changes
        </button>
        <button type="button" disabled={!dirty || pending} onClick={save} className={primaryBtn}>
          {pending ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </section>
  );
}

/* ---------- Platform bank details ---------- */

function PlatformBankDetails() {
  const [bank, setBank] = useState<PlatformBank>(PLATFORM_BANK);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ bankName: bank.bankName, accountNumber: bank.accountNumber, accountName: bank.accountName });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const editButton = useRef<HTMLButtonElement>(null);

  async function copy(text: string, what: string) {
    setNotice((await copyText(text)) ? `${what} copied.` : "Couldn't copy. Select the text and copy it instead.");
  }

  function save() {
    const found = validatePlatformBank(draft);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`pb-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    start(async () => {
      const result = await savePlatformBank(draft);
      if (!result.ok) return setErrors(result.errors);
      const changed = draft.bankName !== bank.bankName || draft.accountNumber !== bank.accountNumber || draft.accountName.trim() !== bank.accountName;
      setBank({ bankName: draft.bankName, accountNumber: draft.accountNumber, accountName: draft.accountName.trim(), verified: bank.verified && !changed });
      setEditing(false);
      setNotice(changed ? "Bank details saved. They'll show as verified once the account has been checked." : "No changes to save.");
    });
  }

  // When the form closes, focus goes back to Edit Details so keyboard users don't land at the top of the page.
  const wasEditing = useRef(false);
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const row = "flex items-center justify-between gap-4 px-4 py-2.5 text-sm";
  return (
    <section aria-labelledby="pb-title" className={cn(card, "p-5")}>
      <h3 id="pb-title" className="text-xl font-extrabold text-[#14122B]">
        Platform Bank Details
      </h3>
      <p className="mb-5 text-sm text-[#5B5B70]">Your official bank account for receiving platform income (e.g. commissions, refunds and other fees).</p>

      {editing ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="space-y-4 rounded-xl border border-[#EDE5FA] bg-[#FBF8FF] p-4"
        >
          <Field id="pb-bankName" label="Bank Name" error={errors.bankName} stacked>
            <Select id="pb-bankName" value={draft.bankName} onChange={(x) => setDraft((d) => ({ ...d, bankName: x }))} error={errors.bankName}>
              {NIGERIAN_BANKS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </Select>
          </Field>
          <Field id="pb-accountNumber" label="Account Number" error={errors.accountNumber} stacked>
            <div className={cn(box, errors.accountNumber ? boxBad : boxOk)}>
              <input
                id="pb-accountNumber"
                inputMode="numeric"
                autoComplete="off"
                value={draft.accountNumber}
                onChange={(e) => {
                  setDraft((d) => ({ ...d, accountNumber: e.target.value.replace(/\D/g, "").slice(0, 10) }));
                  setErrors((er) => ({ ...er, accountNumber: "" }));
                }}
                aria-invalid={errors.accountNumber ? true : undefined}
                aria-describedby={errors.accountNumber ? "pb-accountNumber-error" : undefined}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="pb-accountName" label="Account Name" error={errors.accountName} stacked>
            <div className={cn(box, errors.accountName ? boxBad : boxOk)}>
              <input
                id="pb-accountName"
                autoComplete="off"
                value={draft.accountName}
                onChange={(e) => {
                  setDraft((d) => ({ ...d, accountName: e.target.value }));
                  setErrors((er) => ({ ...er, accountName: "" }));
                }}
                aria-invalid={errors.accountName ? true : undefined}
                aria-describedby={errors.accountName ? "pb-accountName-error" : undefined}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setErrors({});
              }}
              className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8]")}
            >
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryBtn}>
              {pending ? "Saving…" : "Save Details"}
            </button>
          </div>
        </form>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#EDE5FA] bg-[#FBF8FF]">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3.5">
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
              <Building2 className="size-5" strokeWidth={1.75} />
            </span>
            <p className="min-w-0 flex-1 font-extrabold text-[#14122B]">{bank.accountName}</p>
            {bank.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E4F7EE] px-2.5 py-1 text-xs font-bold text-[#0B7A3B]">
                <CheckCircle2 className="size-3.5" aria-hidden /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1D6] px-2.5 py-1 text-xs font-bold text-[#9A5B00]">
                <Clock className="size-3.5" aria-hidden /> Awaiting verification
              </span>
            )}
          </div>
          <dl className="divide-y divide-[#EDE5FA] border-t border-[#EDE5FA] bg-white">
            <div className={row}>
              <dt className="font-bold text-[#14122B]">Bank Name</dt>
              <dd className="text-right text-[#14122B]">{bank.bankName}</dd>
            </div>
            <div className={row}>
              <dt className="font-bold text-[#14122B]">Account Number</dt>
              <dd className="flex items-center gap-2 text-[#14122B]">
                <span className="tabular-nums">{bank.accountNumber}</span>
                <button type="button" aria-label="Copy account number" onClick={() => copy(bank.accountNumber, "Account number")} className="grid size-7 place-items-center rounded-md text-[#6A12B8] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
                  <Copy className="size-4" aria-hidden />
                </button>
              </dd>
            </div>
            <div className={row}>
              <dt className="font-bold text-[#14122B]">Account Name</dt>
              <dd className="text-right text-[#14122B]">{bank.accountName}</dd>
            </div>
          </dl>
        </div>
      )}

      {!editing && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            ref={editButton}
            type="button"
            onClick={() => {
              setDraft({ bankName: bank.bankName, accountNumber: bank.accountNumber, accountName: bank.accountName });
              setErrors({});
              setNotice(null);
              setEditing(true);
            }}
            className={cn(outlineBtn, "border-[#6A12B8] text-[#6A12B8] hover:bg-[#F6F1FD]")}
          >
            <Pencil className="size-4" aria-hidden /> Edit Details
          </button>
          <button type="button" onClick={() => copy(`${bank.accountName}\n${bank.bankName}\n${bank.accountNumber}`, "Account info")} className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8] hover:bg-[#F6F1FD]")}>
            <Copy className="size-4" aria-hidden /> Copy Account Info
          </button>
        </div>
      )}
      <p role="status" className="mt-3 text-sm font-medium text-[#0B7A3B]">
        {notice}
      </p>
    </section>
  );
}

/** Everything that sits inside the white Payouts & Bank Details panel. */
export function PayoutSettingsPanelBody() {
  return (
    <div className="space-y-5">
      <Stats />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[1700px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <PayoutConfiguration />
        <PlatformBankDetails />
      </div>
    </div>
  );
}

/* ---------- Organizer bank accounts ---------- */

const STATUS_STYLE: Record<AccountStatus, { cls: string; Icon: typeof Clock }> = {
  Verified: { cls: "bg-[#E4F7EE] text-[#0B7A3B]", Icon: CheckCircle2 },
  Pending: { cls: "bg-[#FFF1D6] text-[#9A5B00]", Icon: Clock },
  Rejected: { cls: "bg-[#FFE3E1] text-[#B42318]", Icon: XCircle },
};

function StatusBadge({ status }: { status: AccountStatus }) {
  const { cls, Icon } = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap", cls)}>
      <Icon className="size-3.5" aria-hidden /> {status}
    </span>
  );
}

function Avatar({ initials }: { initials: string }) {
  return (
    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F1EAFE] text-sm font-extrabold text-[#6A12B8]">
      {initials}
    </span>
  );
}

function RowMenu({ a, onVerify, onReject, onRevoke, onCopy }: { a: OrganizerBankAccount; onVerify: (a: OrganizerBankAccount) => void; onReject: (a: OrganizerBankAccount) => void; onRevoke: (a: OrganizerBankAccount) => void; onCopy: (a: OrganizerBankAccount) => void }) {
  return (
    <PopoverMenu
      label={`Actions for ${a.organizer}`}
      triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
      trigger={<MoreVertical className="size-5" aria-hidden />}
    >
      {a.status !== "Verified" && (
        <button type="button" className={menuItemClass} onClick={() => onVerify(a)}>
          Verify account
        </button>
      )}
      {a.status === "Pending" && (
        <button type="button" className={cn(menuItemClass, "text-[#B42318]")} onClick={() => onReject(a)}>
          Reject account
        </button>
      )}
      {a.status === "Verified" && (
        <button type="button" className={cn(menuItemClass, "text-[#B42318]")} onClick={() => onRevoke(a)}>
          Revoke verification
        </button>
      )}
      <button type="button" className={menuItemClass} onClick={() => onCopy(a)}>
        Copy account info
      </button>
    </PopoverMenu>
  );
}

const PER_PAGE = 5;

export function OrganizerBankAccounts({ className }: { className?: string }) {
  const [overrides, setOverrides] = useState<Record<string, Pick<OrganizerBankAccount, "status" | "verifiedOn">>>({});
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | AccountStatus>("all");
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ a: OrganizerBankAccount; kind: "reject" | "revoke" } | null>(null);

  const accounts = useMemo(() => ORGANIZER_ACCOUNTS.map((a) => ({ ...a, ...overrides[a.id] })), [overrides]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, "");
    return accounts.filter((a) => (status === "all" || a.status === status) && (!q || `${a.organizer}${a.email}${a.bankName}${a.accountNumber}${a.accountName}`.toLowerCase().replace(/\s+/g, "").includes(q)));
  }, [accounts, query, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  useEffect(() => {
    // The notice describes the last change only; clear it when the list is being searched again.
    setNotice(null);
  }, [query, status]);

  function change(a: OrganizerBankAccount, next: AccountStatus, message: string) {
    setOverrides((o) => ({ ...o, [a.id]: { status: next, verifiedOn: next === "Verified" ? MOCK_TODAY : null } }));
    setNotice(message);
    void setOrganizerAccountStatus({ id: a.id, status: next });
  }

  async function copyInfo(a: OrganizerBankAccount) {
    setNotice((await copyText(`${a.accountName}\n${a.bankName}\n${a.accountNumber}`)) ? `Copied ${a.organizer}'s account info.` : "Couldn't copy. Select the text and copy it instead.");
  }

  function exportCsv() {
    downloadCsv(
      "organizer-bank-accounts.csv",
      ["Organizer", "Email", "Bank", "Account number", "Account name", "Status", "Verified on"],
      filtered.map((a) => [a.organizer, a.email, a.bankName, a.accountNumber, a.accountName, a.status, a.verifiedOn ?? ""]),
    );
  }

  const menu = (a: OrganizerBankAccount) => (
    <RowMenu a={a} onVerify={(x) => change(x, "Verified", `Verified ${x.organizer}'s bank account.`)} onReject={(x) => setConfirm({ a: x, kind: "reject" })} onRevoke={(x) => setConfirm({ a: x, kind: "revoke" })} onCopy={copyInfo} />
  );

  return (
    <section aria-labelledby="oba-title" className={cn(card, "p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="oba-title" className="text-xl font-extrabold text-[#14122B]">
            Organizer Bank Accounts
          </h2>
          <p className="text-sm text-[#5B5B70]">Manage and verify bank details submitted by organizers for payouts.</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 xl:w-auto">
          <div className={cn(box, boxOk, "relative flex min-w-[12rem] flex-1 items-center xl:w-64 xl:flex-none")}>
            <Search className="pointer-events-none absolute left-3 size-4 text-[#6D28F2]" aria-hidden />
            <label htmlFor="oba-search" className="sr-only">
              Search organizers
            </label>
            <input
              id="oba-search"
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search organizers…"
              className="h-11 w-full rounded-xl bg-transparent pr-3 pl-9 outline-none"
            />
          </div>
          <div className="w-44">
            <label htmlFor="oba-status" className="sr-only">
              Filter by status
            </label>
            <Select
              id="oba-status"
              value={status}
              onChange={(x) => {
                setStatus(x as "all" | AccountStatus);
                setPage(1);
              }}
            >
              <option value="all">All Statuses</option>
              {ACCOUNT_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
          <button type="button" onClick={exportCsv} className={cn(primaryBtn, "h-11")}>
            <Download className="size-4" aria-hidden /> Export
          </button>
        </div>
      </div>

      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-[#0B7A3B]">
        {notice}
      </p>

      {rows.length === 0 ? (
        <div className="mt-2 rounded-2xl border border-dashed border-[#D9C9F7] px-6 py-12 text-center">
          <p className="font-bold text-[#14122B]">No bank accounts match</p>
          <p className="mt-1 text-sm text-[#5B5B70]">Try a different search or status.</p>
        </div>
      ) : (
        <>
          <div className="mt-2 hidden overflow-hidden rounded-xl border border-[#EDE5FA] xl:block">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">Organizer bank accounts</caption>
              <thead className="bg-[#F6F1FD] text-[#14122B]">
                <tr>
                  {["Organizer", "Bank Name", "Account Number", "Account Name", "Status", "Verified On"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-xs font-extrabold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 text-right text-xs font-extrabold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5FA]">
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <Avatar initials={a.initials} />
                        <span className="min-w-0">
                          <span className="block font-bold text-[#14122B]">{a.organizer}</span>
                          <span className="block text-xs text-[#5B5B70]">{a.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#14122B]">{a.bankName}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#14122B] tabular-nums">{spaceAccountNumber(a.accountNumber)}</td>
                    <td className="px-4 py-3 text-[#14122B]">{a.accountName}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#14122B]">{a.verifiedOn ? fmtDay(a.verifiedOn) : <span aria-label="Not verified yet">—</span>}</td>
                    <td className="px-4 py-3 text-right">{menu(a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-2 space-y-3 xl:hidden">
            {rows.map((a) => (
              <li key={a.id} className="rounded-xl border border-[#EDE5FA] p-4">
                <div className="flex items-start gap-3">
                  <Avatar initials={a.initials} />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#14122B]">{a.organizer}</p>
                    <p className="truncate text-xs text-[#5B5B70]">{a.email}</p>
                  </div>
                  {menu(a)}
                </div>
                <dl className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                  {(
                    [
                      ["Bank", a.bankName],
                      ["Account number", spaceAccountNumber(a.accountNumber)],
                      ["Account name", a.accountName],
                      ["Verified on", a.verifiedOn ? fmtDay(a.verifiedOn) : "—"],
                    ] as const
                  ).map(([k, val]) => (
                    <div key={k}>
                      <dt className="text-xs font-semibold text-[#5B5B70]">{k}</dt>
                      <dd className="font-medium text-[#14122B]">{val}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3">
                  <StatusBadge status={a.status} />
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#5B5B70]">
              Showing {(current - 1) * PER_PAGE + 1}–{(current - 1) * PER_PAGE + rows.length} of {filtered.length} accounts
            </p>
            <Pagination page={current} pages={pages} onChange={setPage} />
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={!confirm ? "" : confirm.kind === "reject" ? `Reject ${confirm.a.organizer}'s account?` : `Revoke verification for ${confirm.a.organizer}?`}
        confirmLabel={confirm?.kind === "reject" ? "Reject account" : "Revoke verification"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (!confirm) return;
          if (confirm.kind === "reject") change(confirm.a, "Rejected", `Rejected ${confirm.a.organizer}'s bank account.`);
          else change(confirm.a, "Pending", `${confirm.a.organizer}'s account is back to Pending.`);
          setConfirm(null);
        }}
      >
        <p className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {confirm?.kind === "reject" ? "They won't be able to receive payouts until they submit new details and you verify them." : "Payouts to this account are paused until you verify it again."}
        </p>
      </ConfirmDialog>
    </section>
  );
}
