"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Award, BarChart3, ChevronRight, ClipboardList, Eye, FileText, Layers, Plus, QrCode, ReceiptText, ShieldCheck, UserPlus, Users, X, type LucideIcon } from "lucide-react";

import { CUSTOM_LABEL_MAX, MAX_CUSTOM_FIELDS, POLICIES, POLICY_MAX, VISIBILITY, type AdditionalSettings, type PolicyKey, type Visibility } from "@/lib/validation/event-settings";
import type { TicketSettings } from "@/lib/validation/tickets";
import { cn } from "@/lib/utils";

import { bad, control, ok } from "./event-fields";
import { Switch } from "./switch";

const POLICY_ICON: Record<PolicyKey, LucideIcon> = { refund: ReceiptText, terms: FileText, privacy: ShieldCheck };
const digits = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 7);
  return d ? Number(d).toLocaleString("en-US") : "";
};

function Card({ id, Icon, title, description, children }: { id: string; Icon: LucideIcon; title: string; description: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="min-w-0 rounded-2xl border border-[#E4DAF6] p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h3 id={`${id}-title`} className="font-extrabold leading-tight text-[#14122B]">
            {title}
          </h3>
          <p className="text-sm text-[#5B5B70]">{description}</p>
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function SwitchRow({ id, label, hint, checked, onChange, disabled }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F6F1FD] px-3.5 py-2.5">
      <div className="min-w-0">
        <p id={`${id}-label`} className={cn("text-[15px] font-semibold", disabled ? "text-[#8A86A0]" : "text-[#14122B]")}>
          {label}
        </p>
        {hint && (
          <p id={`${id}-hint`} className="text-xs text-[#5B5B70]">
            {hint}
          </p>
        )}
      </div>
      <Switch checked={checked && !disabled} onChange={onChange} disabled={disabled} labelledBy={`${id}-label`} describedBy={hint ? `${id}-hint` : undefined} />
    </div>
  );
}

function Check({ id, label, note, checked, onChange, disabled }: { id: string; label: string; note?: string; checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label htmlFor={id} className={cn("flex items-center gap-3 py-1.5 text-[15px] font-medium text-[#14122B]", disabled ? "cursor-default" : "cursor-pointer")}>
      <input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange?.(e.target.checked)} className="size-5 shrink-0 accent-[#6D28F2]" />
      <span>
        {label}
        {note && <span className="text-xs font-normal text-[#5B5B70]"> ({note})</span>}
      </span>
    </label>
  );
}

