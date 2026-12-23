"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown, ImageIcon, Link2, Map, MapPin, Tag, Upload, Users, Video, type LucideIcon } from "lucide-react";

import { createEvent } from "@/app/actions/events";
import type { EventCategory } from "@/lib/dashboard-data";
import { createClient } from "@/lib/supabase/client";
import { lagosNow } from "@/lib/time";
import {
  checkBanner,
  DESC_MAX,
  EMPTY_EVENT,
  EVENT_CATEGORIES,
  EVENT_FIELD_ORDER,
  EVENT_FORMATS,
  LINK_MAX,
  TIME_SLOTS,
  TITLE_MAX,
  VENUE_MAX,
  validateEvent,
  type EventValues,
} from "@/lib/validation/event";
import { DEFAULT_SETTINGS, validateEventSettings, type AdditionalSettings } from "@/lib/validation/event-settings";
import { DEFAULT_TICKETS, DEFAULT_TICKET_SETTINGS, ticketTotals, validateTickets, type TicketDraft, type TicketSettings } from "@/lib/validation/tickets";
import { cn } from "@/lib/utils";

import { AdditionalSettingsStep } from "./additional-settings-step";
import { EventPreview, QuickTips } from "./event-preview";
import { EventSummaryPanel } from "./event-summary-panel";
import { ReviewStep } from "./review-step";
import { bad, control, DateField, describe, Field, IconSelect, ok, Req, TimeSelect } from "./event-fields";
import { CATEGORY } from "./event-visuals";
import { RichTextEditor } from "./rich-text";
import { TicketsPreviewPanel } from "./tickets-preview-panel";
import { TicketsStep } from "./tickets-step";

/** Which step an error key belongs to. */
function errorStep(errs: Record<string, string>) {
  const keys = Object.keys(errs).filter((k) => errs[k]);
  if (keys.some((k) => !k.startsWith("tk-") && !k.startsWith("as-"))) return 1;
  if (keys.some((k) => k.startsWith("tk-") && k !== "tk-limit")) return 2;
  return 3;
}

const STEPS = ["Event Details", "Tickets", "Additional Settings", "Review & Publish"];

