"use client";

import { useRef, useState, useTransition, type KeyboardEvent } from "react";
import Image from "next/image";
import { BarChart3, Bell, Calendar, Check, CheckCircle2, Eye, Hammer, Mail, MailOpen, Megaphone, MessageCircle, MousePointerClick, RotateCcw, Send, Settings, SlidersHorizontal, Ticket, Wallet, type LucideIcon } from "lucide-react";

import { saveNotificationSettings } from "@/app/actions/admin-notifications";
import { Switch } from "@/components/dashboard/switch";
import { CHANNEL_INFO, CHANNELS, DEFAULT_MATRIX, NOTIFICATION_STATS, NOTIFICATION_TYPES, SAVED_NOTIFICATIONS, TYPE_INFO, type Channel, type NotificationSettings, type NotificationType } from "@/lib/admin-notifications-data";
import { cn } from "@/lib/utils";
import { validateNotificationSettings } from "@/lib/validation/admin-notifications";
import type { FieldErrors } from "@/lib/validation/organizer";

const card = "rounded-2xl border border-[#EDE5FA] bg-white shadow-[0_8px_24px_-16px_rgba(62,10,120,0.25)]";
const outlineBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-white px-4 text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50";
const primaryBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] px-5 text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgba(106,18,184,0.7)] outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

const CHANNEL_ICON: Record<Channel, LucideIcon> = { email: Mail, push: Bell, whatsapp: MessageCircle };
const CHANNEL_TILE: Record<Channel, string> = { email: "bg-[#E6F0FF] text-[#2B66D9]", push: "bg-[#F1EAFE] text-[#6A12B8]", whatsapp: "bg-[#E4F7EE] text-[#0B7A3B]" };
const TYPE_ICON: Record<NotificationType, LucideIcon> = { ticketPurchase: Ticket, eventUpdates: Calendar, checkInConfirmation: CheckCircle2, payoutUpdates: Wallet, platformAnnouncements: Megaphone };

const TABS = [
  { id: "settings", label: "Notification Settings", Icon: Settings },
  { id: "templates", label: "Templates", Icon: Mail },
  { id: "logs", label: "Notification Logs", Icon: BarChart3 },
  { id: "delivery", label: "Delivery Preferences", Icon: SlidersHorizontal },
] as const;
type TabId = (typeof TABS)[number]["id"];

