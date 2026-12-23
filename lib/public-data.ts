import { cacheLife, cacheTag } from "next/cache";

import { createPublicClient } from "@/lib/supabase/public";

/**
 * Public, read-only data for the marketing site. Everything here goes through the cookie-less anon client,
 * so row-level security decides what is visible (published events only, no private columns).
 * Results are cached for a few minutes; call revalidateTag("public-events") when an event is published to refresh sooner.
 */

export type PublicCategory = { slug: string; name: string };

export type PublicEvent = {
  slug: string;
  title: string;
  summary: string | null;
  category: string | null;
  /** YYYY-MM-DD in the event's own time zone */
  date: string;
  /** e.g. "10:00 AM", in the event's own time zone */
  time: string;
  /** ISO timestamp the event starts, for sorting */
  startsAt: string;
  createdAt: string;
  venue: string;
  city: string | null;
  /** Lowest active ticket price in naira. 0 means free. null means no tickets on sale yet. */
  priceFrom: number | null;
  organiser: string;
  image: string | null;
};

export type PublicStats = { users: number; events: number; tickets: number; cities: number };

const EMPTY_STATS: PublicStats = { users: 0, events: 0, tickets: 0, cities: 0 };

function localTime(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return "";
  }
}

function localDate(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export async function getPublicStats(): Promise<PublicStats> {
  "use cache";
  cacheLife("minutes");
  cacheTag("public-stats");
  try {
    const { data, error } = await createPublicClient().rpc("public_stats");
    if (error || !data) throw error ?? new Error("no data");
    const s = data as Partial<PublicStats>;
    return { users: Number(s.users ?? 0), events: Number(s.events ?? 0), tickets: Number(s.tickets ?? 0), cities: Number(s.cities ?? 0) };
  } catch (e) {
    console.error("[public-data] stats failed", e);
    return EMPTY_STATS;
  }
}

export async function getCategories(): Promise<PublicCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("public-categories");
  try {
    const { data, error } = await createPublicClient().from("categories").select("slug, name").order("sort_order").order("name");
    if (error) throw error;
    return data ?? [];
  } catch (e) {
    console.error("[public-data] categories failed", e);
    return [];
  }
}

export async function getUpcomingEvents(limit = 6): Promise<{ events: PublicEvent[]; cities: string[]; hasOnline: boolean }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("public-events");
  try {
    const db = createPublicClient();
    const now = new Date().toISOString();
    // Still running (not yet ended) or yet to start.
    const { data, error } = await db
      .from("events")
      .select(
        "slug, title, summary, banner_url, format, venue_name, city, starts_at, ends_at, timezone, created_at, organizer_id, categories(name), ticket_types(price_kobo, status)",
      )
      .in("status", ["published", "ongoing"])
      .eq("visibility", "public")
      .or(`ends_at.gte.${now},and(ends_at.is.null,starts_at.gte.${now})`)
      .order("featured", { ascending: false })
      .order("starts_at", { ascending: true })
      .limit(60);
    if (error) throw error;
    const rows = data ?? [];

    const orgIds = [...new Set(rows.map((r) => r.organizer_id))];
    const names = new Map<string, string>();
    if (orgIds.length) {
      const { data: orgs } = await db.from("public_organizers").select("id, org_name").in("id", orgIds);
      for (const o of orgs ?? []) if (o.id && o.org_name) names.set(o.id, o.org_name);
    }

    const cities = [...new Set(rows.filter((r) => r.format !== "online" && r.city).map((r) => r.city as string))].sort();
    const hasOnline = rows.some((r) => r.format === "online" || r.format === "hybrid");

    const events: PublicEvent[] = rows.slice(0, limit).map((r) => {
      const category = Array.isArray(r.categories) ? r.categories[0] : r.categories;
      const prices = (r.ticket_types ?? []).filter((t) => t.status === "active").map((t) => Number(t.price_kobo));
      return {
        slug: r.slug,
        title: r.title,
        summary: r.summary,
        category: category?.name ?? null,
        date: localDate(r.starts_at as string, r.timezone),
        time: localTime(r.starts_at as string, r.timezone),
        startsAt: r.starts_at as string,
        createdAt: r.created_at as string,
        venue: r.format === "online" ? "Online" : (r.venue_name ?? ""),
        city: r.format === "online" ? null : r.city,
        priceFrom: prices.length ? Math.min(...prices) / 100 : null,
        organiser: names.get(r.organizer_id) ?? "Organizer",
        image: r.banner_url,
      };
    });
    return { events, cities, hasOnline };
  } catch (e) {
    console.error("[public-data] events failed", e);
    return { events: [], cities: [], hasOnline: false };
  }
}
