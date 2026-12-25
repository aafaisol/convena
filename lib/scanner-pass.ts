import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Door staff passes. A pass = a secret link + a 6-digit PIN, for one event. Neither is stored, only hashes.
 * After the right PIN the browser gets a signed cookie for that one pass; every scan re-checks the pass in the database,
 * so revoking it or letting it expire stops the phone at its next scan.
 */
const AFTER_EVENT_MS = 24 * 60 * 60 * 1000;
const MAX_TRIES = 5;
const LOCK_MS = 15 * 60 * 1000;

function secret() {
  const s = process.env.ORDER_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("ORDER_LINK_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set");
  return s;
}
const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const hmac = (v: string) => createHmac("sha256", secret()).update(v).digest("hex");
const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const newToken = () => randomBytes(24).toString("base64url");
export const newPin = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
export const hashToken = (token: string) => sha(`scan-token:${token}`);
export const hashPin = (passId: string, pin: string) => hmac(`scan-pin:${passId}:${pin}`);

/** A pass stops working 24 hours after the event ends (or 24 hours after it starts + 12h if no end time is set). */
export function passExpiry(startsAt: string, endsAt: string | null) {
  const end = endsAt ? new Date(endsAt).getTime() : new Date(startsAt).getTime() + 12 * 60 * 60 * 1000;
  return new Date(Math.max(end, Date.now()) + AFTER_EVENT_MS);
}

export type Pass = {
  id: string;
  eventId: string;
  label: string;
  expiresAt: string;
  event: { slug: string; title: string; status: string; startsAt: string; timezone: string };
};
export type PassLookup = { state: "ok"; pass: Pass; locked: boolean } | { state: "missing" | "revoked" | "expired" | "cancelled" };

const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export async function lookupPass(token: string): Promise<PassLookup> {
  if (!token || token.length < 20 || token.length > 80) return { state: "missing" };
  const db = createAdminClient();
  const { data } = await db
    .from("scanner_passes")
    .select("id, event_id, label, expires_at, revoked_at, locked_until, events(slug, title, status, starts_at, timezone)")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!data) return { state: "missing" };
  const ev = one(data.events as unknown as Pass["event"] | Pass["event"][] | null) as unknown as { slug: string; title: string; status: string; starts_at: string; timezone: string } | null;
  if (!ev) return { state: "missing" };
  if (data.revoked_at) return { state: "revoked" };
  if (new Date(data.expires_at).getTime() <= Date.now()) return { state: "expired" };
  if (ev.status === "cancelled") return { state: "cancelled" };
  return {
    state: "ok",
    locked: !!data.locked_until && new Date(data.locked_until).getTime() > Date.now(),
    pass: { id: data.id, eventId: data.event_id, label: data.label, expiresAt: data.expires_at, event: { slug: ev.slug, title: ev.title, status: ev.status, startsAt: ev.starts_at, timezone: ev.timezone } },
  };
}

const cookieName = (passId: string) => `cv_scan_${passId.slice(0, 8)}`;
const sign = (passId: string, exp: number) => hmac(`scan-session:${passId}:${exp}`);

export async function startSession(passId: string, expiresAt: string) {
  const exp = new Date(expiresAt).getTime();
  const jar = await cookies();
  jar.set(cookieName(passId), `${exp}.${sign(passId, exp)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: new Date(exp) });
}

export async function hasSession(passId: string) {
  const v = (await cookies()).get(cookieName(passId))?.value;
  if (!v) return false;
  const [expRaw, sig] = v.split(".");
  const exp = Number(expRaw);
  return Number.isFinite(exp) && exp > Date.now() && !!sig && same(sig, sign(passId, exp));
}

/** Checks a typed PIN, counting wrong tries. Five wrong tries lock the pass for 15 minutes. */
export async function tryPin(passId: string, pin: string): Promise<"ok" | "wrong" | "locked"> {
  const db = createAdminClient();
  const { data } = await db.from("scanner_passes").select("pin_hash, failed_attempts, locked_until").eq("id", passId).maybeSingle();
  if (!data) return "wrong";
  if (data.locked_until && new Date(data.locked_until).getTime() > Date.now()) return "locked";
  if (same(data.pin_hash, hashPin(passId, pin))) {
    await db.from("scanner_passes").update({ failed_attempts: 0, locked_until: null }).eq("id", passId);
    return "ok";
  }
  const tries = data.failed_attempts + 1;
  if (tries >= MAX_TRIES) {
    await db.from("scanner_passes").update({ failed_attempts: 0, locked_until: new Date(Date.now() + LOCK_MS).toISOString() }).eq("id", passId);
    return "locked";
  }
  await db.from("scanner_passes").update({ failed_attempts: tries }).eq("id", passId);
  return "wrong";
}

/** For a scan or search: the pass must be live AND this browser must have unlocked it. */
export async function requireUnlocked(token: string): Promise<{ ok: true; pass: Pass } | { ok: false; error: string }> {
  const r = await lookupPass(token);
  if (r.state !== "ok") return { ok: false, error: "This scanner pass is no longer active. Ask the organizer for a new one." };
  if (!(await hasSession(r.pass.id))) return { ok: false, error: "Enter the PIN to use this scanner." };
  return { ok: true, pass: r.pass };
}

/** Door staff see "Ada O." not the full name or email. */
export function shortName(full: string) {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Guest";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

