"use client";

import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { Check, ChevronDown, CloudUpload, Menu, Trash2 } from "lucide-react";

import { saveBranding } from "@/app/actions/admin-branding";
import { BRAND_FONTS, contrastRatio } from "@/lib/admin-branding-config";
import { jakarta } from "@/lib/fonts";
import { cn } from "@/lib/utils";
import { HEX, validateBranding, type BrandingValues } from "@/lib/validation/admin-branding";
import { checkFavicon, checkLogo, TAGLINE_MAX } from "@/lib/validation/admin-settings";
import { checkImage } from "@/lib/validation/settings";
import type { FieldErrors } from "@/lib/validation/organizer";

type Values = Omit<BrandingValues, "hasLogo">;

/** PLACEHOLDER saved branding. Load these from the platform_settings row once it exists. */
const SAVED: Values = {
  platformName: "Convena",
  tagline: "Create, Manage and Attend Events Seamlessly",
  primary: "#6A00CC",
  secondary: "#A855F7",
  accent: "#EC4899",
  background: "#F8F6FF",
  fontFamily: "plus-jakarta-sans",
};

/** "default" is the built-in Convena artwork; a string is a browser preview of a file just picked; null means none. */
type Asset = "default" | string | null;
type Assets = { logo: Asset; favicon: Asset; emailHeader: Asset; socialPreview: Asset };
const SAVED_ASSETS: Assets = { logo: "default", favicon: "default", emailHeader: null, socialPreview: null };

const FIELD_ORDER = ["platformName", "tagline", "primary", "secondary", "accent", "background", "fontFamily"] as const;

const box = "rounded-xl border bg-white text-sm text-[#14122B] outline-none transition-shadow";
const boxOk = "border-[#E4DAF6] focus-within:border-[#6D28F2] focus-within:ring-2 focus-within:ring-[#6D28F2]/25";
const boxBad = "border-[#B42318] focus-within:ring-2 focus-within:ring-[#B42318]/25";

function Field({ id, label, required, error, hint, children }: { id: string; label: string; required?: boolean; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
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

function Heading({ title, text }: { title: string; text?: string }) {
  return (
    <div>
      <h3 className="text-xl font-extrabold text-[#14122B]">{title}</h3>
      {text && <p className="mt-0.5 text-sm text-[#5B5B70]">{text}</p>}
    </div>
  );
}

function ColorField({ id, label, value, error, onChange, hint }: { id: string; label: string; value: string; error?: string; onChange: (value: string) => void; hint?: string }) {
  const valid = HEX.test(value);
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <div className={cn(box, "flex items-center gap-2 px-2", error ? boxBad : boxOk)}>
        <label className="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-md border border-black/10" style={{ background: valid ? value : "#ffffff" }}>
          <span className="sr-only">{label} picker</span>
          <input type="color" value={valid ? value.toLowerCase() : "#000000"} onChange={(ev) => onChange(ev.target.value.toUpperCase())} className="absolute inset-0 size-full cursor-pointer opacity-0" />
        </label>
        <input
          id={id}
          value={value}
          maxLength={7}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describe(id, error, !!hint)}
          onChange={(ev) => {
            const raw = ev.target.value.trim().toUpperCase();
            onChange(raw && !raw.startsWith("#") ? `#${raw}` : raw);
          }}
          className="h-11 w-0 min-w-0 flex-1 bg-transparent font-medium tracking-wide outline-none"
        />
      </div>
    </Field>
  );
}

