"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Image from "next/image";
import { Check, ChevronDown, ImageOff, Trash2, Upload } from "lucide-react";

import { saveGeneralSettings } from "@/app/actions/admin-settings";
import { Switch } from "@/components/dashboard/switch";
import { CURRENCIES, DATE_FORMATS, TIMEZONES } from "@/lib/preferences-config";
import { cn } from "@/lib/utils";
import { checkFavicon, checkLogo, TAGLINE_MAX, validateGeneralSettings, type GeneralSettingsValues } from "@/lib/validation/admin-settings";
import { COUNTRY_CODES, type FieldErrors } from "@/lib/validation/organizer";

type Values = GeneralSettingsValues;

/** PLACEHOLDER saved settings. Load these from the platform_settings row once it exists. */
const SAVED: Values = {
  platformName: "Convena",
  tagline: "Create, Manage and Attend Events Seamlessly",
  supportEmail: "support@convena.com",
  countryCode: "+234",
  supportPhone: "803 456 7890",
  currency: "NGN",
  timezone: "Africa/Lagos",
  dateFormat: "dd-mmm-yyyy",
  allowRegistration: true,
  allowEventCreation: true,
  requireVerification: true,
};

/** "default" is the built-in Convena artwork; a string is a browser preview of a file just picked; null means removed. */
type Asset = "default" | string | null;

const FIELD_ORDER: (keyof Values)[] = ["platformName", "tagline", "supportEmail", "supportPhone"];

const box = "rounded-xl border bg-white text-sm text-[#14122B] outline-none transition-shadow";
const boxOk = "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";
const boxBad = "border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/25";
const outlineBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-white px-4 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50";

