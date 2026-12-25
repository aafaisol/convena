"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellOff, CalendarDays, Check, EllipsisVertical, ScanLine, Settings, Ticket, Trash2, type LucideIcon } from "lucide-react";

import { deleteNotification, markAllNotificationsRead, setNotificationRead } from "@/app/actions/notification-inbox";
import { PopoverMenu } from "@/components/dashboard/popover-menu";
import type { NotificationItem, NotificationKind } from "@/lib/notifications";
import { cn } from "@/lib/utils";

import { refreshUnread, setUnreadLocally } from "./unread-store";

const TABS: { id: "all" | NotificationKind; label: string; Icon: LucideIcon | null }[] = [
  { id: "all", label: "All", Icon: null },
  { id: "order", label: "Orders", Icon: Ticket },
  { id: "checkin", label: "Check-ins", Icon: ScanLine },
  { id: "event", label: "Events", Icon: CalendarDays },
  { id: "system", label: "System", Icon: Settings },
];

const TILE: Record<NotificationKind, { Icon: LucideIcon; cls: string }> = {
  order: { Icon: Ticket, cls: "bg-[#EADFFB] text-[#6A12B8]" },
  checkin: { Icon: ScanLine, cls: "bg-[#DDF5E8] text-[#0B7A3B]" },
  event: { Icon: CalendarDays, cls: "bg-[#EADFFB] text-[#6A12B8]" },
  system: { Icon: Settings, cls: "bg-[#DCEBFD] text-[#1D6FD6]" },
};

const EMPTY: Record<"all" | NotificationKind, string> = {
  all: "You're all caught up. New activity will show up here.",
  order: "No order notifications yet.",
  checkin: "No check-in notifications yet.",
  event: "No event notifications yet.",
  system: "No system notifications yet.",
};

const lagos = new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "Just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return lagos.format(new Date(iso));
}