export function CreateEventForm() {
  const [values, setValues] = useState<EventValues>(EMPTY_EVENT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ url: string; name: string } | null>(null);
  const [step, setStep] = useState(1);
  const [tickets, setTickets] = useState<TicketDraft[]>(DEFAULT_TICKETS);
  const [ticketSettings, setTicketSettings] = useState<TicketSettings>(DEFAULT_TICKET_SETTINGS);
  const [settings, setSettings] = useState<AdditionalSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const bannerUrl = useRef<string | null>(null);
  const router = useRouter();
  // The chosen file, and where it ended up in Storage once uploaded (kept so a retry doesn't upload it twice).
  const bannerFile = useRef<File | null>(null);
  const bannerPath = useRef<string | null>(null);

  useEffect(() => () => {
    if (bannerUrl.current) URL.revokeObjectURL(bannerUrl.current);
  }, []);

  useEffect(() => {
    if (status) statusRef.current?.scrollIntoView({ block: "nearest" });
  }, [status]);

  function set<K extends keyof EventValues>(key: K, value: EventValues[K]) {
    setStatus(null);
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] || e.form ? { ...e, [key]: "", form: "" } : e));
  }

  function focusKey(key: string | undefined) {
    if (!key) return;
    const id = key.startsWith("tk-") || key.startsWith("as-") ? key : `ev-${key}`;
    setTimeout(() => document.getElementById(id)?.focus(), 0);
  }

  function showErrors(errs: Record<string, string>, atStep: number) {
    const keys = Object.keys(errs).filter((k) => errs[k]);
    setErrors(errs);
    setStep(atStep);
    setStatus({ tone: "error", text: keys.length === 1 ? "Fix the highlighted field to continue." : `Fix the ${keys.length} highlighted fields to continue.` });
    focusKey(atStep === 1 ? (EVENT_FIELD_ORDER.find((k) => errs[k]) ?? keys[0]) : keys[0]);
  }

  function clearError(key: string) {
    setStatus(null);
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
  }

  function pickBanner(file: File | undefined) {
    if (!file) return;
    const problem = checkBanner(file);
    if (problem) {
      setErrors((e) => ({ ...e, banner: problem }));
      return;
    }
    if (bannerUrl.current) URL.revokeObjectURL(bannerUrl.current);
    const url = URL.createObjectURL(file);
    bannerUrl.current = url;
    bannerFile.current = file;
    bannerPath.current = null;
    setBanner({ url, name: file.name });
    setStatus(null);
    setErrors((e) => ({ ...e, banner: "" }));
  }

  function removeBanner() {
    if (bannerUrl.current) URL.revokeObjectURL(bannerUrl.current);
    bannerUrl.current = null;
    bannerFile.current = null;
    bannerPath.current = null;
    setBanner(null);
  }

  /** Sales end at the event's start unless the organizer picked something else. */
  function withSalesDefaults(t: TicketSettings): TicketSettings {
    if (t.salesEndDate || !values.startDate) return t;
    return { ...t, salesEndDate: values.startDate, salesEndTime: values.startTime };
  }

  /** The attendee limit is edited on both steps 2 and 3. Its error belongs to step 3. */
  function stepErrors(n: number, t: TicketSettings) {
    if (n === 1) return validateEvent(values, "publish", lagosNow(), !!banner);
    const all = validateTickets(tickets, t, values);
    const limit = all["tk-limit"];
    delete all["tk-limit"];
    if (n === 2) return all;
    return { ...validateEventSettings(settings), ...(limit ? { "tk-limit": limit } : {}) };
  }

  function goTo(target: number) {
    if (target <= step) {
      setStep(target);
      return;
    }
    const t = withSalesDefaults(ticketSettings);
    if (t !== ticketSettings) setTicketSettings(t);
    for (let n = 1; n < Math.min(target, 4); n++) {
      const errs = stepErrors(n, t);
      if (Object.keys(errs).length) {
        showErrors(errs, n);
        return;
      }
    }
    setErrors({});
    setStatus(null);
    setStep(target);
  }

  function submit(intent: "draft" | "publish") {
    if (pending) return;
    const t = withSalesDefaults(ticketSettings);
    if (t !== ticketSettings) setTicketSettings(t);
    const first = intent === "draft" ? validateEvent(values, "draft", lagosNow(), !!banner) : stepErrors(1, t);
    if (Object.keys(first).length) {
      showErrors(first, 1);
      return;
    }
    if (intent === "publish") {
      for (const n of [2, 3]) {
        const errs = stepErrors(n, t);
        if (Object.keys(errs).length) {
          showErrors(errs, n);
          return;
        }
      }
    }
    setErrors({});
    setStatus(null);
    startTransition(async () => {
      // Upload the banner straight to Storage (the file never goes through the server action).
      if (bannerFile.current && !bannerPath.current) {
        const supabase = createClient();
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) {
          setStatus({ tone: "error", text: "Your session has expired. Log in again to save this event." });
          return;
        }
        const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[bannerFile.current.type] ?? "jpg";
        const path = `${auth.user.id}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("event-banners").upload(path, bannerFile.current, { contentType: bannerFile.current.type, cacheControl: "31536000" });
        if (error) {
          setErrors((e) => ({ ...e, banner: "The banner couldn't be uploaded. Try again or choose another image." }));
          setStatus({ tone: "error", text: "The banner couldn't be uploaded. Try again." });
          return;
        }
        bannerPath.current = path;
      }
      const result = await createEvent({ status: intent, values, hasBanner: !!banner, bannerPath: bannerPath.current, tickets, ticketSettings: t, settings });
      if (!result.ok) {
        if (result.errors.form) setStatus({ tone: "error", text: result.errors.form });
        else showErrors(result.errors, errorStep(result.errors));
        return;
      }
      setStatus({ tone: "ok", text: intent === "draft" ? "Your draft has been saved." : result.inReview ? "Your event was submitted for review." : "Your event is published." });
      // Back to the list, so a second click can't create the same event again.
      router.push(`/dashboard/events?created=${intent === "draft" ? "draft" : result.inReview ? "review" : "published"}${intent === "draft" ? "" : `&share=${encodeURIComponent(result.slug)}`}`);
    });
  }

  const showVenue = values.format !== "online";
  const showLink = values.format === "online" || values.format === "hybrid";
  const category = EVENT_CATEGORIES.find((c) => c.value === values.category);
  const CategoryIcon = category ? CATEGORY[category.value as EventCategory].Icon : Tag;
  const FormatIcon = values.format === "online" ? Video : Users;

  return (
    <div className="mx-auto grid max-w-[96rem] grid-cols-[minmax(0,1fr)] items-start gap-6 min-[1280px]:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
      <form
        id="event-form"
        noValidate
        aria-label="Create event"
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          submit(submitter?.value === "publish" ? "publish" : "draft");
        }}
        onKeyDown={(e) => {
          // Enter in a text box shouldn't save or publish by accident.
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
        }}
        className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6"
      >
        <ol className="grid grid-cols-4" aria-label="Steps">
          {STEPS.map((name, i) => {
            const n = i + 1;
            const done = step > n;
            const current = step === n;
            return (
              <li key={name} className="relative">
                {i > 0 && <span aria-hidden className={cn("absolute left-[-50%] top-5 h-0.5 w-full", step >= n ? "bg-[#6D28F2]" : "bg-[#E4DAF6]")} />}
                <button
                  type="button"
                  onClick={() => goTo(n)}
                  aria-current={current ? "step" : undefined}
                  className="relative z-10 flex w-full flex-col items-center gap-2 rounded-lg px-1 pb-1 outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                >
                  <span
                    className={cn(
                      "grid size-10 place-items-center rounded-full border-2 text-base font-extrabold",
                      current || done ? "border-[#6D28F2] bg-[#6D28F2] text-white" : "border-[#E4DAF6] bg-white text-[#14122B]",
                      current && "ring-4 ring-[#6D28F2]/15",
                    )}
                  >
                    {done ? <Check className="size-5" aria-hidden /> : n}
                    <span className="sr-only">{done ? " (completed)" : ""}</span>
                  </span>
                  <span className={cn("text-center text-xs font-semibold leading-tight sm:text-sm", current ? "text-[#14122B]" : "text-[#4A4862]")}>{name}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <hr className="mt-5 border-[#EFE8FA]" />

        <div ref={statusRef} role={status?.tone === "error" ? "alert" : "status"} aria-live="polite">
          {status && (
            <p className={cn("mt-5 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium", status.tone === "ok" ? "bg-[#E4F7EE] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
              {status.tone === "ok" && <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />} {status.text}
            </p>
          )}
        </div>

        {step === 1 ? (
          <div className="mt-5 space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-[#14122B]">Event Details</h2>
              <p className="text-[#5B5B70]">Add the basic information about your event.</p>
            </div>

            <Field id="ev-title" label="Event Title" required error={errors.title}>
              <input
                id="ev-title"
                value={values.title}
                maxLength={TITLE_MAX}
                autoComplete="off"
                placeholder="e.g. Techfest 2027"
                aria-required
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={describe("ev-title", errors.title)}
                onChange={(e) => set("title", e.target.value)}
                className={cn(control, "px-4", errors.title ? bad : ok)}
              />
            </Field>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
              <Field id="ev-category" label="Event Category" required error={errors.category}>
                <IconSelect id="ev-category" Icon={CategoryIcon} value={values.category} onChange={(v) => set("category", v)} placeholder="Choose a category" options={EVENT_CATEGORIES} error={errors.category} />
              </Field>
              <Field id="ev-format" label="Event Format" required error={errors.format}>
                <IconSelect id="ev-format" Icon={FormatIcon} value={values.format} onChange={(v) => set("format", v)} placeholder="Choose a format" options={EVENT_FORMATS} error={errors.format} />
              </Field>
            </div>

            <Field id="ev-description" label="Event Description" required error={errors.description}>
              <RichTextEditor id="ev-description" value={values.description} onChange={(v) => set("description", v)} max={DESC_MAX} invalid={!!errors.description} describedBy={describe("ev-description", errors.description)} />
            </Field>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-2">
              {(
                [
                  ["Start Date & Time", "startDate", "startTime"],
                  ["End Date & Time", "endDate", "endTime"],
                ] as const
              ).map(([label, dateKey, timeKey]) => (
                <fieldset key={dateKey} className="min-w-0">
                  <legend className="mb-1.5 text-sm font-bold text-[#14122B]">
                    {label}
                    <Req />
                  </legend>
                  <div className="grid grid-cols-[minmax(0,1fr)_6.75rem] gap-2">
                    <div>
                      <label htmlFor={`ev-${dateKey}`} className="sr-only">
                        {label.replace("& Time", "")} date
                      </label>
                      <DateField id={`ev-${dateKey}`} value={values[dateKey]} onChange={(v) => set(dateKey, v)} error={errors[dateKey]} />
                    </div>
                    <div>
                      <label htmlFor={`ev-${timeKey}`} className="sr-only">
                        {label.replace("& Time", "")} time
                      </label>
                      <TimeSelect id={`ev-${timeKey}`} value={values[timeKey]} onChange={(v) => set(timeKey, v)} error={errors[timeKey]} />
                    </div>
                  </div>
                  {(errors[dateKey] || errors[timeKey]) && (
                    <p id={`ev-${errors[dateKey] ? dateKey : timeKey}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                      {errors[dateKey] || errors[timeKey]}
                    </p>
                  )}
                </fieldset>
              ))}
            </div>
            <p className="-mt-2 text-xs text-[#5B5B70]">Times are in Lagos time (WAT).</p>

            {showVenue && (
              <Field id="ev-venue" label="Venue" required error={errors.venue}>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#14122B]" aria-hidden />
                  <input
                    id="ev-venue"
                    value={values.venue}
                    maxLength={VENUE_MAX}
                    autoComplete="off"
                    placeholder="e.g. Fountain University Auditorium, Osogbo, Osun State"
                    aria-required
                    aria-invalid={errors.venue ? true : undefined}
                    aria-describedby={describe("ev-venue", errors.venue)}
                    onChange={(e) => set("venue", e.target.value)}
                    className={cn(control, "pl-11 pr-14", errors.venue ? bad : ok)}
                  />
                  {values.venue.trim() ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(values.venue.trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Find this venue on a map (opens in a new tab)"
                      className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                    >
                      <Map className="size-5" aria-hidden />
                    </a>
                  ) : (
                    <Map className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-[#B9B2C9]" aria-hidden />
                  )}
                </div>
              </Field>
            )}

            {showLink && (
              <Field id="ev-link" label={values.format === "online" ? "Event Link" : "Online Link (optional)"} required={values.format === "online"} error={errors.link} hint="Shown to attendees after they register.">
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#14122B]" aria-hidden />
                  <input
                    id="ev-link"
                    type="url"
                    inputMode="url"
                    value={values.link}
                    maxLength={LINK_MAX}
                    autoComplete="off"
                    placeholder="https://meet.example.com/your-event"
                    aria-required={values.format === "online"}
                    aria-invalid={errors.link ? true : undefined}
                    aria-describedby={describe("ev-link", errors.link, "x")}
                    onChange={(e) => set("link", e.target.value)}
                    className={cn(control, "pl-11 pr-4", errors.link ? bad : ok)}
                  />
                </div>
              </Field>
            )}

            <div>
              <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-dashed p-4", errors.banner ? "border-[#B42318] bg-[#FFF8F7]" : "border-[#B79BF0] bg-[#FBF8FF]")}>
                {banner ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
                  <img src={banner.url} alt="" className="h-14 w-28 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#6D28F2]">
                    <ImageIcon className="size-7" aria-hidden />
                  </span>
                )}
                <div className="min-w-0 flex-1 basis-52">
                  <p id="ev-banner-label" className="font-bold text-[#14122B]">
                    Event Banner
                    <Req />
                  </p>
                  {banner ? (
                    <p className="truncate text-sm text-[#4A4862]">{banner.name}</p>
                  ) : (
                    <p id="ev-banner-hint" className="text-sm text-[#4A4862]">
                      Upload a banner for your event
                      <br />
                      (Recommended: 1920 × 960px, JPG or PNG)
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  {banner && (
                    <button type="button" onClick={removeBanner} className="h-11 rounded-xl px-4 text-sm font-bold text-[#B42318] outline-none hover:bg-[#FFE3E1] focus-visible:ring-2 focus-visible:ring-[#B42318]">
                      Remove
                    </button>
                  )}
                  <button
                    id="ev-banner"
                    type="button"
                    aria-describedby={errors.banner ? "ev-banner-error" : "ev-banner-label"}
                    onClick={() => fileInput.current?.click()}
                    className="flex h-11 items-center gap-2 rounded-xl border border-[#6D28F2] bg-white px-5 text-sm font-bold text-[#5B1FD1] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
                  >
                    <Upload className="size-4" aria-hidden /> {banner ? "Replace" : "Upload Banner"}
                  </button>
                </div>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  tabIndex={-1}
                  aria-hidden
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    pickBanner(file);
                  }}
                />
              </div>
              {errors.banner && (
                <p id="ev-banner-error" role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
                  {errors.banner}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => goTo(2)}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2"
              >
                Continue <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        ) : step === 2 ? (
          <TicketsStep
            tickets={tickets}
            setTickets={setTickets}
            settings={ticketSettings}
            setSettings={setTicketSettings}
            errors={errors}
            clearError={clearError}
            onBack={() => setStep(1)}
            onNext={() => goTo(3)}
          />
        ) : step === 3 ? (
          <AdditionalSettingsStep
            settings={settings}
            setSettings={(fn) => setSettings(fn)}
            ticketSettings={ticketSettings}
            setTicketSettings={(fn) => setTicketSettings(fn)}
            ticketQuantity={ticketTotals(tickets, ticketSettings.paid).quantity}
            errors={errors}
            clearError={clearError}
            onBack={() => setStep(2)}
            onNext={() => goTo(4)}
          />
        ) : (
          <ReviewStep
            values={values}
            tickets={tickets}
            ticketSettings={ticketSettings}
            settings={settings}
            pending={pending}
            onEdit={(n) => setStep(n)}
            onBack={() => setStep(3)}
            onPublish={() => submit("publish")}
          />
        )}
      </form>

      <div className="space-y-6">
        {step === 2 ? (
          <TicketsPreviewPanel values={values} bannerUrl={banner?.url ?? null} tickets={tickets} paid={ticketSettings.paid} />
        ) : step === 3 ? (
          <EventSummaryPanel values={values} bannerUrl={banner?.url ?? null} tickets={tickets} ticketSettings={ticketSettings} settings={settings} />
        ) : step === 4 ? (
          <EventPreview values={values} bannerUrl={banner?.url ?? null} tickets={tickets} paid={ticketSettings.paid} />
        ) : (
          <>
            <EventPreview values={values} bannerUrl={banner?.url ?? null} />
            <QuickTips />
          </>
        )}
      </div>
    </div>
  );
}