function Stats() {
  const s = NOTIFICATION_STATS;
  const pct = (a: number, b: number) => `${((a / b) * 100).toFixed(1)}%`;
  const items: { label: string; value: number; pill: string; up?: boolean; Icon: LucideIcon; tile: string; blob: string; pillCls: string }[] = [
    { label: "Total Sent", value: s.sent, pill: "+28.6%", up: true, Icon: Send, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#F1EAFE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Delivered", value: s.delivered, pill: pct(s.delivered, s.sent), Icon: CheckCircle2, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#E4F7EE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Opened", value: s.opened, pill: pct(s.opened, s.delivered), Icon: MailOpen, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#FFF1D6]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
    { label: "Clicked", value: s.clicked, pill: pct(s.clicked, s.delivered), Icon: MousePointerClick, tile: "bg-[#F1EAFE] text-[#6A12B8]", blob: "text-[#E4F7EE]", pillCls: "bg-[#D3F2E2] text-[#0B7A3B]" },
  ];
  return (
    <section aria-label="Notification summary" className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 min-[1700px]:grid-cols-4">
      {items.map(({ label, value, pill, up, Icon, tile, blob, pillCls }) => (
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
              <p className="text-2xl font-extrabold tracking-tight text-[#14122B]">{value.toLocaleString("en-NG")}</p>
            </div>
          </div>
          <p className="relative mt-3 text-xs">
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold", pillCls)}>
              {up && (
                <>
                  <svg aria-hidden viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
                  </svg>
                  <span className="sr-only">Up </span>
                </>
              )}
              {pill}
            </span>
          </p>
        </article>
      ))}
    </section>
  );
}

export function AdminNotificationsSettings() {
  const [saved, setSaved] = useState<NotificationSettings>(SAVED_NOTIFICATIONS);
  const [v, setV] = useState<NotificationSettings>(SAVED_NOTIFICATIONS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("settings");
  const [pending, start] = useTransition();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const anyChannel = CHANNELS.some((c) => v.channels[c]);

  function setChannel(c: Channel, on: boolean) {
    setV((p) => ({ ...p, channels: { ...p.channels, [c]: on } }));
    setErrors({});
    setNotice(null);
  }
  function setCell(t: NotificationType, c: Channel, on: boolean) {
    setV((p) => ({ ...p, matrix: { ...p.matrix, [t]: { ...p.matrix[t], [c]: on } } }));
    setErrors({});
    setNotice(null);
  }

  function save() {
    const found = validateNotificationSettings(v);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      const target = first === "channels" ? document.querySelector('[data-focus="channels"] button') : document.querySelector(`[data-focus="${first}"] button:not([disabled])`);
      (target as HTMLElement | null)?.focus();
      return;
    }
    start(async () => {
      const result = await saveNotificationSettings(v);
      if (result.ok) {
        setSaved(v);
        setNotice("Your changes have been saved.");
      } else setErrors(result.errors);
    });
  }

  function onTabKey(e: KeyboardEvent, i: number) {
    const next = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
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

      <div role="tablist" aria-label="Notification settings sections" className="grid grid-cols-2 gap-3 min-[1280px]:grid-cols-4">
        {TABS.map(({ id, label, Icon }, i) => (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={cn(
              "flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-center text-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] focus-visible:ring-offset-2",
              tab === id ? "border-transparent bg-gradient-to-r from-[#6A12B8] to-[#8B2BE0] text-white shadow-[0_8px_18px_-8px_rgba(106,18,184,0.7)]" : "border-[#E4DAF6] bg-white text-[#6A12B8] hover:bg-[#F6F1FD]",
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden /> <span>{label}</span>
          </button>
        ))}
      </div>

      {TABS.filter((t) => t.id !== "settings").map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={tab !== t.id} className="rounded-2xl border border-dashed border-[#D9C9F7] px-6 py-14 text-center">
          <Hammer className="mx-auto mb-3 size-7 text-[#6A12B8]" aria-hidden />
          <p className="font-bold text-[#14122B]">{t.label} isn&rsquo;t built yet</p>
          <p className="mt-1 text-sm text-[#5B5B70]">It will come with the next set of screens.</p>
        </div>
      ))}

      <div role="tabpanel" id="panel-settings" aria-labelledby="tab-settings" hidden={tab !== "settings"} className="space-y-5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[1700px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="nc-title" className={cn(card, "p-5")}>
            <h3 id="nc-title" className="text-xl font-extrabold text-[#14122B]">
              Notification Channels
            </h3>
            <p className="mb-4 text-sm text-[#5B5B70]">Choose which channels to use for platform and event notifications.</p>
            <ul data-focus="channels" className="space-y-3">
              {CHANNELS.map((c) => {
                const Icon = CHANNEL_ICON[c];
                return (
                  <li key={c} className="flex items-center gap-3 rounded-xl border border-[#EDE5FA] bg-[#FBF8FF] p-3">
                    <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-xl", CHANNEL_TILE[c])}>
                      <Icon className="size-6" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p id={`nc-${c}-label`} className="font-extrabold text-[#14122B]">
                        {CHANNEL_INFO[c].title}
                      </p>
                      <p id={`nc-${c}-desc`} className="text-xs text-[#5B5B70]">
                        {CHANNEL_INFO[c].description}
                      </p>
                    </div>
                    <Switch checked={v.channels[c]} onChange={(on) => setChannel(c, on)} labelledBy={`nc-${c}-label`} describedBy={`nc-${c}-desc`} />
                  </li>
                );
              })}
            </ul>
            {errors.channels && (
              <p role="alert" className="mt-2 text-sm font-medium text-[#B42318]">
                {errors.channels}
              </p>
            )}
          </section>

          <section aria-labelledby="npv-title" className={cn(card, "p-5")}>
            <div className="flex items-center gap-3">
              <Eye className="size-6 text-[#14122B]" aria-hidden />
              <div>
                <h3 id="npv-title" className="text-xl font-extrabold text-[#14122B]">
                  Preview
                </h3>
                <p className="text-sm text-[#5B5B70]">How your notification will look to users.</p>
              </div>
            </div>
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#EFE3FB] to-[#E3D4F8] p-5">
              <div className="rounded-xl bg-white p-4 shadow-[0_10px_24px_-12px_rgba(62,10,120,0.4)]">
                <div className="flex items-center gap-2">
                  <Image src="/brand/convena-mark.png" alt="" width={22} height={24} className="h-6 w-auto" />
                  <span className="font-extrabold text-[#14122B]">Convena</span>
                  <span className="ml-auto text-xs text-[#5B5B70]">now</span>
                </div>
                <p className="mt-2 flex items-center gap-1.5 font-extrabold text-[#14122B]">
                  Your ticket is ready! <Ticket className="size-4 text-[#E5484D]" aria-hidden />
                </p>
                <p className="text-sm text-[#4A4862]">Your ticket for TechFest 2026 has been confirmed. Tap to view your ticket.</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-[#5B5B70]">{anyChannel ? `Sent by ${CHANNELS.filter((c) => v.channels[c]).map((c) => CHANNEL_INFO[c].short).join(", ")}.` : "No channel is on, so nothing would be sent."}</p>
          </section>
        </div>

        <section aria-labelledby="nt-title" className={cn(card, "p-4 sm:p-5")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 id="nt-title" className="text-xl font-extrabold text-[#14122B]">
                Notification Types
              </h3>
              <p className="mb-4 text-sm text-[#5B5B70]">Enable or disable specific notifications across the platform.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setV((p) => ({ ...p, matrix: DEFAULT_MATRIX }));
                setErrors({});
                setNotice("Defaults restored. Save to keep them.");
              }}
              className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8] hover:bg-[#F6F1FD]")}
            >
              <RotateCcw className="size-4" aria-hidden /> Restore Defaults
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-[#EDE5FA]">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">Which notifications are sent on which channel</caption>
              <thead className="bg-[#F6F1FD] text-xs font-extrabold text-[#14122B]">
                <tr>
                  <th scope="col" className="px-2 py-3 sm:px-4">
                    Notification
                  </th>
                  {CHANNELS.map((c) => {
                    const Icon = CHANNEL_ICON[c];
                    return (
                      <th key={c} scope="col" id={`nt-col-${c}`} className="px-0.5 py-3 text-center sm:px-3">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon className="size-4 shrink-0 text-[#6A12B8]" aria-hidden />
                          <span className="max-sm:sr-only">{CHANNEL_INFO[c].short}</span>
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE5FA]">
                {NOTIFICATION_TYPES.map((t) => {
                  const Icon = TYPE_ICON[t];
                  return (
                    <tr key={t} data-focus={t}>
                      <th scope="row" className="px-2 py-3 font-normal sm:px-4">
                        <span className="flex items-center gap-3">
                          <span aria-hidden className="hidden size-9 shrink-0 place-items-center rounded-lg bg-[#F1EAFE] text-[#6A12B8] sm:grid">
                            <Icon className="size-5" strokeWidth={1.75} />
                          </span>
                          <span className="min-w-0">
                            <span id={`nt-${t}-label`} className="block text-[13px] font-bold text-[#14122B] sm:text-sm">
                              {TYPE_INFO[t].title}
                            </span>
                            <span className="block text-xs text-[#5B5B70] max-sm:sr-only">{TYPE_INFO[t].description}</span>
                            {errors[t] && (
                              <span role="alert" className="mt-1 block text-xs font-medium text-[#B42318]">
                                {errors[t]}
                              </span>
                            )}
                          </span>
                        </span>
                      </th>
                      {CHANNELS.map((c) => (
                        <td key={c} className="px-0.5 py-3 text-center sm:px-3">
                          <span className="inline-flex">
                            <Switch checked={v.channels[c] && v.matrix[t][c]} disabled={!v.channels[c]} onChange={(on) => setCell(t, c, on)} labelledBy={`nt-${t}-label nt-col-${c}`} />
                          </span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {CHANNELS.some((c) => !v.channels[c]) && <p className="mt-3 text-xs text-[#5B5B70]">A channel that&rsquo;s turned off above is greyed out here. Its choices are kept for when you turn it back on.</p>}
        </section>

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
            }}
            className={cn(outlineBtn, "border-[#D9C9F5] text-[#6A12B8]")}
          >
            Discard Changes
          </button>
          <button type="submit" disabled={!dirty || pending} className={primaryBtn}>
            <Check className="size-4" aria-hidden /> {pending ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
