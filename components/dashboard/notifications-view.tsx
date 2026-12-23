"use client";

import { useMemo, useState, useTransition } from "react";
import { Bell, Calendar, Check, CheckCircle2, Coins, Mail, Megaphone, MessageCircle, ShieldCheck, Smartphone, Ticket, User, type LucideIcon } from "lucide-react";

import { saveNotifications } from "@/app/actions/notifications";
import { CATEGORIES, CHANNELS, NOTIFICATION_DEFAULTS, type CategoryKey, type ChannelKey, type NotificationSettings } from "@/lib/notification-config";
import { cn } from "@/lib/utils";

import { Switch } from "./switch";

const CHANNEL_ICON: Record<ChannelKey, LucideIcon> = { email: Mail, push: Smartphone, whatsapp: MessageCircle };
const CATEGORY_ICON: Record<(typeof CATEGORIES)[number]["icon"], LucideIcon> = {
  calendar: Calendar,
  ticket: Ticket,
  coins: Coins,
  user: User,
  shield: ShieldCheck,
  megaphone: Megaphone,
};

const clone = (s: NotificationSettings): NotificationSettings => JSON.parse(JSON.stringify(s));

export function NotificationsView() {
  const [saved, setSaved] = useState<NotificationSettings>(() => clone(NOTIFICATION_DEFAULTS));
  const [values, setValues] = useState<NotificationSettings>(() => clone(NOTIFICATION_DEFAULTS));
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(saved), [values, saved]);
  const isDefault = useMemo(() => JSON.stringify(values) === JSON.stringify(NOTIFICATION_DEFAULTS), [values]);

  function setChannel(key: ChannelKey, on: boolean) {
    setNotice(null);
    setValues((v) => ({ ...v, channels: { ...v.channels, [key]: on } }));
  }
  function setPref(cat: CategoryKey, key: ChannelKey, on: boolean) {
    setNotice(null);
    setValues((v) => ({ ...v, prefs: { ...v.prefs, [cat]: { ...v.prefs[cat], [key]: on } } }));
  }

  function onSave() {
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await saveNotifications(values);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSaved(clone(values));
      setNotice("Your notification preferences have been saved.");
    });
  }

  return (
    <section aria-labelledby="section-title" className="rounded-2xl border border-[#E4DAF6] bg-white p-4 sm:p-6">
      <div className="flex items-center gap-4">
        <Bell aria-hidden className="size-10 shrink-0 text-[#6A12B8]" strokeWidth={1.5} />
        <div>
          <h2 id="section-title" className="text-2xl font-extrabold text-[#14122B]">
            Notifications
          </h2>
          <p className="text-[#5B5B70]">Choose how and when you want to be notified about your events and account.</p>
        </div>
      </div>

      <hr className="my-5 border-[#EFE8FA]" />

      <section aria-labelledby="channels-title">
        <h3 id="channels-title" className="text-xl font-extrabold text-[#14122B]">
          Notification Channels
        </h3>
        <p className="mt-1 text-sm text-[#5B5B70]">Select the channels you want to receive notifications on.</p>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 min-[1600px]:grid-cols-3">
          {CHANNELS.map((c) => {
            const Icon = CHANNEL_ICON[c.key];
            const on = values.channels[c.key];
            return (
              <div key={c.key} className={cn("flex items-center gap-3 rounded-2xl border p-4 transition-colors", on ? "border-[#CDB7F5] bg-[#FBF8FF]" : "border-[#E4DAF6] bg-white")}>
                <Icon className="size-8 shrink-0 text-[#14122B]" strokeWidth={1.5} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p id={`ch-${c.key}`} className="font-bold leading-tight text-[#14122B]">
                    {c.title}
                  </p>
                  <p id={`ch-${c.key}-desc`} className="mt-0.5 text-sm text-[#5B5B70]">
                    {c.description}
                  </p>
                </div>
                <Switch checked={on} labelledBy={`ch-${c.key}`} describedBy={`ch-${c.key}-desc`} onChange={(next) => setChannel(c.key, next)} />
              </div>
            );
          })}
        </div>
      </section>

      <hr className="my-6 border-[#EFE8FA]" />

      <section aria-labelledby="prefs-title">
        <h3 id="prefs-title" className="text-xl font-extrabold text-[#14122B]">
          Notification Preferences
        </h3>
        <p className="mt-1 text-sm text-[#5B5B70]">Choose which updates you want to receive.</p>

        <div className="sr-only" id="prefs-help">
          Choose which updates reach you on each channel. A channel that is switched off above can&rsquo;t be selected.
        </div>
        <div className="relative mt-4 overflow-x-auto">
          <table aria-labelledby="prefs-title" aria-describedby="prefs-help" className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#EFE8FA]">
                <th scope="col" className="py-2 pr-3 font-normal">
                  <span className="sr-only">Update type</span>
                </th>
                {CHANNELS.map((c) => {
                  const Icon = CHANNEL_ICON[c.key];
                  return (
                    <th key={c.key} scope="col" className={cn("w-14 px-1 py-2 text-center text-xs font-semibold sm:w-28 sm:text-sm", values.channels[c.key] ? "text-[#14122B]" : "text-[#8A86A0]")}>
                      <span className="inline-flex flex-col items-center gap-1 sm:flex-row sm:gap-1.5">
                        <Icon className="size-4" aria-hidden />
                        {c.short}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8FA]">
              {CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICON[cat.icon];
                return (
                  <tr key={cat.key}>
                    <th scope="row" className="py-3 pr-3 font-normal">
                      <div className="flex items-center gap-3">
                        <span className="hidden size-11 shrink-0 place-items-center rounded-xl bg-[#F1EAFE] text-[#14122B] sm:grid">
                          <Icon className="size-5" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-[#14122B]">{cat.title}</p>
                          <p className="text-xs text-[#5B5B70] sm:text-sm">{cat.description}</p>
                        </div>
                      </div>
                    </th>
                    {CHANNELS.map((c) => {
                      const channelOn = values.channels[c.key];
                      return (
                        <td key={c.key} className="px-1 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${cat.title} by ${c.short}${channelOn ? "" : " (switch this channel on first)"}`}
                            checked={values.prefs[cat.key][c.key]}
                            disabled={!channelOn}
                            onChange={(e) => setPref(cat.key, c.key, e.target.checked)}
                            className="size-5 cursor-pointer rounded accent-[#6A12B8] disabled:cursor-not-allowed disabled:opacity-40"
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <hr className="my-6 border-[#EFE8FA]" />

      <div role="status" aria-live="polite">
        {notice && (
          <p className="mb-4 flex items-start gap-2 rounded-xl bg-[#E4F7EE] px-3.5 py-2.5 text-sm font-medium text-[#0B7A3B]">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="mb-4 rounded-xl bg-[#FFE3E1] px-3.5 py-2.5 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={isDefault || pending}
          onClick={() => {
            setNotice(null);
            setValues(clone(NOTIFICATION_DEFAULTS));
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
