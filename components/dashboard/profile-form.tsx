"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Check, ChevronDown, ChevronRight, Globe, Users } from "lucide-react";

import { saveSettings } from "@/app/actions/settings";
import { profileSettings } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";
import { COUNTRY_CODES, type FieldErrors } from "@/lib/validation/organizer";
import { DESCRIPTION_MAX, HANDLE_PREFIX, ROLES, validateSettings, type SettingsValues } from "@/lib/validation/settings";

import { ImagePicker } from "./image-picker";

type Values = SettingsValues;

const FIELD_ORDER: (keyof Values)[] = ["fullName", "email", "phone", "role", "orgName", "handle", "description"];

const box = "rounded-xl border bg-white text-sm text-[#14122B] outline-none transition-shadow";
const boxOk = "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";
const boxBad = "border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/25";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-[#14122B]">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#5B5B70]">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, error?: string, hint?: string) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="text-xl font-extrabold text-[#14122B]">{children}</h3>;
}

export function ProfileForm() {
  const initial: Values = { ...profileSettings };
  const [saved, setSaved] = useState<Values>(initial);
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [photo, setPhoto] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [savedImages, setSavedImages] = useState<{ photo: string | null; logo: string | null }>({ photo: null, logo: null });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLFormElement>(null);

  // Free the browser's preview files when they are replaced or the page closes.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const dirty = JSON.stringify(values) !== JSON.stringify(saved) || photo !== savedImages.photo || logo !== savedImages.logo;

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => {
      if (!e[key as string]) return e;
      const { [key as string]: _drop, ...rest } = e;
      return rest;
    });
    setNotice(null);
  }

  function focusFirst(errs: FieldErrors) {
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (first) root.current?.querySelector<HTMLElement>(`#settings-${first}`)?.focus();
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateSettings(values);
    setErrors(found);
    if (Object.keys(found).length) return focusFirst(found);
    startTransition(async () => {
      const result = await saveSettings(values);
      if (!result.ok) {
        setErrors(result.errors);
        focusFirst(result.errors);
        return;
      }
      const imagesChanged = photo !== savedImages.photo || logo !== savedImages.logo;
      setSaved(values);
      setSavedImages({ photo, logo });
      setNotice(
        imagesChanged
          ? "Your details are saved. The new photo or logo is only a preview for now. It isn't uploaded yet."
          : "Your changes have been saved.",
      );
    });
  }

  function discard() {
    setValues(saved);
    setPhoto(savedImages.photo);
    setLogo(savedImages.logo);
    setErrors({});
    setPhotoError(null);
    setLogoError(null);
    setNotice(null);
  }

  const track = (url: string) => {
    urls.current.push(url);
    return url;
  };

  const e = errors;

  return (
    <form
      ref={root}
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="profile-title"
      className="rounded-2xl border border-[#E4DAF6] bg-white p-5 sm:p-8"
    >
      <h2 id="profile-title" className="text-2xl font-extrabold text-[#14122B] sm:text-3xl">
        Profile &amp; Organization
      </h2>
      <p className="mt-1 text-[#5B5B70]">Update your personal details and organization profile shown on your events.</p>

      <hr className="my-6 border-[#EFE8FA]" />

      <SectionTitle>Profile Information</SectionTitle>
      <div className="mt-5 flex flex-col gap-6 sm:flex-row">
        <div className="shrink-0">
          <ImagePicker
            label="Change profile photo"
            src={photo}
            rounded="rounded-full"
            size="size-32"
            onPick={(url) => setPhoto(track(url))}
            onError={setPhotoError}
            describedBy={photoError ? "photo-error" : undefined}
            fallback={
              <span aria-hidden className="grid size-full place-items-center bg-gradient-to-br from-[#6D28F2] to-[#B01DC9] text-4xl font-extrabold text-white">
                {values.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?"}
              </span>
            }
          />
          {photoError && (
            <p id="photo-error" role="alert" className="mt-2 max-w-32 text-xs font-medium text-[#B42318]">
              {photoError}
            </p>
          )}
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-4 md:grid-cols-2">
          <Field id="settings-fullName" label="Full Name" error={e.fullName}>
            <div className={cn(box, e.fullName ? boxBad : boxOk)}>
              <input
                id="settings-fullName"
                value={values.fullName}
                autoComplete="name"
                aria-invalid={e.fullName ? true : undefined}
                aria-describedby={describe("settings-fullName", e.fullName)}
                onChange={(ev) => set("fullName", ev.target.value)}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="settings-email" label="Email Address" error={e.email}>
            <div className={cn(box, e.email ? boxBad : boxOk)}>
              <input
                id="settings-email"
                type="email"
                value={values.email}
                autoComplete="email"
                aria-invalid={e.email ? true : undefined}
                aria-describedby={describe("settings-email", e.email)}
                onChange={(ev) => set("email", ev.target.value)}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="settings-phone" label="Phone Number" error={e.phone}>
            <div className={cn(box, "flex", e.phone ? boxBad : boxOk)}>
              <select
                aria-label="Country code"
                value={values.countryCode}
                onChange={(ev) => set("countryCode", ev.target.value)}
                className="h-11 shrink-0 cursor-pointer rounded-l-xl border-r border-[#E4DAF6] bg-[#F6F1FD] pl-3 pr-2 font-semibold outline-none"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
              <input
                id="settings-phone"
                type="tel"
                value={values.phone}
                autoComplete="tel-national"
                aria-invalid={e.phone ? true : undefined}
                aria-describedby={describe("settings-phone", e.phone)}
                onChange={(ev) => set("phone", ev.target.value)}
                className="h-11 w-0 min-w-0 flex-1 rounded-r-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="settings-role" label="Role" error={e.role}>
            <div className={cn(box, "relative", e.role ? boxBad : boxOk)}>
              <select
                id="settings-role"
                value={values.role}
                aria-invalid={e.role ? true : undefined}
                onChange={(ev) => set("role", ev.target.value as Values["role"])}
                className="h-11 w-full cursor-pointer appearance-none rounded-xl bg-transparent px-3.5 pr-9 outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#5B5B70]" aria-hidden />
            </div>
          </Field>
        </div>
      </div>

      <hr className="my-8 border-[#EFE8FA]" />

      <SectionTitle>Organization Details</SectionTitle>
      <div className="mt-5 flex flex-col gap-6 sm:flex-row">
        <div className="shrink-0">
          <ImagePicker
            label="Change organization logo"
            src={logo}
            rounded="rounded-2xl"
            size="size-32"
            onPick={(url) => setLogo(track(url))}
            onError={setLogoError}
            describedBy={logoError ? "logo-error" : undefined}
            fallback={
              <span className="grid size-full place-items-center bg-gradient-to-br from-[#3E0A78] to-[#6A12B8]">
                <Image src="/brand/convena-mark.png" alt="" width={64} height={64} className="size-16 object-contain" />
              </span>
            }
          />
          {logoError && (
            <p id="logo-error" role="alert" className="mt-2 max-w-32 text-xs font-medium text-[#B42318]">
              {logoError}
            </p>
          )}
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-4 md:grid-cols-2">
          <Field id="settings-orgName" label="Organization Name" error={e.orgName}>
            <div className={cn(box, e.orgName ? boxBad : boxOk)}>
              <input
                id="settings-orgName"
                value={values.orgName}
                autoComplete="organization"
                aria-invalid={e.orgName ? true : undefined}
                aria-describedby={describe("settings-orgName", e.orgName)}
                onChange={(ev) => set("orgName", ev.target.value)}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="settings-handle" label="Organization Handle (URL)" error={e.handle} hint="This is the address of your public organizer page. Letters, numbers, hyphens and underscores only.">
            <div className={cn(box, "flex", e.handle ? boxBad : boxOk)}>
              <span className="grid shrink-0 place-items-center rounded-l-xl border-r border-[#E4DAF6] bg-[#F6F1FD] px-3 font-medium text-[#4A4862]">{HANDLE_PREFIX}</span>
              <input
                id="settings-handle"
                value={values.handle}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={e.handle ? true : undefined}
                aria-describedby={describe("settings-handle", e.handle, "hint")}
                onChange={(ev) => set("handle", ev.target.value.toLowerCase())}
                className="h-11 w-0 min-w-0 flex-1 rounded-r-xl bg-transparent px-3 outline-none"
              />
            </div>
          </Field>
          <div className="md:col-span-2">
            <Field id="settings-description" label="Organization Description" error={e.description}>
              <div className={cn(box, e.description ? boxBad : boxOk)}>
                <textarea
                  id="settings-description"
                  rows={3}
                  maxLength={DESCRIPTION_MAX}
                  value={values.description}
                  aria-invalid={e.description ? true : undefined}
                  aria-describedby={describe("settings-description", e.description)}
                  onChange={(ev) => set("description", ev.target.value)}
                  className="block w-full resize-y rounded-xl bg-transparent px-3.5 pb-1 pt-3 outline-none"
                />
                <p className="px-3.5 pb-2 text-right text-xs text-[#5B5B70]" aria-live="polite">
                  {values.description.length}/{DESCRIPTION_MAX}
                </p>
              </div>
            </Field>
          </div>
        </div>
      </div>

      <hr className="my-8 border-[#EFE8FA]" />

      <SectionTitle>Organization Settings</SectionTitle>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 min-[1600px]:grid-cols-3">
        <div className="flex gap-3 rounded-2xl border border-[#E4DAF6] p-4">
          <Users className="mt-0.5 size-7 shrink-0 text-[#6A12B8]" strokeWidth={1.75} aria-hidden />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <p id="show-org-label" className="text-sm font-bold leading-snug text-[#14122B]">
                Show Organization on Event Pages
              </p>
              <button
                type="button"
                role="switch"
                aria-checked={values.showOnEventPages}
                aria-labelledby="show-org-label"
                aria-describedby="show-org-desc"
                onClick={() => set("showOnEventPages", !values.showOnEventPages)}
                className={cn(
                  "relative h-6 w-11 shrink-0 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2",
                  values.showOnEventPages ? "bg-[#6A12B8]" : "bg-[#CFC7DE]",
                )}
              >
                <span aria-hidden className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", values.showOnEventPages ? "left-[1.375rem]" : "left-0.5")} />
              </button>
            </div>
            <p id="show-org-desc" className="mt-1.5 text-xs leading-relaxed text-[#5B5B70]">
              Display your organization name and profile on your events.
            </p>
          </div>
        </div>

        <Link href="/dashboard/settings/verification" className="group flex gap-3 rounded-2xl border border-[#E4DAF6] p-4 outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <BadgeCheck className="mt-0.5 size-7 shrink-0 text-[#6A12B8]" strokeWidth={1.75} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[#14122B]">Request Verification</span>
            <span className="mt-1.5 block text-xs leading-relaxed text-[#5B5B70]">Get a verified badge to build trust and credibility.</span>
          </span>
          <ChevronRight className="mt-0.5 size-5 shrink-0 text-[#14122B]" aria-hidden />
        </Link>

        <Link href="/dashboard/settings/domain" className="group flex gap-3 rounded-2xl border border-[#E4DAF6] p-4 outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
          <Globe className="mt-0.5 size-7 shrink-0 text-[#6A12B8]" strokeWidth={1.75} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-[#14122B]">Custom Domain</span>
            <span className="mt-1.5 block text-xs leading-relaxed text-[#5B5B70]">Use your own domain for your event pages (e.g. events.sarelo.ng).</span>
          </span>
          <ChevronRight className="mt-0.5 size-5 shrink-0 text-[#14122B]" aria-hidden />
        </Link>
      </div>

      <hr className="my-8 border-[#EFE8FA]" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="status" aria-live="polite" className="min-w-0 flex-1 text-sm">
          {notice ? (
            <p className="flex items-start gap-2 font-medium text-[#0B7A3B]">
              <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
            </p>
          ) : dirty ? (
            <p className="text-[#5B5B70]">You have unsaved changes.</p>
          ) : null}
        </div>
        <div className="flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={discard}
            disabled={!dirty || pending}
            className="h-12 rounded-xl border border-[#E4DAF6] bg-white px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Discard Changes
          </button>
          <button
            type="submit"
            disabled={!dirty || pending}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? (
              "Saving…"
            ) : (
              <>
                <Check className="size-4" aria-hidden /> Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
