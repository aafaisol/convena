"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { ArrowUp, Check, ChevronDown, CreditCard, Landmark, Layers, MoreVertical, Plus, RefreshCw, Smartphone, Globe, Wallet, Percent, type LucideIcon } from "lucide-react";

import { savePaymentSettings } from "@/app/actions/admin-payments";
import { menuItemClass, PopoverMenu } from "@/components/dashboard/popover-menu";
import { Switch } from "@/components/dashboard/switch";
import { GATEWAY_CATALOG, PAYMENT_STATS, REFUND_METHODS, REFUND_WINDOWS, SAVED_PAYMENT_SETTINGS, SESSION_TIMEOUTS, type Gateway, type PaymentSettings } from "@/lib/admin-payments-data";
import { formatNaira } from "@/lib/dashboard-data";
import { CURRENCIES } from "@/lib/preferences-config";
import { cn } from "@/lib/utils";
import { validatePaymentSettings } from "@/lib/validation/admin-payments";
import type { FieldErrors } from "@/lib/validation/organizer";

import { ConfirmDialog } from "./confirm-dialog";

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";
const box = "rounded-xl border bg-white text-sm text-[#14122B] outline-none transition-shadow";
const boxOk = "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";
const boxBad = "border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/25";
const outlineBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-white px-4 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50";
const primaryBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgba(106,18,184,0.7)] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const TILE_COLORS = ["bg-[#E6F4FF] text-[#0B5CAD]", "bg-[#FFF1D6] text-[#9A5B00]", "bg-[#E4F7EE] text-[#0B7A3B]", "bg-[#FFE3E1] text-[#B42318]", "bg-[#F1EAFE] text-[#6A12B8]"];