function Field({ id, label, required, error, hint, children }: { id: string; label: string; required?: boolean; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-[#14122B]">
        {label}
        {required && (
          <span aria-hidden className="text-[#B42318]">
            {" "}
            *
          </span>
        )}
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

const describe = (id: string, error?: string, hint?: boolean) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

function NigeriaFlag() {
  return (
    <span aria-hidden className="inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10">
      <span className="w-2 bg-[#008751]" />
      <span className="w-2 bg-white" />
      <span className="w-2 bg-[#008751]" />
    </span>
  );
}

function SelectBox({ id, label, value, onChange, flag, children }: { id: string; label: string; value: string; onChange: (value: string) => void; flag?: boolean; children: ReactNode }) {
  return (
    <Field id={id} label={label}>
      <div className={cn(box, boxOk, "relative flex items-center")}>
        {flag && <span className="pointer-events-none absolute left-3.5"><NigeriaFlag /></span>}
        <select id={id} value={value} onChange={(ev) => onChange(ev.target.value)} className={cn("h-11 w-full cursor-pointer appearance-none rounded-xl bg-transparent pr-9 outline-none", flag ? "pl-12" : "pl-3.5")}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" aria-hidden />
      </div>
    </Field>
  );
}

/** A logo or favicon: a preview, Change and Remove. The file is only previewed in the browser until uploads exist. */
function AssetField({
  id,
  label,
  value,
  onPick,
  onRemove,
  check,
  accept,
  hint,
  error,
  onError,
  changeLabel,
  preview,
  fallback,
}: {
  id: string;
  label: string;
  value: Asset;
  onPick: (url: string) => void;
  onRemove: () => void;
  check: (file: File) => string | null;
  accept: string;
  hint: string;
  error: string | null;
  onError: (message: string | null) => void;
  changeLabel: string;
  preview: string;
  fallback: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <p id={`${id}-label`} className="mb-1.5 text-sm font-bold text-[#14122B]">
        {label}
      </p>
      <div className="flex flex-wrap items-start gap-4">
        <div className={cn("grid place-items-center overflow-hidden border border-dashed border-[#D9C9F7] bg-[#FBF8FF]", preview)}>
          {value === null ? (
            <span className="grid place-items-center gap-1 text-xs text-[#5B5B70]">
              <ImageOff className="size-6" aria-hidden /> None
            </span>
          ) : value === "default" ? (
            fallback
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
            <img src={value} alt={`${label} preview`} className="size-full object-contain p-2" />
          )}
        </div>
        <div className="flex min-w-[10rem] flex-1 flex-col gap-2.5 sm:max-w-[13rem]">
          <button
            type="button"
            aria-describedby={`${id}-hint`}
            onClick={() => input.current?.click()}
            className={cn(outlineBtn, "border-[#D9C9F7] text-[#14122B] hover:bg-[#F6F1FD]")}
          >
            <Upload className="size-4" aria-hidden /> {changeLabel}
          </button>
          <button type="button" onClick={onRemove} disabled={value === null} className={cn(outlineBtn, "border-[#F3C3BF] bg-[#FFF5F4] text-[#B42318] hover:bg-[#FFE3E1]")}>
            <Trash2 className="size-4" aria-hidden /> Remove
          </button>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept={accept}
        aria-labelledby={`${id}-label`}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const problem = check(file);
          onError(problem);
          if (!problem) onPick(URL.createObjectURL(file));
        }}
      />
      <p id={`${id}-hint`} className="mt-2 text-xs text-[#5B5B70]">
        {hint}
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

const TOGGLES: { key: "allowRegistration" | "allowEventCreation" | "requireVerification"; label: string; text: string }[] = [
  { key: "allowRegistration", label: "Allow User Registration", text: "Let new users create accounts on Convena." },
  { key: "allowEventCreation", label: "Allow Event Creation", text: "Allow verified organizers to create events." },
  { key: "requireVerification", label: "Require Organizer Verification", text: "New organizers must be verified before publishing events." },
];

export function AdminGeneralSettings() {
  const [saved, setSaved] = useState<Values>(SAVED);
  const [values, setValues] = useState<Values>(SAVED);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [logo, setLogo] = useState<Asset>("default");
  const [favicon, setFavicon] = useState<Asset>("default");
  const [savedAssets, setSavedAssets] = useState<{ logo: Asset; favicon: Asset }>({ logo: "default", favicon: "default" });
  const [logoError, setLogoError] = useState<string | null>(null);
  const [faviconError, setFaviconError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLFormElement>(null);

  // Free the browser's preview files when the page closes.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const track = (url: string) => {
    urls.current.push(url);
    return url;
  };

  const assetsChanged = logo !== savedAssets.logo || favicon !== savedAssets.favicon;
  const dirty = JSON.stringify(values) !== JSON.stringify(saved) || assetsChanged;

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
    if (first) root.current?.querySelector<HTMLElement>(`#general-${first}`)?.focus();
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateGeneralSettings(values);
    setErrors(found);
    if (Object.keys(found).length) return focusFirst(found);
    startTransition(async () => {
      const result = await saveGeneralSettings(values);
      if (!result.ok) {
        setErrors(result.errors);
        focusFirst(result.errors);
        return;
      }
      const changedAssets = assetsChanged;
      setSaved(values);
      setSavedAssets({ logo, favicon });
      setNotice(changedAssets ? "Your settings are saved. The new logo or favicon is only a preview for now. It isn't uploaded yet." : "Your changes have been saved.");
    });
  }

  function discard() {
    setValues(saved);
    setLogo(savedAssets.logo);
    setFavicon(savedAssets.favicon);
    setErrors({});
    setLogoError(null);
    setFaviconError(null);
    setNotice(null);
  }

  const e = errors;

  return (
    <form ref={root} onSubmit={onSubmit} noValidate aria-label="General settings">
      <h3 className="text-xl font-extrabold text-[#14122B]">Platform Information</h3>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-8 xl:grid-cols-2">
        <div className="space-y-4">
          <Field id="general-platformName" label="Platform Name" required error={e.platformName}>
            <div className={cn(box, e.platformName ? boxBad : boxOk)}>
              <input
                id="general-platformName"
                value={values.platformName}
                autoComplete="off"
                aria-required="true"
                aria-invalid={e.platformName ? true : undefined}
                aria-describedby={describe("general-platformName", e.platformName)}
                onChange={(ev) => set("platformName", ev.target.value)}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="general-tagline" label="Platform Tagline" error={e.tagline}>
            <div className={cn(box, e.tagline ? boxBad : boxOk)}>
              <input
                id="general-tagline"
                value={values.tagline}
                maxLength={TAGLINE_MAX + 20}
                aria-invalid={e.tagline ? true : undefined}
                aria-describedby={describe("general-tagline", e.tagline)}
                onChange={(ev) => set("tagline", ev.target.value)}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="general-supportEmail" label="Support Email" error={e.supportEmail}>
            <div className={cn(box, e.supportEmail ? boxBad : boxOk)}>
              <input
                id="general-supportEmail"
                type="email"
                value={values.supportEmail}
                autoComplete="off"
                aria-invalid={e.supportEmail ? true : undefined}
                aria-describedby={describe("general-supportEmail", e.supportEmail)}
                onChange={(ev) => set("supportEmail", ev.target.value)}
                className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
          <Field id="general-supportPhone" label="Support Phone" error={e.supportPhone}>
            <div className={cn(box, "flex items-center", e.supportPhone ? boxBad : boxOk)}>
              <span className="flex h-11 shrink-0 items-center gap-2 rounded-l-xl border-r border-[#E4DAF6] bg-[#F6F1FD] pl-3 pr-1">
                {values.countryCode === "+234" && <NigeriaFlag />}
                <span className="relative flex items-center">
                  <select
                    aria-label="Country code"
                    value={values.countryCode}
                    onChange={(ev) => set("countryCode", ev.target.value)}
                    className="h-11 cursor-pointer appearance-none bg-transparent pr-6 font-semibold outline-none"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code} title={c.label}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-1.5 size-4 text-[#5B5B70]" aria-hidden />
                </span>
              </span>
              <input
                id="general-supportPhone"
                type="tel"
                value={values.supportPhone}
                autoComplete="off"
                aria-invalid={e.supportPhone ? true : undefined}
                aria-describedby={describe("general-supportPhone", e.supportPhone)}
                onChange={(ev) => set("supportPhone", ev.target.value)}
                className="h-11 w-0 min-w-0 flex-1 rounded-r-xl bg-transparent px-3.5 outline-none"
              />
            </div>
          </Field>
        </div>

        <div className="space-y-7">
          <AssetField
            id="general-logo"
            label="Platform Logo"
            value={logo}
            onPick={(url) => {
              setLogo(track(url));
              setNotice(null);
            }}
            onRemove={() => {
              setLogo(null);
              setLogoError(null);
              setNotice(null);
            }}
            check={checkLogo}
            accept="image/png,image/svg+xml,image/jpeg,image/webp,.svg"
            hint="Recommended: PNG or SVG, at least 512 × 512px."
            error={logoError}
            onError={setLogoError}
            changeLabel="Change Logo"
            preview="h-28 w-full max-w-[16rem] rounded-2xl sm:w-64"
            fallback={<Image src="/brand/convena-logo.png" alt="Convena logo" width={640} height={173} className="h-auto w-44" />}
          />
          <AssetField
            id="general-favicon"
            label="Favicon"
            value={favicon}
            onPick={(url) => {
              setFavicon(track(url));
              setNotice(null);
            }}
            onRemove={() => {
              setFavicon(null);
              setFaviconError(null);
              setNotice(null);
            }}
            check={checkFavicon}
            accept="image/png,image/x-icon,image/vnd.microsoft.icon,.ico"
            hint="Recommended: 32 × 32px (PNG or ICO)."
            error={faviconError}
            onError={setFaviconError}
            changeLabel="Change Favicon"
            preview="size-20 rounded-2xl"
            fallback={
              <span className="grid size-full place-items-center bg-gradient-to-br from-[#3E0A78] to-[#6A12B8]">
                <Image src="/brand/convena-mark.png" alt="Convena favicon" width={40} height={42} className="h-10 w-auto" />
              </span>
            }
          />
        </div>
      </div>

      <hr className="my-8 border-[#EFE8FA]" />

      <h3 className="text-xl font-extrabold text-[#14122B]">Platform Preferences</h3>
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 xl:grid-cols-2">
        <div className="space-y-4">
          <SelectBox id="general-currency" label="Default Currency" value={values.currency} onChange={(v) => set("currency", v as Values["currency"])} flag={values.currency === "NGN"}>
            {CURRENCIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </SelectBox>
          <SelectBox id="general-timezone" label="Default Timezone" value={values.timezone} onChange={(v) => set("timezone", v as Values["timezone"])}>
            {TIMEZONES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectBox>
          <SelectBox id="general-dateFormat" label="Date Format" value={values.dateFormat} onChange={(v) => set("dateFormat", v as Values["dateFormat"])}>
            {DATE_FORMATS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </SelectBox>
        </div>

        <ul className="divide-y divide-[#EFE8FA] self-start">
          {TOGGLES.map((t) => (
            <li key={t.key} className="flex items-center justify-between gap-4 py-4 first:pt-0">
              <div className="min-w-0">
                <p id={`${t.key}-label`} className="font-bold text-[#14122B]">
                  {t.label}
                </p>
                <p id={`${t.key}-desc`} className="mt-0.5 text-sm text-[#5B5B70]">
                  {t.text}
                </p>
              </div>
              <Switch checked={values[t.key]} onChange={(v) => set(t.key, v)} labelledBy={`${t.key}-label`} describedBy={`${t.key}-desc`} />
            </li>
          ))}
        </ul>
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