/** A picture with a trash button to take it away. When empty it becomes an upload button. */
function PreviewTile({ label, value, onPick, onRemove, check, accept, onError, size, children }: { label: string; value: Asset; onPick: (url: string) => void; onRemove: () => void; check: (file: File) => string | null; accept: string; onError: (message: string | null) => void; size: string; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => input.current?.click()}
        aria-label={value === null ? `Upload ${label.toLowerCase()}` : `Change ${label.toLowerCase()}`}
        className={cn("grid w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-[#D9C9F7] bg-[#FBF8FF] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]", size)}
      >
        {value === null ? (
          <span className="grid place-items-center gap-1 px-2 text-center text-xs font-semibold text-[#6A12B8]">
            <CloudUpload className="size-6" aria-hidden /> Upload
          </span>
        ) : value === "default" ? (
          children
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
          <img src={value} alt={`${label} preview`} className="size-full object-contain p-2" />
        )}
      </button>
      {value !== null && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${label.toLowerCase()}`}
          className="absolute right-1.5 top-1.5 grid size-8 place-items-center rounded-lg border border-[#F3C3BF] bg-[#FFF5F4] text-[#B42318] outline-none hover:bg-[#FFE3E1] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={accept}
        aria-label={label}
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
    </div>
  );
}

function AssetUpload({ label, size, value, error, onPick, onRemove, onError }: { label: string; size: string; value: Asset; error: string | null; onPick: (url: string) => void; onRemove: () => void; onError: (message: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-3 rounded-2xl border border-[#E4DAF6] bg-[#FBF8FF] p-3">
        <button
          type="button"
          onClick={() => input.current?.click()}
          aria-label={value ? `Change ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
          className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-[#D9C9F7] bg-white text-[#6A12B8] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
            <img src={value} alt={`${label} preview`} className="size-full object-cover" />
          ) : (
            <CloudUpload className="size-7" aria-hidden />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[#14122B]">{label}</p>
          <p className="text-xs text-[#5B5B70]">Recommended: {size}</p>
          {value && (
            <button type="button" onClick={onRemove} className="mt-1 rounded text-xs font-bold text-[#B42318] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[#6D28F2]">
              Remove
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={label}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            const problem = checkImage(file);
            onError(problem);
            if (!problem) onPick(URL.createObjectURL(file));
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
    </div>
  );
}

export function AdminBranding() {
  const [saved, setSaved] = useState<Values>(SAVED);
  const [values, setValues] = useState<Values>(SAVED);
  const [savedAssets, setSavedAssets] = useState<Assets>(SAVED_ASSETS);
  const [assets, setAssets] = useState<Assets>(SAVED_ASSETS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [assetErrors, setAssetErrors] = useState<Partial<Record<keyof Assets, string | null>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const root = useRef<HTMLFormElement>(null);

  // Free the browser's preview files when the page closes.
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const assetsChanged = (Object.keys(assets) as (keyof Assets)[]).some((k) => assets[k] !== savedAssets[k]);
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
  function setAsset(key: keyof Assets, value: Asset) {
    if (typeof value === "string" && value !== "default") urls.current.push(value);
    setAssets((a) => ({ ...a, [key]: value }));
    setAssetErrors((a) => ({ ...a, [key]: null }));
    setErrors((e) => {
      if (key !== "logo" || !e.hasLogo) return e;
      const { hasLogo: _drop, ...rest } = e;
      return rest;
    });
    setNotice(null);
  }
  const assetError = (key: keyof Assets) => (message: string | null) => setAssetErrors((a) => ({ ...a, [key]: message }));

  function focusFirst(errs: FieldErrors) {
    if (errs.hasLogo) return root.current?.querySelector<HTMLElement>('button[aria-label="Upload platform logo"]')?.focus();
    const first = FIELD_ORDER.find((k) => errs[k]);
    if (first) root.current?.querySelector<HTMLElement>(`#brand-${first}`)?.focus();
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const found = validateBranding({ ...values, hasLogo: assets.logo !== null });
    setErrors(found);
    if (Object.keys(found).length) return focusFirst(found);
    startTransition(async () => {
      const result = await saveBranding({ ...values, hasLogo: assets.logo !== null });
      if (!result.ok) {
        setErrors(result.errors);
        focusFirst(result.errors);
        return;
      }
      const changed = assetsChanged;
      setSaved(values);
      setSavedAssets(assets);
      setNotice(changed ? "Your branding is saved. New images are only a preview for now. They aren't uploaded yet." : "Your changes have been saved.");
    });
  }

  function discard() {
    setValues(saved);
    setAssets(savedAssets);
    setErrors({});
    setAssetErrors({});
    setNotice(null);
  }

  const e = errors;
  const font = BRAND_FONTS.find((f) => f.value === values.fontFamily) ?? BRAND_FONTS[0];
  const primaryOk = HEX.test(values.primary);
  const contrast = primaryOk ? contrastRatio(values.primary, "#FFFFFF") : null;
  const col = (v: string, fallback: string) => (HEX.test(v) ? v : fallback);
  const primary = col(values.primary, SAVED.primary);
  const secondary = col(values.secondary, SAVED.secondary);
  const accent = col(values.accent, SAVED.accent);
  const background = col(values.background, SAVED.background);
  const fontProps: { className?: string; style?: CSSProperties } = font.installed ? { className: jakarta.className } : { style: { fontFamily: font.stack } };

  return (
    <form ref={root} onSubmit={onSubmit} noValidate aria-label="Branding settings">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 2xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="identity-title" className="space-y-5">
            <h3 id="identity-title" className="text-xl font-extrabold text-[#14122B]">
              Brand Identity
            </h3>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div>
                <p className="mb-1.5 text-sm font-bold text-[#14122B]">
                  Platform Logo{" "}
                  <span aria-hidden className="text-[#B42318]">
                    *
                  </span>
                </p>
                <PreviewTile label="Platform logo" value={assets.logo} onPick={(url) => setAsset("logo", url)} onRemove={() => setAsset("logo", null)} check={checkLogo} accept="image/png,image/svg+xml,image/jpeg,image/webp,.svg" onError={assetError("logo")} size="h-28">
                  <Image src="/brand/convena-logo.png" alt="Convena logo" width={640} height={173} className="h-auto w-44" />
                </PreviewTile>
                <p className="mt-2 text-xs text-[#5B5B70]">Recommended: PNG or SVG, at least 512 × 128px.</p>
                {(assetErrors.logo || e.hasLogo) && (
                  <p role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
                    {assetErrors.logo || e.hasLogo}
                  </p>
                )}
              </div>
              <div>
                <p className="mb-1.5 text-sm font-bold text-[#14122B]">Favicon</p>
                <div className="max-w-[8rem]">
                  <PreviewTile label="Favicon" value={assets.favicon} onPick={(url) => setAsset("favicon", url)} onRemove={() => setAsset("favicon", null)} check={checkFavicon} accept="image/png,image/x-icon,image/vnd.microsoft.icon,.ico" onError={assetError("favicon")} size="size-28">
                    <span className="grid size-full place-items-center bg-gradient-to-br from-[#3E0A78] to-[#6A12B8]">
                      <Image src="/brand/convena-mark.png" alt="Convena favicon" width={40} height={42} className="h-10 w-auto" />
                    </span>
                  </PreviewTile>
                </div>
                <p className="mt-2 text-xs text-[#5B5B70]">Recommended: 32 × 32px (PNG or ICO).</p>
                {assetErrors.favicon && (
                  <p role="alert" className="mt-1 text-sm font-medium text-[#B42318]">
                    {assetErrors.favicon}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <Field id="brand-platformName" label="Platform Name" required error={e.platformName}>
                <div className={cn(box, e.platformName ? boxBad : boxOk)}>
                  <input id="brand-platformName" value={values.platformName} autoComplete="off" aria-required="true" aria-invalid={e.platformName ? true : undefined} aria-describedby={describe("brand-platformName", e.platformName)} onChange={(ev) => set("platformName", ev.target.value)} className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none" />
                </div>
              </Field>
              <Field id="brand-tagline" label="Platform Tagline" error={e.tagline}>
                <div className={cn(box, e.tagline ? boxBad : boxOk)}>
                  <input id="brand-tagline" value={values.tagline} maxLength={TAGLINE_MAX + 20} aria-invalid={e.tagline ? true : undefined} aria-describedby={describe("brand-tagline", e.tagline)} onChange={(ev) => set("tagline", ev.target.value)} className="h-11 w-full rounded-xl bg-transparent px-3.5 outline-none" />
                </div>
              </Field>
            </div>
          </section>

          <hr className="border-[#EFE8FA]" />

          <section aria-labelledby="colors-title" className="space-y-5">
            <div>
              <h3 id="colors-title" className="text-xl font-extrabold text-[#14122B]">
                Brand Colors
              </h3>
              <p className="mt-0.5 text-sm text-[#5B5B70]">Set your primary brand colors used across the platform.</p>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ColorField id="brand-primary" label="Primary Color" value={values.primary} error={e.primary} onChange={(v) => set("primary", v)} hint={contrast !== null && contrast < 4.5 ? `White text on this color is hard to read (contrast ${contrast.toFixed(1)}:1; aim for 4.5:1).` : undefined} />
              <ColorField id="brand-secondary" label="Secondary Color" value={values.secondary} error={e.secondary} onChange={(v) => set("secondary", v)} />
              <ColorField id="brand-accent" label="Accent Color" value={values.accent} error={e.accent} onChange={(v) => set("accent", v)} />
              <ColorField id="brand-background" label="Background Color" value={values.background} error={e.background} onChange={(v) => set("background", v)} />
            </div>
          </section>

          <hr className="border-[#EFE8FA]" />

          <section aria-labelledby="type-title" className="space-y-5">
            <Heading title="Typography" text="Choose the font family for the platform." />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <Field id="brand-fontFamily" label="Font Family" error={e.fontFamily} hint={font.installed ? undefined : "This font isn't installed on the site yet, so the preview uses a fallback."}>
                <div className={cn(box, boxOk, "relative flex items-center")}>
                  <select id="brand-fontFamily" value={values.fontFamily} onChange={(ev) => set("fontFamily", ev.target.value)} className="h-11 w-full cursor-pointer appearance-none rounded-xl bg-transparent pl-3.5 pr-9 outline-none">
                    {BRAND_FONTS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 size-4 text-[#5B5B70]" aria-hidden />
                </div>
              </Field>
              <div {...fontProps} className={cn("flex items-center gap-4 rounded-2xl border border-[#E4DAF6] bg-[#FBF8FF] p-4", fontProps.className)} style={fontProps.style} aria-label="Font sample">
                <span aria-hidden className="text-5xl font-extrabold text-[#14122B]">
                  Aa
                </span>
                <div className="min-w-0">
                  <p className="font-bold text-[#14122B]">{font.label}</p>
                  <p className="text-xs text-[#5B5B70]">The quick brown fox jumps over the lazy dog.</p>
                </div>
              </div>
            </div>
          </section>

          <hr className="border-[#EFE8FA]" />

          <section aria-labelledby="assets-title" className="space-y-5">
            <h3 id="assets-title" className="sr-only">
              Brand Assets
            </h3>
            <Heading title="Brand Assets" text="Upload additional assets used across the platform (e.g. email header, social preview)." />
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <AssetUpload label="Email Header" size="1200 × 300px" value={assets.emailHeader} error={assetErrors.emailHeader ?? null} onPick={(url) => setAsset("emailHeader", url)} onRemove={() => setAsset("emailHeader", null)} onError={assetError("emailHeader")} />
              <AssetUpload label="Social Preview Image" size="1200 × 630px" value={assets.socialPreview} error={assetErrors.socialPreview ?? null} onPick={(url) => setAsset("socialPreview", url)} onRemove={() => setAsset("socialPreview", null)} onError={assetError("socialPreview")} />
            </div>
          </section>
        </div>

        <aside aria-labelledby="preview-title" className="min-w-0 2xl:sticky 2xl:top-24 2xl:self-start">
          <div className="rounded-2xl border border-[#EDE5FA] bg-[#FBF8FF] p-5">
            <h3 id="preview-title" className="text-xl font-extrabold text-[#14122B]">
              Brand Preview
            </h3>
            <p className="mt-0.5 text-sm text-[#5B5B70]">See how your branding looks on Convena.</p>
            <div {...fontProps} className={cn("mt-4 overflow-hidden rounded-2xl border border-[#E4DAF6] shadow-sm", fontProps.className)} style={{ ...fontProps.style, background }}>
              <div className="flex items-center justify-between gap-3 bg-white px-4 py-3">
                {assets.logo === null ? (
                  <span className="truncate text-lg font-extrabold" style={{ color: primary }}>
                    {values.platformName || "Platform name"}
                  </span>
                ) : assets.logo === "default" ? (
                  <Image src="/brand/convena-logo.png" alt={`${values.platformName || "Platform"} logo`} width={640} height={173} className="h-auto w-28" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element -- a blob: preview URL, so next/image can't optimise it
                  <img src={assets.logo} alt="Platform logo preview" className="h-7 w-auto max-w-[8rem] object-contain" />
                )}
                <Menu className="size-5 shrink-0 text-[#14122B]" aria-hidden />
              </div>
              <div className="px-5 pb-5 pt-6">
                <p className="text-3xl font-extrabold leading-[1.1] text-[#14122B]">{values.tagline || "Your tagline appears here"}</p>
                <p className="mt-3 text-sm text-[#4A4862]">Discover events, get tickets, and manage your events all in one place.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-lg px-4 py-2 text-sm font-bold text-white" style={{ background: primary }}>
                    Get Started
                  </span>
                  <span className="rounded-lg border bg-white px-4 py-2 text-sm font-bold" style={{ borderColor: primary, color: primary }}>
                    Browse Events
                  </span>
                </div>
              </div>
              <div aria-hidden className="relative h-36 overflow-hidden" style={{ background: `linear-gradient(135deg, ${secondary}, ${primary})` }}>
                <span className="absolute -right-6 -top-6 size-28 rounded-full opacity-90" style={{ background: accent }} />
                <span className="absolute bottom-0 left-0 h-14 w-full opacity-30" style={{ background: "linear-gradient(0deg, #000, transparent)" }} />
              </div>
            </div>
          </div>
        </aside>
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
          <button type="button" onClick={discard} disabled={!dirty || pending} className="h-12 rounded-xl border border-[#E4DAF6] bg-white px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50">
            Discard Changes
          </button>
          <button type="submit" disabled={!dirty || pending} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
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
