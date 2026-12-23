"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftRight, CheckCircle2, ChevronDown, FileText, Eye, Info, Layers, Lock, Plus, SlidersHorizontal, Tag, Ticket, Users, CalendarDays, type LucideIcon } from "lucide-react";

import { createTicketType, updateTicketType } from "@/app/actions/tickets";
import { SALES_TIME_SLOTS } from "@/lib/validation/tickets";
import {
  ADVANCED_FIELDS,
  defaultsFor,
  eventWindow,
  TT_CATEGORIES,
  TT_DESC_MAX,
  TT_FIELD_ORDER,
  TT_NAME_MAX,
  TT_NOTE_MAX,
  toNum,
  validateTicketType,
  type EventWindow,
  type TicketCategory,
  type TicketTypeValues,
} from "@/lib/validation/ticket-type";
import { cn } from "@/lib/utils";

import { bad, control, DateField, describe, Field, IconSelect, ok, Req, TimeSelect } from "./event-fields";
import { useDashboardData } from "./dashboard-data";
import { EventSelect } from "./event-select";
import { Switch } from "./switch";
import { CATEGORY_ICON, TicketCardPreview } from "./ticket-card-preview";

const digits = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 9);
  return d ? Number(d).toLocaleString("en-US") : "";
};
const plain = (v: string) => v.replace(/\D/g, "").slice(0, 3);

function Section({ id, Icon, title, description }: { id: string; Icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
        <Icon className="size-6" aria-hidden />
      </span>
      <div>
        <h2 id={id} className="text-lg font-extrabold leading-tight text-[#14122B]">
          {title}
        </h2>
        <p className="text-sm text-[#5B5B70]">{description}</p>
      </div>
    </div>
  );
}

/** A small "i" that shows its text on hover and keyboard focus. */
function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex align-middle">
      <button type="button" aria-label={`More info: ${text}`} className="grid size-5 place-items-center rounded-full text-[#5B5B70] outline-none hover:text-[#14122B] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
        <Info className="size-4" aria-hidden />
      </button>
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden w-52 -translate-x-1/2 rounded-lg bg-[#14122B] px-3 py-2 text-xs font-normal leading-snug text-white shadow-lg group-focus-within:block group-hover:block">
        {text}
      </span>
    </span>
  );
}

function OptionRow({ id, Icon, label, tip, checked, onChange, children }: { id: string; Icon: LucideIcon; label: string; tip: string; checked: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <Icon className="size-5 shrink-0 text-[#6A12B8]" aria-hidden />
        <p id={`${id}-label`} className="min-w-0 flex-1 font-semibold text-[#14122B]">
          {label} <InfoTip text={tip} />
        </p>
        <Switch checked={checked} onChange={onChange} labelledBy={`${id}-label`} />
      </div>
      {checked && children}
    </li>
  );
}

/** Present when an existing ticket type is being edited. */
export type EditTicketInfo = {
  id: string;
  /** Raw database status: "hidden" is a draft */
  status: string;
  /** Tickets already issued */
  sold: number;
  hasAccessCode: boolean;
  initialValues: TicketTypeValues;
  window: EventWindow;
  /** Names of the event's other ticket types */
  takenNames: string[];
};

