"use client";

import { useSyncExternalStore } from "react";

import { getUnreadCount } from "@/app/actions/notification-inbox";

/**
 * One shared unread counter for the bell, the sidebar and the notifications page.
 * It asks the server every 30 seconds (only while this tab is visible) and whenever the tab comes back into view.
 */
let count = 0;
let timer: number | null = null;
const subs = new Set<() => void>();

function set(n: number) {
  if (n === count) return;
  count = n;
  subs.forEach((s) => s());
}

export async function refreshUnread() {
  try {
    set(await getUnreadCount());
  } catch {
    /* offline: keep the last number */
  }
}

export function setUnreadLocally(next: number | ((n: number) => number)) {
  set(Math.max(0, typeof next === "function" ? next(count) : next));
}

const onVisible = () => document.visibilityState === "visible" && void refreshUnread();

function subscribe(cb: () => void) {
  subs.add(cb);
  if (subs.size === 1) {
    void refreshUnread();
    timer = window.setInterval(onVisible, 30000);
    document.addEventListener("visibilitychange", onVisible);
  }
  return () => {
    subs.delete(cb);
    if (subs.size === 0) {
      if (timer) window.clearInterval(timer);
      timer = null;
      document.removeEventListener("visibilitychange", onVisible);
    }
  };
}

export function useUnreadCount() {
  return useSyncExternalStore(subscribe, () => count, () => 0);
}
