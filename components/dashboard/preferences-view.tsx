"use client";

import { useId, useMemo, useState, useTransition, type ReactNode } from "react";
import {
  Bell,
  Bookmark,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Globe,
  Languages,
  Monitor,
  Moon,
  Palette,
  Settings2,
  SlidersHorizontal,
  Sun,
  type LucideIcon,
} from "lucide-react";

import { savePreferences } from "@/app/actions/preferences";
import {
  CURRENCIES,
  DATE_FORMATS,
  LANGUAGES,
  PREFERENCE_DEFAULTS,
  THEMES,
  TIME_FORMATS,
  TIMEZONES,
  type Preferences,
} from "@/lib/preferences-config";
import { cn } from "@/lib/utils";

import { Switch } from "./switch";

const THEME_ICON: Record<string, LucideIcon> = { light: Sun, dark: Moon, system: Monitor };

function Card({ Icon, id, title, description, children, className }: { Icon: LucideIcon; id: string; title: ReactNode; description: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("flex gap-3 rounded-2xl border border-[#E4DAF6] bg-white p-4", className)}>
      <Icon className="mt-0.5 size-7 shrink-0 text-[#6A12B8]" strokeWidth={1.5} aria-hidden />
      <div className="min-w-0 flex-1">
        <h3 id={id} className="text-lg font-extrabold leading-tight text-[#14122B]">
          {title}
        </h3>
        <p id={`${id}-desc`} className="mt-0.5 text-sm text-[#5B5B70]">
          {description}
        </p>
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

function SelectField<T extends string>({ id, labelledBy, value, onChange, options }: { id: string; labelledBy: string; value: T; onChange: (v: T) => void; options: readonly { value: T; label: string }[] }) {
  return (
    <div className="relative">
      <select
        id={id}
        aria-labelledby={labelledBy}
        aria-describedby={`${labelledBy}-desc`}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-[#E4DAF6] bg-white px-3 pr-9 text-sm font-medium text-[#14122B] outline-none focus:border-[#6D28F2] focus:ring-2 focus:ring-[#6D28F2]/25"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#14122B]" aria-hidden />
    </div>
  );
}

function Segmented<T extends string>({ name, labelledBy, value, onChange, options }: { name: string; labelledBy: string; value: T; onChange: (v: T) => void; options: readonly { value: T; label: string; Icon?: LucideIcon }[] }) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid auto-cols-[minmax(0,1fr)] grid-flow-col gap-1 rounded-xl border border-[#E4DAF6] bg-[#F6F1FD] p-1">
      {options.map(({ value: v, label, Icon }) => (
        <label key={v} className="relative cursor-pointer">
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="peer sr-only" />
          <span className="flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-transparent px-2 py-1.5 text-center text-sm leading-tight font-semibold text-[#14122B] peer-checked:border-[#8B2BE0] peer-checked:bg-white peer-checked:text-[#5B1FD1] peer-focus-visible:ring-2 peer-focus-visible:ring-[#6D28F2]">
            {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
            {label}
          </span>
        </label>
      ))}
    </div>
  );
}

function Check1({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-3 py-1.5 text-sm font-medium text-[#14122B]">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 cursor-pointer rounded accent-[#6A12B8]" />
      {label}
    </label>
  );
}

export function PreferencesView() {
  const [saved, setSaved] = useState<Preferences>(PREFERENCE_DEFAULTS);
  const [values, setValues] = useState<Preferences>(PREFERENCE_DEFAULTS);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const uid = useId();

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  const isDefault = useMemo(() => JSON.stringify(values) === JSON.stringify(PREFERENCE_DEFAULTS), [values]);

  function set<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    setNotice(null);
    setValues((v) => ({ ...v, [key]: value }));
  }

  function onSave() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await savePreferences(values);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSaved(values);
      setNotice("Your preferences have been saved.");
    });
  }

  const id = (s: string) => `${uid}-${s}`.replace(/:/g, "");

  return (
    <section aria-labelledby="section-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <SlidersHorizontal aria-hidden className="size-10 shrink-0 text-[#6A12B8]" strokeWidth={1.5} />
        <div>
          <h2 id="section-title" className="text-2xl font-extrabold text-[#14122B]">
            Preferences
          </h2>
          <p className="text-[#5B5B70]">Customize how Convena works for you and your organization.</p>
        </div>
      </div>

      <div className="relative mt-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#3E0A78] via-[#4B0E8E] to-[#6A12B8] p-6 sm:p-8">
        <div aria-hidden className="absolute -right-10 -top-16 size-72 rounded-full bg-[#8B2BE0]/40 blur-2xl" />
        <div aria-hidden className="absolute right-6 top-1/2 hidden -translate-y-1/2 items-end gap-3 min-[1500px]:flex">
          <span className="grid size-20 place-items-center rounded-2xl bg-white text-[#6A12B8] shadow-lg">
            <SlidersHorizontal className="size-9" strokeWidth={1.75} />
          </span>
          <span className="-translate-y-8 rotate-12 grid size-16 place-items-center rounded-2xl bg-[#E9C8FF] text-[#6A12B8] shadow-lg">
            <Settings2 className="size-8" strokeWidth={1.75} />
          </span>
        </div>
        <div className="relative max-w-lg">
          <h3 className="text-2xl font-extrabold text-white sm:text-3xl">Make Convena Yours</h3>
          <p className="mt-2 text-white/85">Set your default language, region, currency and other preferences for a personalized experience.</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-4 sm:max-[1023px]:grid-cols-2 min-[1360px]:grid-cols-2">
        <Card Icon={Palette} id={id("theme")} title="Appearance" description="Choose your preferred theme.">
          <Segmented
            name={id("theme")}
            labelledBy={id("theme")}
            value={values.theme}
            onChange={(v) => set("theme", v)}
            options={THEMES.map((t) => ({ ...t, Icon: THEME_ICON[t.value] }))}
          />
          {values.theme !== "light" && (
            <p role="status" className="mt-2 rounded-lg bg-[#F1EAFE] px-3 py-2 text-xs text-[#4A4862]">
              Dark mode isn&rsquo;t available yet, so Convena stays light for now. Your choice will be used once it is.
            </p>
          )}
        </Card>

        <Card Icon={Languages} id={id("language")} title="Language" description="Select your preferred language.">
          <SelectField id={id("language-select")} labelledBy={id("language")} value={values.language} onChange={(v) => set("language", v)} options={LANGUAGES} />
        </Card>

        <Card Icon={Globe} id={id("timezone")} title="Timezone" description="Set your local timezone for accurate dates and times.">
          <SelectField id={id("timezone-select")} labelledBy={id("timezone")} value={values.timezone} onChange={(v) => set("timezone", v)} options={TIMEZONES} />
        </Card>

        <Card Icon={Coins} id={id("currency")} title="Currency" description="Choose the default currency for your events.">
          <SelectField id={id("currency-select")} labelledBy={id("currency")} value={values.currency} onChange={(v) => set("currency", v)} options={CURRENCIES} />
        </Card>

        <Card Icon={Calendar} id={id("date")} title="Date Format" description="Choose how dates are displayed across the platform.">
          <SelectField id={id("date-select")} labelledBy={id("date")} value={values.dateFormat} onChange={(v) => set("dateFormat", v)} options={DATE_FORMATS} />
        </Card>

        <Card Icon={Clock} id={id("time")} title="Time Format" description="Select your preferred time format.">
          <Segmented name={id("time")} labelledBy={id("time")} value={values.timeFormat} onChange={(v) => set("timeFormat", v)} options={TIME_FORMATS} />
        </Card>

        <Card Icon={Bookmark} id={id("events")} title="Default Event Settings" description="Set default options for new events you create.">
          <div className="-my-1.5">
            <Check1 id={id("public")} label="Make new events public by default" checked={values.eventPublic} onChange={(v) => set("eventPublic", v)} />
            <Check1 id={id("checkin")} label="Enable attendee check-in" checked={values.eventCheckIn} onChange={(v) => set("eventCheckIn", v)} />
            <Check1 id={id("resale")} label="Allow ticket resale" checked={values.eventResale} onChange={(v) => set("eventResale", v)} />
          </div>
        </Card>

        <Card Icon={Bell} id={id("platform")} title="Platform Preferences" description="General platform behaviour and experience.">
          <ul className="space-y-3">
            {(
              [
                ["showTips", "Show helpful tips and product updates"],
                ["showRecommendations", "Receive recommendations for event growth"],
              ] as const
            ).map(([key, label]) => (
              <li key={key} className="flex items-center justify-between gap-3">
                <span id={id(key)} className="text-sm font-medium text-[#14122B]">
                  {label}
                </span>
                <Switch checked={values[key]} labelledBy={id(key)} onChange={(v) => set(key, v)} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div role="status" aria-live="polite">
        {notice && (
          <p className="mt-5 flex items-start gap-2 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-5 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={isDefault || pending}
          onClick={() => {
            setNotice(null);
            setValues(PREFERENCE_DEFAULTS);
          }}
          className="h-12 rounded-xl border border-[#E4DAF6] bg-white px-6 text-sm font-bold text-[#14122B] outline-none hover:bg-[#F6F1FD] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Reset to Default
        </button>
        <button
          type="button"
          disabled={!dirty || pending}
          onClick={onSave}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-7 text-sm font-bold text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            "Saving…"
          ) : (
            <>
              <Check className="size-4" aria-hidden /> Save Preferences
            </>
          )}
        </button>
      </div>
    </section>
  );
}