export function NotificationsView({ initial, limit }: { initial: NotificationItem[]; limit: number }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");
  const [error, setError] = useState("");
  // Relative times ("5 min ago") depend on the clock, so they are only drawn once the page is in the browser.
  const [now, setNow] = useState<number | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // New notifications arrive on a refresh; take the server's list, then recount.
  useEffect(() => {
    setItems(initial);
    setUnreadLocally(initial.filter((n) => !n.read).length);
  }, [initial]);
  useEffect(() => {
    const id = window.setInterval(() => document.visibilityState === "visible" && router.refresh(), 30000);
    return () => window.clearInterval(id);
  }, [router]);

  const unread = items.filter((n) => !n.read).length;
  const shown = useMemo(() => (tab === "all" ? items : items.filter((n) => n.kind === tab)), [items, tab]);

  const patch = useCallback((id: string, read: boolean) => setItems((list) => list.map((n) => (n.id === id ? { ...n, read } : n))), []);

  async function toggle(n: NotificationItem, read: boolean) {
    setError("");
    patch(n.id, read);
    setUnreadLocally((c) => c + (read ? -1 : 1));
    const r = await setNotificationRead({ id: n.id, read });
    if (!r.ok) {
      patch(n.id, !read);
      setError(r.error);
    }
    void refreshUnread();
  }

  async function remove(n: NotificationItem) {
    setError("");
    const before = items;
    setItems((list) => list.filter((x) => x.id !== n.id));
    if (!n.read) setUnreadLocally((c) => c - 1);
    const r = await deleteNotification(n.id);
    if (!r.ok) {
      setItems(before);
      setError(r.error);
    }
    void refreshUnread();
  }

  async function markAll() {
    setError("");
    const before = items;
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnreadLocally(0);
    const r = await markAllNotificationsRead();
    if (!r.ok) {
      setItems(before);
      setError(r.error);
    }
    void refreshUnread();
  }

  function onTabKey(e: React.KeyboardEvent, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : (index + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  }

  const menuItem = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-semibold outline-none hover:bg-[#F1EAFE] focus-visible:bg-[#F1EAFE]";

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => void markAll()}
          disabled={unread === 0}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D8C9F3] bg-white px-5 text-sm font-bold text-[#4B0F93] outline-none hover:bg-[#FBF8FF] focus-visible:ring-2 focus-visible:ring-[#6D28F2] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="size-5" aria-hidden /> Mark All as Read
        </button>
      </div>

      <div role="alert">{error && <p className="rounded-xl bg-[#FFE3E1] px-4 py-3 text-sm font-semibold text-[#B42318]">{error}</p>}</div>

      <section aria-label="Notifications" className="overflow-hidden rounded-3xl border border-[#E4DAF6] bg-white">
        <div role="tablist" aria-label="Notification types" className="flex gap-1 overflow-x-auto border-b border-[#EDE5FA] p-3 sm:p-4">
          {TABS.map(({ id, label, Icon }, i) => {
            const active = tab === id;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                id={`ntab-${id}`}
                role="tab"
                type="button"
                aria-selected={active}
                aria-controls="npanel"
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={cn(
                  "flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-xl px-5 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:flex-1 sm:px-6",
                  active ? "bg-gradient-to-r from-[#5B0FA8] to-[#7B1FD0] text-white shadow-[0_12px_24px_-14px_rgba(106,18,184,0.9)]" : "text-[#14122B] hover:bg-[#F6F1FF]",
                )}
              >
                {Icon && <Icon className="size-5" aria-hidden />}
                {label}
                {id === "all" && unread > 0 && (
                  <span className={cn("grid min-w-7 place-items-center rounded-full px-2 text-sm leading-6 font-bold", active ? "bg-white/90 text-[#4B0F93]" : "bg-[#EADFFB] text-[#4B0F93]")}>
                    {unread}
                    <span className="sr-only"> unread</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div id="npanel" role="tabpanel" aria-labelledby={`ntab-${tab}`} className="p-3 sm:p-4">
          {shown.length === 0 ? (
            <div className="grid place-items-center px-4 py-16 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-[#F1EAFE] text-[#6A12B8]">
                <BellOff className="size-7" aria-hidden />
              </span>
              <p className="mt-4 max-w-sm text-base font-semibold text-[#4A4862]">{EMPTY[tab]}</p>
            </div>
          ) : (
            <ul>
              {shown.map((n) => {
                const { Icon, cls } = TILE[n.kind];
                const content = (
                  <>
                    <span aria-hidden className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", cls)}>
                      <Icon className="size-6" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg leading-tight font-extrabold text-[#14122B]">{n.title}</span>
                      <span className="mt-0.5 block text-[0.95rem] leading-snug text-[#3D3B55]">{n.body}</span>
                      <span className="mt-1 block text-sm text-[#5B5B70] sm:hidden">{now ? ago(n.createdAt, now) : lagos.format(new Date(n.createdAt))}</span>
                    </span>
                    <span className="hidden shrink-0 text-sm text-[#5B5B70] sm:block">{now ? ago(n.createdAt, now) : lagos.format(new Date(n.createdAt))}</span>
                    <span className="grid w-4 shrink-0 place-items-center">
                      {!n.read && <span className="size-3 rounded-full bg-[#6D28F2]" role="img" aria-label="Unread" />}
                    </span>
                  </>
                );
                const rowCls = "flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-3 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-[#6D28F2] sm:gap-4 sm:px-4";
                return (
                  <li key={n.id} className={cn("mb-1 flex items-center rounded-2xl pr-1", n.read ? "border-b border-[#EFE8FA] last:border-0" : "bg-[#F1E8FE]")}>
                    {n.href ? (
                      <Link
                        href={n.href}
                        onClick={() => {
                          if (!n.read) void toggle(n, true);
                        }}
                        className={rowCls}
                      >
                        {content}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => !n.read && void toggle(n, true)} className={cn(rowCls, "text-left")}>
                        {content}
                      </button>
                    )}
                    <PopoverMenu
                      label={`Options for ${n.title}`}
                      triggerClassName="grid size-10 place-items-center rounded-xl text-[#14122B] outline-none hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
                      trigger={<EllipsisVertical className="size-5" aria-hidden />}
                      panelClassName="w-52"
                    >
                      <button type="button" className={menuItem} onClick={() => void toggle(n, !n.read)}>
                        <Check className="size-4" aria-hidden /> {n.read ? "Mark as unread" : "Mark as read"}
                      </button>
                      <button type="button" className={cn(menuItem, "text-[#B42318]")} onClick={() => void remove(n)}>
                        <Trash2 className="size-4" aria-hidden /> Delete
                      </button>
                    </PopoverMenu>
                  </li>
                );
              })}
            </ul>
          )}
          {items.length >= limit && <p className="px-4 pt-3 pb-1 text-center text-sm text-[#5B5B70]">Showing your latest {limit} notifications. Older ones are removed after 90 days.</p>}
        </div>
      </section>
    </div>
  );
}