export function AdditionalSettingsStep({
  settings,
  setSettings,
  ticketSettings,
  setTicketSettings,
  ticketQuantity,
  errors,
  clearError,
  onBack,
  onNext,
}: {
  settings: AdditionalSettings;
  setSettings: (fn: (s: AdditionalSettings) => AdditionalSettings) => void;
  ticketSettings: TicketSettings;
  setTicketSettings: (fn: (s: TicketSettings) => TicketSettings) => void;
  ticketQuantity: number;
  errors: Record<string, string>;
  clearError: (key: string) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [open, setOpen] = useState<PolicyKey | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const nextId = useRef(settings.customFields.length + 1);

  function set<K extends keyof AdditionalSettings>(key: K, value: AdditionalSettings[K]) {
    setSettings((s) => ({ ...s, [key]: value }));
  }

  useEffect(() => {
    if (!focusId) return;
    document.getElementById(focusId)?.focus();
    setFocusId(null);
  }, [focusId]);

  // A policy with an error has to be visible.
  useEffect(() => {
    const bad = POLICIES.find((p) => errors[`as-policy-${p.key}`]);
    if (bad) setOpen(bad.key);
  }, [errors]);

  const customFull = settings.customFields.length >= MAX_CUSTOM_FIELDS;
  const capacityError = errors["tk-limit"];

  return (
    <div className="mt-5 space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-[#14122B]">Additional Settings</h2>
        <p className="text-[#5B5B70]">Configure registration, attendee information, visibility and other options for your event.</p>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[1700px]:grid-cols-2">
        <Card id="as-reg" Icon={UserPlus} title="Registration Settings" description="Control how attendees register for your event.">
          <div className="space-y-2">
            <SwitchRow id="as-registration" label="Require attendee registration" checked={settings.requireRegistration} onChange={(v) => set("requireRegistration", v)} />
            <SwitchRow
              id="as-approval"
              label="Require approval for registration"
              hint={settings.requireRegistration ? undefined : "Turn on registration first."}
              checked={settings.requireApproval}
              disabled={!settings.requireRegistration}
              onChange={(v) => set("requireApproval", v)}
            />
            <SwitchRow id="as-waitlist" label="Enable waitlist (when tickets are sold out)" checked={settings.waitlist} onChange={(v) => set("waitlist", v)} />
          </div>
        </Card>

        <Card id="as-info" Icon={ClipboardList} title="Attendee Information" description="Choose what information to collect.">
          <fieldset>
            <legend className="sr-only">Information to collect from attendees</legend>
            <Check id="as-name" label="Full Name" note="required" checked disabled />
            <Check id="as-email" label="Email Address" note="required" checked disabled />
            <Check id="as-phone" label="Phone Number" checked={settings.phone} onChange={(v) => set("phone", v)} />
            <Check id="as-institution" label="Institution / Organization" checked={settings.institution} onChange={(v) => set("institution", v)} />
            <Check id="as-occupation" label="Occupation / Role" checked={settings.occupation} onChange={(v) => set("occupation", v)} />
          </fieldset>

          {settings.customFields.length > 0 && (
            <ul className="mt-2 space-y-2" aria-label="Custom fields">
              {settings.customFields.map((f, i) => {
                const id = `as-cf-${f.id}`;
                return (
                  <li key={f.id}>
                    <div className="flex items-center gap-2">
                      <label htmlFor={id} className="sr-only">
                        Custom field {i + 1} name
                      </label>
                      <input
                        id={id}
                        value={f.label}
                        maxLength={CUSTOM_LABEL_MAX}
                        autoComplete="off"
                        placeholder="e.g. T-shirt size"
                        aria-invalid={errors[id] ? true : undefined}
                        aria-describedby={errors[id] ? `${id}-error` : undefined}
                        onChange={(e) => {
                          const label = e.target.value;
                          set("customFields", settings.customFields.map((x) => (x.id === f.id ? { ...x, label } : x)));
                          clearError(id);
                        }}
                        className={cn(control, "h-11 w-0 min-w-0 flex-1 px-3.5", errors[id] ? bad : ok)}
                      />
                      <button
                        type="button"
                        aria-label={`Remove custom field ${f.label.trim() || i + 1}`}
                        onClick={() => {
                          set("customFields", settings.customFields.filter((x) => x.id !== f.id));
                          clearError(id);
                          setFocusId("as-add-field");
                        }}
                        className="grid size-11 shrink-0 place-items-center rounded-xl text-[#4A4862] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </div>
                    {errors[id] && (
                      <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
                        {errors[id]}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <button
            id="as-add-field"
            type="button"
            disabled={customFull}
            onClick={() => {
              const id = `cf${nextId.current++}`;
              set("customFields", [...settings.customFields, { id, label: "" }]);
              setFocusId(`as-cf-${id}`);
            }}
            className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#B79BF0] bg-white text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-4" aria-hidden /> Add Custom Field
          </button>
          {customFull && <p className="mt-1.5 text-xs text-[#5B5B70]">You can add up to {MAX_CUSTOM_FIELDS} custom fields.</p>}
        </Card>

        <Card id="as-vis" Icon={Eye} title="Event Visibility" description="Control who can see and access your event.">
          <fieldset>
            <legend className="sr-only">Event visibility</legend>
            {VISIBILITY.map((v) => (
              <label key={v.value} htmlFor={`as-visibility-${v.value}`} className="flex cursor-pointer items-start gap-3 py-1.5 text-[15px] text-[#14122B]">
                <input
                  id={`as-visibility-${v.value}`}
                  type="radio"
                  name="visibility"
                  value={v.value}
                  checked={settings.visibility === v.value}
                  onChange={() => set("visibility", v.value as Visibility)}
                  className="mt-0.5 size-5 shrink-0 accent-[#6D28F2]"
                />
                <span>
                  <span className="font-bold">{v.label}</span> &ndash; {v.hint}
                </span>
              </label>
            ))}
          </fieldset>
        </Card>

        <section aria-labelledby="as-cap-title" className="min-w-0 rounded-2xl border border-[#E4DAF6] p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
              <Users className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h3 id="as-cap-title" className="font-extrabold leading-tight text-[#14122B]">
                Event Capacity
              </h3>
              <p className="text-sm text-[#5B5B70]">Set an overall limit for total attendees.</p>
            </div>
            <Switch
              checked={ticketSettings.limitOn}
              labelledBy="as-cap-title"
              onChange={(v) => {
                setTicketSettings((t) => ({ ...t, limitOn: v, limit: v && !t.limit && ticketQuantity > 0 ? ticketQuantity.toLocaleString("en-US") : t.limit }));
                clearError("tk-limit");
              }}
            />
          </div>
          {ticketSettings.limitOn && (
            <div className="mt-3">
              <label htmlFor="tk-limit" className="mb-1.5 block text-sm font-bold text-[#14122B]">
                Maximum Attendees
              </label>
              <input
                id="tk-limit"
                inputMode="numeric"
                autoComplete="off"
                value={ticketSettings.limit}
                aria-invalid={capacityError ? true : undefined}
                aria-describedby={capacityError ? "tk-limit-error" : "as-cap-hint"}
                onChange={(e) => {
                  const limit = digits(e.target.value);
                  setTicketSettings((t) => ({ ...t, limit }));
                  clearError("tk-limit");
                }}
                className={cn(control, "px-4", capacityError ? bad : ok)}
              />
              {capacityError ? (
                <p id="tk-limit-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                  {capacityError}
                </p>
              ) : (
                <p id="as-cap-hint" className="mt-1.5 text-xs text-[#5B5B70]">
                  Your ticket types add up to {ticketQuantity.toLocaleString("en-US")}. This is the same limit as in Tickets.
                </p>
              )}
            </div>
          )}
        </section>

        <Card id="as-pol" Icon={FileText} title="Event Policies" description="Set important policies for your event.">
          <ul className="space-y-2">
            {POLICIES.map((p) => {
              const Icon = POLICY_ICON[p.key];
              const isOpen = open === p.key;
              const text = settings.policies[p.key];
              const err = errors[`as-policy-${p.key}`];
              return (
                <li key={p.key} className="rounded-xl border border-[#E4DAF6]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`as-policy-${p.key}-panel`}
                    onClick={() => setOpen(isOpen ? null : p.key)}
                    className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#F1EAFE] text-[#6A12B8]">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold leading-tight text-[#14122B]">{p.title}</span>
                      <span className="block text-xs text-[#5B5B70]">{p.hint}</span>
                    </span>
                    {text.trim() && <span className="shrink-0 rounded-full bg-[#E4F7EE] px-2 py-0.5 text-xs font-bold text-[#0B7A3B]">Added</span>}
                    <ChevronRight className={cn("size-5 shrink-0 text-[#14122B] transition-transform", isOpen && "rotate-90")} aria-hidden />
                  </button>
                  {isOpen && (
                    <div id={`as-policy-${p.key}-panel`} className="px-2.5 pb-3">
                      <label htmlFor={`as-policy-${p.key}`} className="sr-only">
                        {p.title}
                      </label>
                      <textarea
                        id={`as-policy-${p.key}`}
                        rows={5}
                        value={text}
                        maxLength={POLICY_MAX}
                        placeholder={p.placeholder}
                        aria-invalid={err ? true : undefined}
                        aria-describedby={err ? `as-policy-${p.key}-error` : `as-policy-${p.key}-count`}
                        onChange={(e) => {
                          set("policies", { ...settings.policies, [p.key]: e.target.value });
                          clearError(`as-policy-${p.key}`);
                        }}
                        className={cn("w-full resize-y rounded-xl border bg-white p-3 text-[15px] text-[#14122B] outline-none focus:ring-2 placeholder:text-[#8A86A0]", err ? bad : ok)}
                      />
                      {err ? (
                        <p id={`as-policy-${p.key}-error`} role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
                          {err}
                        </p>
                      ) : (
                        <p id={`as-policy-${p.key}-count`} className="mt-1 text-right text-xs text-[#5B5B70]">
                          {text.length.toLocaleString("en-US")}/{POLICY_MAX.toLocaleString("en-US")}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>

        <Card id="as-add" Icon={Layers} title="Event Add-ons" description="Enable extra features for your event.">
          <ul className="space-y-2">
            {(
              [
                ["checkIn", "Check-In / Attendance", "Scan tickets and track attendance", QrCode],
                ["certificates", "Certificates", "Issue digital certificates to attendees", Award],
                ["survey", "Post-Event Survey", "Collect feedback after the event", BarChart3],
              ] as const
            ).map(([key, label, hint, Icon]) => (
              <li key={key} className="flex items-center gap-3 rounded-xl bg-[#F6F1FD] p-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-[#6A12B8]">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p id={`as-${key}-label`} className="font-bold leading-tight text-[#14122B]">
                    {label}
                  </p>
                  <p id={`as-${key}-hint`} className="text-xs text-[#5B5B70]">
                    {hint}
                  </p>
                </div>
                <Switch checked={settings[key]} onChange={(v) => set(key, v)} labelledBy={`as-${key}-label`} describedBy={`as-${key}-hint`} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          <ArrowLeft className="size-4" aria-hidden /> Back: Tickets
        </button>
        <button
          type="button"
          onClick={onNext}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
        >
          Next: Review &amp; Publish <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
