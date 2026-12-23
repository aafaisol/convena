"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, ExternalLink, ImageIcon, Link2, Loader2, Map, MapPin, Tag, Upload, Users, Video } from "lucide-react";

import { updateEvent } from "@/app/actions/events";
import type { EventCategory } from "@/lib/dashboard-data";
import type { EditableEvent } from "@/lib/event-edit";
import { createClient } from "@/lib/supabase/client";
import {
  checkBanner,
  DESC_MAX,
  EVENT_CATEGORIES,
  EVENT_FIELD_ORDER,
  EVENT_FORMATS,
  LINK_MAX,
  TITLE_MAX,
  VENUE_MAX,
  type EventValues,
} from "@/lib/validation/event";
import { lagosNow } from "@/lib/time";
import { validateEvent } from "@/lib/validation/event";
import { cn } from "@/lib/utils";

import { EventPreview } from "./event-preview";
import { bad, control, DateField, describe, Field, IconSelect, ok, Req, TimeSelect } from "./event-fields";
import { CATEGORY } from "./event-visuals";
import { RichTextEditor } from "./rich-text";

const STATUS: Record<string, { label: string; tone: string }> = {
  published: { label: "Published", tone: "bg-[#D3F2E2] text-[#0B7A3B]" },
  ongoing: { label: "Ongoing", tone: "bg-[#D3F2E2] text-[#0B7A3B]" },
  completed: { label: "Completed", tone: "bg-[#ECEBF2] text-[#4A4862]" },
  draft: { label: "Draft", tone: "bg-[#ECEBF2] text-[#4A4862]" },
  pending_review: { label: "In review", tone: "bg-[#FFF1D6] text-[#9A5B00]" },
  cancelled: { label: "Cancelled", tone: "bg-[#FFE3E1] text-[#B42318]" },
};

export function EditEventForm({ event }: { event: EditableEvent }) {
  const router = useRouter();
  const [values, setValues] = useState<EventValues>(event.values);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<{ url: string; name: string } | null>(event.bannerUrl ? { url: event.bannerUrl, name: "Current banner" } : null);
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const bannerUrl = useRef<string | null>(null);
  const bannerFile = useRef<File | null>(null);
  const bannerPath = useRef<string | null>(null);

  const cancelled = event.status === "cancelled";
  const isDraft = event.status === "draft";
  const badge = STATUS[event.status] ?? STATUS.draft;
  const isPublic = ["published", "ongoing", "completed"].includes(event.status);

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

  function showErrors(errs: Record<string, string>) {
    const keys = Object.keys(errs).filter((k) => errs[k]);
    setErrors(errs);
    setStatus({ tone: "error", text: keys.length === 1 ? "Fix the highlighted field to continue." : `Fix the ${keys.length} highlighted fields to continue.` });
    const first = EVENT_FIELD_ORDER.find((k) => errs[k]) ?? keys[0];
    setTimeout(() => document.getElementById(`ev-${first}`)?.focus(), 0);
  }

  function submit(intent: "save" | "publish") {
    if (pending || cancelled) return;
    const mode = isDraft && intent === "save" ? "draft" : "publish";
    const errs = validateEvent(values, mode, lagosNow(), !!banner);
    // A start time that hasn't changed doesn't have to be in the future (the event may be under way or over).
    const unchanged = values.startDate === event.values.startDate && values.startTime === event.values.startTime;
    if (unchanged && errs.startDate === "The event must start in the future") delete errs.startDate;
    if (Object.keys(errs).length) return showErrors(errs);
    setErrors({});
    setStatus(null);
    startTransition(async () => {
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
      const result = await updateEvent({ slug: event.slug, intent, values, hasBanner: !!banner, bannerPath: bannerPath.current, keepBanner: !!banner && !bannerFile.current });
      if (!result.ok) {
        if (result.errors.form) setStatus({ tone: "error", text: result.errors.form });
        else showErrors(result.errors);
        return;
      }
      if (result.published) {
        router.push(`/dashboard/events?created=${result.inReview ? "review" : "published"}&share=${encodeURIComponent(result.slug)}`);
        return;
      }
      setStatus({ tone: "ok", text: "Your changes are saved." });
      router.refresh();
    });
  }

  const showVenue = values.format !== "online";
  const showLink = values.format === "online" || values.format === "hybrid";
  const category = EVENT_CATEGORIES.find((c) => c.value === values.category);
  const CategoryIcon = category ? CATEGORY[category.value as EventCategory].Icon : Tag;
  const FormatIcon = values.format === "online" ? Video : Users;

  return (
    <div className="mx-auto max-w-[96rem] space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Link href="/dashboard/events" aria-label="Back to events" className="mt-6 grid size-10 shrink-0 place-items-center rounded-full text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <ArrowLeft className="size-6" aria-hidden />
          </Link>
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="text-sm text-[#5B5B70]">
              <Link href="/dashboard/events" className="hover:text-[#14122B] hover:underline">Events</Link> <span aria-hidden>›</span> <span className="font-bold text-[#14122B]">Edit</span>
            </nav>
            <h1 className="mt-1 flex flex-wrap items-center gap-3 text-3xl font-extrabold tracking-tight text-[#14122B]">
              Edit Event <span className={cn("rounded-full px-3 py-1 text-xs font-bold", badge.tone)}>{badge.label}</span>
            </h1>
            <p className="text-[#3A3852]">Update the details of your event. Manage tickets from the Tickets page.</p>
          </div>
        </div>
        {isPublic && (
          <Link href={`/events/${event.slug}`} target="_blank" className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#E4DAF6] bg-white px-5 font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
            <ExternalLink className="size-5" aria-hidden /> View public page
          </Link>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 min-[1280px]:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <form
          noValidate
          aria-label="Edit event"
          onSubmit={(e) => {
            e.preventDefault();
            const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
            submit(submitter?.value === "publish" ? "publish" : "save");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
          }}
          className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6"
        >
          <div ref={statusRef} role={status?.tone === "error" ? "alert" : "status"} aria-live="polite">
            {status && (
              <p className={cn("mb-5 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium", status.tone === "ok" ? "bg-[#E4F7EE] text-[#0B7A3B]" : "bg-[#FFE3E1] text-[#B42318]")}>
                {status.tone === "ok" && <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />} {status.text}
              </p>
            )}
            {cancelled && <p className="mb-5 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">This event was cancelled, so it can no longer be edited.</p>}
          </div>

          <fieldset disabled={cancelled || pending} className="min-w-0 space-y-5 border-0 p-0">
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


          </fieldset>

          <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-[#EFE8FA] pt-5">
            <Link href="/dashboard/events" className="inline-flex h-12 items-center rounded-xl border border-[#E4DAF6] px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">Cancel</Link>
            <button type="submit" value="save" disabled={cancelled || pending} className={cn("inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60", isDraft ? "border border-[#6D28F2] bg-white text-[#5B1FD1] hover:bg-[#F1EAFE]" : "bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] text-white hover:opacity-90")}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {isDraft ? "Save draft" : "Save changes"}
            </button>
            {isDraft && (
              <button type="submit" value="publish" disabled={cancelled || pending} className="inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:opacity-60">
                Publish event
              </button>
            )}
          </div>
        </form>

        <EventPreview values={values} bannerUrl={banner?.url ?? null} />
      </div>
    </div>
  );
}
