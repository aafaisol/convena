"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { useUnreadCount } from "./unread-store";

export function NotificationBell({ href }: { href: string }) {
  const unread = useUnreadCount();
  return (
    <Link
      href={href}
      aria-label={unread > 0 ? `Notifications (${unread} unread)` : "Notifications"}
      className="relative grid size-10 shrink-0 place-items-center rounded-xl border border-[#E4DAF6] bg-white text-[#14122B] outline-none hover:bg-[#F1EAFE] focus-visible:ring-2 focus-visible:ring-[#6D28F2]"
    >
      <Bell className="size-5" aria-hidden />
      {unread > 0 && <span aria-hidden className="absolute right-2.5 top-2.5 size-2 rounded-full bg-[#F0524D] ring-2 ring-white" />}
    </Link>
  );
}

/** The small red dot beside "Notifications" in a sidebar. */
export function UnreadDot() {
  const unread = useUnreadCount();
  if (unread === 0) return null;
  return (
    <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-[#F0524D] px-1.5 text-[0.7rem] leading-5 font-bold text-white">
      {unread > 99 ? "99+" : unread}
      <span className="sr-only"> unread</span>
    </span>
  );
}