export function CreateTicketForm({ initialSlug, edit }: { initialSlug: string; edit?: EditTicketInfo }) {
  const { ticketEvents, allEvents } = useDashboardData();
  const eventOf = (s: string) => allEvents.find((e) => e.slug === s);
  const [slug, setSlug] = useState(initialSlug);
  const [values, setValues] = useState<TicketTypeValues>(() => edit?.initialValues ?? defaultsFor(eventOf(initialSlug)));
  const [removeCode, setRemoveCode] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string; done?: boolean } | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const statusRef = useRef<HTMLDivElement>(null);

  const w = edit ? edit.window : eventWindow(eventOf(slug));
  const isDraftTicket = !edit || edit.status === "hidden";

  useEffect(() => {
    if (status) statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [status]);

  function set<K extends keyof TicketTypeValues>(key: K, value: TicketTypeValues[K]) {
    setStatus(null);
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] || e.form ? { ...e, [key]: "", form: "" } : e));
  }

  function changeEvent(next: string) {
    // Sales end follows the event unless the organizer moved it.
    const before = defaultsFor(eventOf(slug));
    const after = defaultsFor(eventOf(next));
    setSlug(next);
    setStatus(null);
    setErrors({});
    setValues((v) => (v.salesEndDate === before.salesEndDate && v.salesEndTime === before.salesEndTime ? { ...v, salesEndDate: after.salesEndDate, salesEndTime: after.salesEndTime } : v));
  }

  function pickCategory(category: string) {
    const label = TT_CATEGORIES.find((c) => c.value === category)?.label ?? "";
    setStatus(null);
    setValues((v) => {
      const previous = TT_CATEGORIES.find((c) => c.value === v.category)?.label ?? "";
      // Fill the name from the category only while it's empty or still the previous category's name.
      const name = !v.name.trim() || v.name === previous ? label : v.name;
      return { ...v, category: category as TicketCategory, name };
    });
    setErrors((e) => ({ ...e, category: "", name: "" }));
  }

  function fail(errs: Record<string, string>) {
    const keys = Object.keys(errs).filter((k) => errs[k]);
    setErrors(errs);
    if (keys.some((k) => ADVANCED_FIELDS.includes(k))) setAdvanced(true);
    setStatus({ tone: "error", text: keys.length === 1 ? "Fix the highlighted field to continue." : `Fix the ${keys.length} highlighted fields to continue.` });
    const first = TT_FIELD_ORDER.find((k) => errs[k]) ?? keys[0];
    setTimeout(() => document.getElementById(`tt-${first}`)?.focus(), 0);
  }

  function submit(intent: "draft" | "publish") {
    if (pending) return;
    // Editing a ticket that is already on sale always needs the full set of details.
    const mode = edit && !isDraftTicket ? "publish" : intent;
    const errs = validateTicketType(values, mode, { window: w, takenNames: edit ? edit.takenNames : (ticketEvents.find((t) => t.slug === slug)?.types.map((t) => t.name) ?? []) });
    if (edit && !values.unlimited && !errs.quantity) {
      const qty = toNum(values.quantity);
      if (!Number.isNaN(qty) && qty < edit.sold) errs.quantity = `${edit.sold.toLocaleString("en-US")} already sold, so use at least ${edit.sold.toLocaleString("en-US")}`;
    }
    if (Object.keys(errs).length) {
      fail(errs);
      return;
    }
    setErrors({});
    setStatus(null);
    startTransition(async () => {
      const result = edit ? await updateTicketType({ id: edit.id, intent: isDraftTicket ? intent : "publish", values, removeAccessCode: removeCode }) : await createTicketType({ intent, slug, values });
      if (!result.ok) {
        if (result.errors.form) setStatus({ tone: "error", text: result.errors.form });
        else fail(result.errors);
        return;
      }
      router.refresh();
      setStatus({ tone: "ok", done: true, text: edit ? (isDraftTicket && intent === "publish" ? "Your ticket is now on sale." : "Your changes are saved.") : intent === "draft" ? "Your draft ticket has been saved." : "Your ticket type has been created." });
      if (edit) setRemoveCode(false);
    });
  }

  function addAnother() {
    setValues(defaultsFor(eventOf(slug)));
    setErrors({});
    setStatus(null);
    setAdvanced(false);
    setTimeout(() => document.getElementById("tt-name")?.focus(), 0);
  }

  const CategoryIcon = CATEGORY_ICON[values.category];
  const timeCls = "grid grid-cols-[minmax(0,1fr)_6.75rem] gap-2";

  return (
    <form
      noValidate
      aria-label={edit ? "Edit ticket type" : "Create ticket type"}
      onSubmit={(e) => {
        e.preventDefault();
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        submit(submitter?.value === "draft" ? "draft" : "publish");
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
      }}
      className="mx-auto max-w-[96rem] space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <p className="max-w-xl text-[#4A4862]">
          {edit ? "Change the details of this ticket type for " : "Add a new ticket type for "}
          <strong className="font-bold text-[#14122B]">{w.title}</strong>. {edit ? (edit.sold > 0 ? `${edit.sold.toLocaleString("en-US")} already sold. Price changes only affect new orders.` : "You can change the price, quantity and other details.") : "You can set the price, quantity and other details."}
        </p>
        {!edit && (
          <div className="w-full sm:w-96">
            <EventSelect slugs={ticketEvents.map((t) => t.slug)} value={slug} onChange={changeEvent} />
          </div>
        )}
      </div>

      <div ref={statusRef} role={status?.tone === "error" ? "alert" : "status"} aria-live="polite">
        {status && (
          <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3.5 py-2.5 text-sm font-medium", status.tone === "ok" ? "bg-[#E4F7EE] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
            {status.tone === "ok" && <CheckCircle2 className="size-4 shrink-0" aria-hidden />} {status.text}
            {status.done && (
              <span className="flex gap-3 font-bold">
                <Link href={`/dashboard/tickets?event=${slug}`} className="underline underline-offset-2">
                  Back to tickets
                </Link>
                {!edit && (
                  <button type="button" onClick={addAnother} className="underline underline-offset-2">
                    Add another
                  </button>
                )}
              </span>
            )}
          </p>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 min-[1280px]:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 space-y-6">
          <div className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
            <section aria-labelledby="tt-details" className="space-y-5">
              <Section id="tt-details" Icon={Ticket} title="Ticket Details" description="Basic information about this ticket type." />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
                <Field id="tt-name" label="Ticket Name" required error={errors.name}>
                  <input
                    id="tt-name"
                    value={values.name}
                    maxLength={TT_NAME_MAX}
                    autoComplete="off"
                    placeholder="e.g. VIP"
                    aria-required
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={describe("tt-name", errors.name)}
                    onChange={(e) => set("name", e.target.value)}
                    className={cn(control, "px-4", errors.name ? bad : ok)}
                  />
                </Field>
                <div>
                  <label htmlFor="tt-category" className="mb-1.5 block text-sm font-bold text-[#14122B]">
                    Ticket Category <InfoTip text="Groups similar tickets and sets the icon shown on the ticket." />
                  </label>
                  <IconSelect id="tt-category" Icon={CategoryIcon} value={values.category} onChange={pickCategory} placeholder="Choose a category" options={TT_CATEGORIES} error={errors.category} />
                  {errors.category && (
                    <p id="tt-category-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                      {errors.category}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="tt-description" className="mb-1.5 block text-sm font-bold text-[#14122B]">
                  Description
                </label>
                <textarea
                  id="tt-description"
                  rows={3}
                  value={values.description}
                  maxLength={TT_DESC_MAX}
                  placeholder="What does this ticket include?"
                  aria-invalid={errors.description ? true : undefined}
                  aria-describedby={errors.description ? "tt-description-error" : "tt-description-count"}
                  onChange={(e) => set("description", e.target.value)}
                  className={cn("w-full resize-y rounded-xl border bg-white p-3.5 text-[15px] font-medium text-[#14122B] outline-none focus:ring-2 placeholder:font-normal placeholder:text-[#8A86A0]", errors.description ? bad : ok)}
                />
                {errors.description ? (
                  <p id="tt-description-error" role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
                    {errors.description}
                  </p>
                ) : (
                  <p id="tt-description-count" className="mt-1 text-right text-sm text-[#5B5B70]">
                    {values.description.length} / {TT_DESC_MAX}
                  </p>
                )}
              </div>
            </section>

            <hr className="my-6 border-[#EFE8FA]" />

            <section aria-labelledby="tt-pricing" className="space-y-5">
              <Section id="tt-pricing" Icon={Layers} title="Pricing & Quantity" description="Set the price and number of tickets available." />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex h-8 items-center">
                    <label htmlFor="tt-price" className="text-sm font-bold text-[#14122B]">
                      Price (₦)
                      <Req />
                    </label>
                  </div>
                  <input
                    id="tt-price"
                    inputMode="numeric"
                    autoComplete="off"
                    value={values.price}
                    placeholder="e.g. 5,000"
                    aria-required
                    aria-invalid={errors.price ? true : undefined}
                    aria-describedby={errors.price ? "tt-price-error" : "tt-price-hint"}
                    onChange={(e) => set("price", digits(e.target.value))}
                    className={cn(control, "px-4", errors.price ? bad : ok)}
                  />
                  {errors.price ? (
                    <p id="tt-price-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                      {errors.price}
                    </p>
                  ) : (
                    <p id="tt-price-hint" className="mt-1.5 text-xs text-[#5B5B70]">
                      Enter 0 for a free ticket.
                    </p>
                  )}
                </div>
                <div>
                  <div className="mb-1.5 flex h-8 items-center justify-between gap-3">
                    <label htmlFor="tt-quantity" className="text-sm font-bold text-[#14122B]">
                      Quantity Available
                      {!values.unlimited && <Req />}
                    </label>
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#14122B]">
                      <Switch checked={values.unlimited} onChange={(v) => set("unlimited", v)} labelledBy="tt-unlimited-label" />
                      <span id="tt-unlimited-label">Unlimited</span>
                      <InfoTip text="No cap on how many of this ticket can be sold." />
                    </span>
                  </div>
                  <input
                    id="tt-quantity"
                    inputMode="numeric"
                    autoComplete="off"
                    disabled={values.unlimited}
                    value={values.unlimited ? "" : values.quantity}
                    placeholder={values.unlimited ? "Unlimited" : "e.g. 50"}
                    aria-required={!values.unlimited}
                    aria-invalid={errors.quantity ? true : undefined}
                    aria-describedby={describe("tt-quantity", errors.quantity)}
                    onChange={(e) => set("quantity", digits(e.target.value))}
                    className={cn(control, "px-4 disabled:bg-[#F6F1FD]", errors.quantity ? bad : ok)}
                  />
                  {errors.quantity && (
                    <p id="tt-quantity-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                      {errors.quantity}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <hr className="my-6 border-[#EFE8FA]" />

            <section aria-labelledby="tt-sales" className="space-y-5">
              <Section id="tt-sales" Icon={CalendarDays} title="Sales Period" description="Choose when this ticket will be available for purchase. Leave the start empty to open sales when you create it." />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[1700px]:grid-cols-2">
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-sm font-bold text-[#14122B]">Sales Start</legend>
                  <div className={timeCls}>
                    <div>
                      <label htmlFor="tt-salesStartDate" className="sr-only">
                        Sales start date
                      </label>
                      <DateField id="tt-salesStartDate" value={values.salesStartDate} onChange={(v) => set("salesStartDate", v)} />
                    </div>
                    <div>
                      <label htmlFor="tt-salesStartTime" className="sr-only">
                        Sales start time
                      </label>
                      <TimeSelect id="tt-salesStartTime" slots={SALES_TIME_SLOTS} value={values.salesStartTime} onChange={(v) => set("salesStartTime", v)} />
                    </div>
                  </div>
                </fieldset>
                <fieldset className="min-w-0">
                  <legend className="mb-1.5 text-sm font-bold text-[#14122B]">
                    Sales End
                    <Req />
                  </legend>
                  <div className={timeCls}>
                    <div>
                      <label htmlFor="tt-salesEndDate" className="sr-only">
                        Sales end date
                      </label>
                      <DateField id="tt-salesEndDate" value={values.salesEndDate} onChange={(v) => set("salesEndDate", v)} error={errors.salesEndDate} />
                    </div>
                    <div>
                      <label htmlFor="tt-salesEndTime" className="sr-only">
                        Sales end time
                      </label>
                      <TimeSelect id="tt-salesEndTime" slots={SALES_TIME_SLOTS} value={values.salesEndTime} onChange={(v) => set("salesEndTime", v)} error={errors.salesEndDate} />
                    </div>
                  </div>
                  {errors.salesEndDate && (
                    <p id="tt-salesEndDate-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                      {errors.salesEndDate}
                    </p>
                  )}
                </fieldset>
              </div>
              <p className="-mt-2 text-xs text-[#5B5B70]">Times are in Lagos time (WAT).</p>
            </section>
          </div>

          <section aria-label="Advanced options" className="rounded-2xl border border-[#E4DAF6] bg-white">
            <button
              type="button"
              aria-expanded={advanced}
              aria-controls="tt-advanced-panel"
              onClick={() => setAdvanced((a) => !a)}
              className="flex w-full items-center gap-3 rounded-2xl p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:px-6"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6A12B8]">
                <SlidersHorizontal className="size-6" aria-hidden />
              </span>
              <span className="flex-1 text-lg font-extrabold text-[#14122B]">Advanced Options</span>
              <ChevronDown className={cn("size-5 shrink-0 text-[#14122B] transition-transform", advanced && "rotate-180")} aria-hidden />
            </button>
            {advanced && (
              <div id="tt-advanced-panel" className="grid grid-cols-[minmax(0,1fr)] gap-5 border-t border-[#EFE8FA] p-4 sm:p-6">
                <Field id="tt-accessCode" label="Access Code (optional)" error={errors.accessCode} hint={edit?.hasAccessCode && !removeCode ? "This ticket has an access code. Type a new one to replace it, or leave this empty to keep it." : "Only people with this code can see and buy this ticket."}>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#14122B]" aria-hidden />
                    <input
                      id="tt-accessCode"
                      value={values.accessCode}
                      maxLength={20}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="e.g. EARLY2027"
                      aria-invalid={errors.accessCode ? true : undefined}
                      aria-describedby={describe("tt-accessCode", errors.accessCode, "x")}
                      onChange={(e) => set("accessCode", e.target.value.replace(/\s/g, ""))}
                      className={cn(control, "pl-11 pr-4", errors.accessCode ? bad : ok)}
                    />
                  </div>
                </Field>
                {edit?.hasAccessCode && (
                  <label className="flex items-center gap-2 text-sm font-semibold text-[#14122B]">
                    <input type="checkbox" checked={removeCode} onChange={(e) => { setStatus(null); setRemoveCode(e.target.checked); }} className="size-4 accent-[#6D28F2]" />
                    Remove the access code (anyone can buy this ticket)
                  </label>
                )}
                <div>
                  <label htmlFor="tt-note" className="mb-1.5 block text-sm font-bold text-[#14122B]">
                    Note to Buyers (optional)
                  </label>
                  <textarea
                    id="tt-note"
                    rows={3}
                    value={values.note}
                    maxLength={TT_NOTE_MAX}
                    placeholder="Shown in the buyer's confirmation email, e.g. where to collect merchandise."
                    aria-invalid={errors.note ? true : undefined}
                    aria-describedby={errors.note ? "tt-note-error" : undefined}
                    onChange={(e) => set("note", e.target.value)}
                    className={cn("w-full resize-y rounded-xl border bg-white p-3.5 text-[15px] font-medium text-[#14122B] outline-none focus:ring-2 placeholder:font-normal placeholder:text-[#8A86A0]", errors.note ? bad : ok)}
                  />
                  {errors.note && (
                    <p id="tt-note-error" role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
                      {errors.note}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <section aria-labelledby="tt-preview" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
            <Section id="tt-preview" Icon={Eye} title="Ticket Preview" description="This is how the ticket will appear to attendees." />
            <div className="mt-4">
              <TicketCardPreview name={values.name} category={values.category} description={values.description} price={values.price} earlyBirdPrice={values.earlyBird ? values.earlyBirdPrice : undefined} seed={`${slug}${values.name}${values.price}`} />
            </div>
          </section>

          <section aria-labelledby="tt-options" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-5">
            <Section id="tt-options" Icon={SlidersHorizontal} title="Ticket Options" description="Additional settings for this ticket." />
            <ul className="mt-3 divide-y divide-[#EFE8FA]">
              <OptionRow id="tt-eb" Icon={Tag} label="Enable early bird pricing" tip="Offer a lower price until a cut-off date." checked={values.earlyBird} onChange={(v) => set("earlyBird", v)}>
                <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 pl-8">
                  <Field id="tt-earlyBirdPrice" label="Early bird price (₦)" required error={errors.earlyBirdPrice}>
                    <input
                      id="tt-earlyBirdPrice"
                      inputMode="numeric"
                      autoComplete="off"
                      value={values.earlyBirdPrice}
                      placeholder="e.g. 3,500"
                      aria-required
                      aria-invalid={errors.earlyBirdPrice ? true : undefined}
                      aria-describedby={describe("tt-earlyBirdPrice", errors.earlyBirdPrice)}
                      onChange={(e) => set("earlyBirdPrice", digits(e.target.value))}
                      className={cn(control, "h-11 px-4", errors.earlyBirdPrice ? bad : ok)}
                    />
                  </Field>
                  <fieldset>
                    <legend className="mb-1.5 text-sm font-bold text-[#14122B]">
                      Early bird ends
                      <Req />
                    </legend>
                    <div className="grid grid-cols-[minmax(0,1fr)_6.75rem] gap-2">
                      <div>
                        <label htmlFor="tt-earlyBirdEndDate" className="sr-only">
                          Early bird end date
                        </label>
                        <DateField id="tt-earlyBirdEndDate" value={values.earlyBirdEndDate} onChange={(v) => set("earlyBirdEndDate", v)} error={errors.earlyBirdEndDate} />
                      </div>
                      <div>
                        <label htmlFor="tt-earlyBirdEndTime" className="sr-only">
                          Early bird end time
                        </label>
                        <TimeSelect id="tt-earlyBirdEndTime" slots={SALES_TIME_SLOTS} value={values.earlyBirdEndTime} onChange={(v) => set("earlyBirdEndTime", v)} error={errors.earlyBirdEndDate} />
                      </div>
                    </div>
                    {errors.earlyBirdEndDate && (
                      <p id="tt-earlyBirdEndDate-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                        {errors.earlyBirdEndDate}
                      </p>
                    )}
                  </fieldset>
                </div>
              </OptionRow>

              <OptionRow id="tt-limit" Icon={Users} label="Set purchase limit per order" tip="Limit how many of this ticket one buyer can get in a single order." checked={values.limitOn} onChange={(v) => set("limitOn", v)}>
                <div className="mt-3 flex flex-wrap items-start gap-x-5 gap-y-3 pl-8">
                  {(
                    [
                      ["minPerOrder", "Minimum"],
                      ["maxPerOrder", "Maximum"],
                    ] as const
                  ).map(([key, label]) => (
                    <div key={key}>
                      <div className="flex items-center gap-2">
                        <label htmlFor={`tt-${key}`} className="text-sm text-[#14122B]">
                          {label}
                        </label>
                        <input
                          id={`tt-${key}`}
                          inputMode="numeric"
                          autoComplete="off"
                          value={values[key]}
                          aria-invalid={errors[key] ? true : undefined}
                          aria-describedby={errors[key] ? `tt-${key}-error` : undefined}
                          onChange={(e) => set(key, plain(e.target.value))}
                          className={cn(control, "h-11 w-20 px-3 text-center", errors[key] ? bad : ok)}
                        />
                      </div>
                      {errors[key] && (
                        <p id={`tt-${key}-error`} role="alert" className="mt-1 max-w-[11rem] text-sm font-medium text-[#B42318]">
                          {errors[key]}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </OptionRow>

              <OptionRow id="tt-approval" Icon={Lock} label="Require approval for this ticket" tip="Review and approve each purchase before the ticket is issued." checked={values.approval} onChange={(v) => set("approval", v)} />
              <OptionRow id="tt-transfers" Icon={ArrowLeftRight} label="Allow ticket transfers" tip="Let buyers pass their ticket to someone else." checked={values.transfers} onChange={(v) => set("transfers", v)} />
            </ul>
          </section>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DAF6] pt-5">
        <Link href={`/dashboard/tickets?event=${slug}`} className="flex h-12 items-center rounded-xl border border-[#E4DAF6] bg-white px-7 text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          Cancel
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {isDraftTicket && (
            <button
              type="submit"
              value="draft"
              disabled={pending}
              className="flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:opacity-60"
            >
              <FileText className="size-[18px]" aria-hidden /> {edit ? "Save draft" : "Save as Draft"}
            </button>
          )}
          <button
            type="submit"
            value="publish"
            disabled={pending}
            className="flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {!edit && <Plus className="size-[18px]" aria-hidden />} {pending ? (edit ? "Saving\u2026" : "Creating\u2026") : edit ? (isDraftTicket ? "Publish ticket" : "Save changes") : "Create Ticket"}
          </button>
        </div>
      </div>
    </form>
  );
}