function Stats() {
  const s = PAYMENT_STATS;
  const items: { label: string; value: string; pill: string; Icon: LucideIcon; tile: string; blob: string; pillCls: string }[] = [
    { label: "Total Transactions", value: s.transactions.toLocaleString("en-NG"), pill: "+28.6%", Icon: Layers, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Total Sales", value: formatNaira(s.sales), pill: "+31.7%", Icon: Wallet, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#E4F7EE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Platform Fees", value: formatNaira(s.fees), pill: "+38.1%", Icon: Percent, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#E4F7EE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Total Refunds", value: formatNaira(s.refunds), pill: "+4.6%", Icon: RefreshCw, tile: "bg-[#FFE3E1] text-[#B42318]", blob: "text-[#FFE3E1]", pillCls: "bg-[#FFE3E1] text-[#B42318]" },
  ];
  return (
    <section aria-label="Payment summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 min-[1700px]:grid-cols-4">
      {items.map(({ label, value, pill, Icon, tile, blob, pillCls }) => (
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
              <ArrowUp className="size-3" aria-hidden />
              <span className="sr-only">Up </span>
              {pill}
            </span>
          </p>
        </article>
      ))}
    </section>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-[#14122B]">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

function Select({ id, value, onChange, disabled, children, flag }: { id: string; value: string; onChange: (v: string) => void; disabled?: boolean; children: ReactNode; flag?: boolean }) {
  return (
    <div className={cn(box, boxOk, "relative flex items-center", disabled && "opacity-60")}>
      {flag && (
        <span aria-hidden className="pointer-events-none absolute left-3 inline-flex h-4 w-6 overflow-hidden rounded-[3px] ring-1 ring-black/10">
          <span className="w-2 bg-[#008751]" />
          <span className="w-2 bg-white" />
          <span className="w-2 bg-[#008751]" />
        </span>
      )}
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={cn("h-11 w-full min-w-0 cursor-pointer appearance-none rounded-xl bg-transparent pr-9 outline-none disabled:cursor-not-allowed", flag ? "pl-12" : "pl-3.5")}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" aria-hidden />
    </div>
  );
}

function NairaInput({ id, value, onChange, error }: { id: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <div className={cn(box, error ? boxBad : boxOk, "flex items-center")}>
      <span aria-hidden className="pl-3.5 font-semibold text-[#5B5B70]">₦</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value ? Number(value).toLocaleString("en-NG") : ""}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-11 w-0 min-w-0 flex-1 rounded-xl bg-transparent pr-3 pl-1.5 outline-none"
      />
    </div>
  );
}

function MethodRow({ id, Icon, title, description, checked, onChange }: { id: string; Icon: LucideIcon; title: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3 py-3">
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
      <Switch checked={checked} onChange={onChange} labelledBy={`${id}-label`} describedBy={`${id}-desc`} />
    </div>
  );
}

export function AdminPaymentsSettings() {
  const [saved, setSaved] = useState<PaymentSettings>(SAVED_PAYMENT_SETTINGS);
  const [v, setV] = useState<PaymentSettings>(SAVED_PAYMENT_SETTINGS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [adding, setAdding] = useState(false);
  const [toAdd, setToAdd] = useState("");
  const [toRemove, setToRemove] = useState<Gateway | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);

  function set<K extends keyof PaymentSettings>(key: K, value: PaymentSettings[K]) {
    setV((p) => ({ ...p, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "", ...(key.startsWith("accept") ? { methods: "" } : {}), ...(key === "minTicketPrice" ? { maxTicketPrice: "" } : {}) }));
    setNotice(null);
  }
  const setGateways = (fn: (g: Gateway[]) => Gateway[]) => {
    setV((p) => ({ ...p, gateways: fn(p.gateways) }));
    setErrors((e) => ({ ...e, gateways: "" }));
    setNotice(null);
  };

  const available = GATEWAY_CATALOG.filter((c) => !v.gateways.some((g) => g.name === c.name));

  function addGateway() {
    const item = available.find((a) => a.name === toAdd);
    if (!item) return;
    setGateways((g) => [...g, { id: item.name.toLowerCase(), name: item.name, description: item.description, active: false, isDefault: false }]);
    setAdding(false);
    setToAdd("");
    setTimeout(() => addButton.current?.focus(), 0);
  }

  function save() {
    const found = validatePaymentSettings(v);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      const target = first === "gateways" || first === "methods" ? document.querySelector(`[data-focus="${first}"] button`) : document.getElementById(`pay-${first}`);
      (target as HTMLElement | null)?.focus();
      return;
    }
    start(async () => {
      const result = await savePaymentSettings(v);
      if (result.ok) {
        setSaved(v);
        setNotice("Your changes have been saved.");
      } else setErrors(result.errors);
    });
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="space-y-5"
    >
      <Stats />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[1700px]:grid-cols-2">
        {/* Gateways */}
        <section aria-labelledby="pg-title" className={cn(card, "p-5")}>
          <h3 id="pg-title" className="text-xl font-extrabold text-[#14122B]">
            Payment Gateways
          </h3>
          <p className="mb-4 text-sm text-[#5B5B70]">Enable and configure payment providers for ticket purchases.</p>
          <ul data-focus="gateways" className="space-y-3">
            {v.gateways.map((g, i) => (
              <li key={g.id} className="flex items-center gap-3 rounded-xl border border-[#EDE5FA] bg-[#FBF8FF] p-3">
                <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-lg font-extrabold", TILE_COLORS[i % TILE_COLORS.length])}>
                  {g.name[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span id={`pg-${g.id}-label`} className="font-extrabold text-[#14122B]">
                      {g.name}
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", g.active ? "bg-[#E4F7EE] text-[#0B7A3B]" : "bg-[#F1EDF7] text-[#5B5B70]")}>{g.active ? "Active" : "Inactive"}</span>
                    {g.isDefault && <span className="rounded-full bg-[#F1EAFE] px-2 py-0.5 text-xs font-bold text-[#6A12B8]">Default</span>}
                  </p>
                  <p id={`pg-${g.id}-desc`} className="text-xs text-[#5B5B70]">
                    {g.description}
                  </p>
                </div>
                <PopoverMenu
                  label={`Actions for ${g.name}`}
                  triggerClassName="grid size-9 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                  trigger={<MoreVertical className="size-5" aria-hidden />}
                >
                  {!g.isDefault && (
                    <button type="button" className={menuItemClass} onClick={() => setGateways((all) => all.map((x) => ({ ...x, isDefault: x.id === g.id, active: x.id === g.id ? true : x.active })))}>
                      Make default
                    </button>
                  )}
                  {!g.isDefault && (
                    <button type="button" className={cn(menuItemClass, "text-[#B42318]")} onClick={() => setToRemove(g)}>
                      Remove gateway
                    </button>
                  )}
                  {g.isDefault && <p className="px-3 py-2 text-xs text-[#5B5B70]">Make another gateway the default to remove this one.</p>}
                </PopoverMenu>
                <Switch checked={g.active} onChange={(on) => setGateways((all) => all.map((x) => (x.id === g.id ? { ...x, active: on } : x)))} labelledBy={`pg-${g.id}-label`} describedBy={`pg-${g.id}-desc`} />
              </li>
            ))}
          </ul>
          {errors.gateways && (
            <p role="alert" className="mt-2 text-sm font-medium text-[#B42318]">
              {errors.gateways}
            </p>
          )}

          {adding ? (
            <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-[#EDE5FA] p-3">
              <div className="min-w-[10rem] flex-1">
                <Field id="pg-add" label="Gateway">
                  <Select id="pg-add" value={toAdd} onChange={setToAdd}>
                    <option value="">Choose a gateway</option>
                    {available.map((a) => (
                      <option key={a.name}>{a.name}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <button type="button" disabled={!toAdd} onClick={addGateway} className={primaryBtn}>
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setToAdd("");
                  setTimeout(() => addButton.current?.focus(), 0);
                }}
                className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8]")}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button ref={addButton} type="button" disabled={available.length === 0} onClick={() => setAdding(true)} className={cn(outlineBtn, "mt-3 w-full border-[#6A12B8] text-[#6A12B8] hover:bg-[#F6F1FD]")}>
              <Plus className="size-4" aria-hidden /> Add Payment Gateway
            </button>
          )}
        </section>

        {/* Methods */}
        <section aria-labelledby="pm-title" className={cn(card, "p-5")}>
          <h3 id="pm-title" className="text-xl font-extrabold text-[#14122B]">
            Payment Settings
          </h3>
          <p className="mb-2 text-sm text-[#5B5B70]">Configure general payment options and user experience.</p>
          <div data-focus="methods" className="divide-y divide-[#EFE8FA]">
            <MethodRow id="pm-card" Icon={CreditCard} title="Accept Card Payments" description="Allow payments via debit and credit cards." checked={v.acceptCards} onChange={(x) => set("acceptCards", x)} />
            <MethodRow id="pm-bank" Icon={Landmark} title="Accept Bank Transfers" description="Allow direct bank transfers and virtual accounts." checked={v.acceptBankTransfers} onChange={(x) => set("acceptBankTransfers", x)} />
            <MethodRow id="pm-ussd" Icon={Smartphone} title="Accept USSD Payments" description="Enable USSD payments via supported providers." checked={v.acceptUssd} onChange={(x) => set("acceptUssd", x)} />
            <MethodRow id="pm-intl" Icon={Globe} title="Accept International Payments" description="Allow payments from cards issued outside Nigeria." checked={v.acceptInternational} onChange={(x) => set("acceptInternational", x)} />
          </div>
          {errors.methods && (
            <p role="alert" className="mt-2 text-sm font-medium text-[#B42318]">
              {errors.methods}
            </p>
          )}
        </section>

        {/* Transactions */}
        <section aria-labelledby="pt-title" className={cn(card, "p-5")}>
          <h3 id="pt-title" className="text-xl font-extrabold text-[#14122B]">
            Transaction Settings
          </h3>
          <p className="mb-4 text-sm text-[#5B5B70]">Configure transaction and payment rules.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="pay-currency" label="Default Currency">
              <Select id="pay-currency" value={v.currency} onChange={(x) => set("currency", x)} flag={v.currency === "NGN"}>
                {CURRENCIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.value === "NGN" ? "NGN – Nigerian Naira" : c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="pay-sessionTimeout" label="Payment Session Timeout">
              <Select id="pay-sessionTimeout" value={v.sessionTimeout} onChange={(x) => set("sessionTimeout", x as PaymentSettings["sessionTimeout"])}>
                {SESSION_TIMEOUTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="pay-minTicketPrice" label="Minimum Ticket Price" error={errors.minTicketPrice}>
              <NairaInput id="pay-minTicketPrice" value={v.minTicketPrice} onChange={(x) => set("minTicketPrice", x)} error={errors.minTicketPrice} />
            </Field>
            <Field id="pay-maxTicketPrice" label="Maximum Ticket Price" error={errors.maxTicketPrice}>
              <NairaInput id="pay-maxTicketPrice" value={v.maxTicketPrice} onChange={(x) => set("maxTicketPrice", x)} error={errors.maxTicketPrice} />
            </Field>
          </div>
        </section>

        {/* Refunds */}
        <section aria-labelledby="pr-title" className={cn(card, "p-5")}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 id="pr-title" className="text-xl font-extrabold text-[#14122B]">
                Refund Policy
              </h3>
              <p id="pr-desc" className="mb-4 text-sm text-[#5B5B70]">Set the platform&rsquo;s default refund rules for events.</p>
            </div>
            <Switch checked={v.refundsEnabled} onChange={(x) => set("refundsEnabled", x)} labelledBy="pr-title" describedBy="pr-desc" />
          </div>
          <div className="space-y-4">
            <Field id="pay-refundWindow" label="Default Refund Window">
              <Select id="pay-refundWindow" value={v.refundWindow} disabled={!v.refundsEnabled} onChange={(x) => set("refundWindow", x as PaymentSettings["refundWindow"])}>
                {REFUND_WINDOWS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="pay-refundMethod" label="Refund Method">
              <Select id="pay-refundMethod" value={v.refundMethod} disabled={!v.refundsEnabled} onChange={(x) => set("refundMethod", x as PaymentSettings["refundMethod"])}>
                {REFUND_METHODS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            {!v.refundsEnabled && <p className="text-xs text-[#5B5B70]">Refunds are off. Organizers and buyers can&rsquo;t request one until you turn this back on.</p>}
          </div>
        </section>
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
            setAdding(false);
          }}
          className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8]")}
        >
          Discard Changes
        </button>
        <button type="submit" disabled={!dirty || pending} className={primaryBtn}>
          <Check className="size-4" aria-hidden /> {pending ? "Saving…" : "Save Changes"}
        </button>
      </div>

      <ConfirmDialog
        open={toRemove !== null}
        title={toRemove ? `Remove ${toRemove.name}?` : ""}
        confirmLabel="Remove gateway"
        onCancel={() => setToRemove(null)}
        onConfirm={() => {
          if (toRemove) setGateways((all) => all.filter((x) => x.id !== toRemove.id));
          setToRemove(null);
        }}
      >
        <p>It stops being offered at checkout once you save. You can add it again later.</p>
      </ConfirmDialog>
    </form>
  );
}
