import { cacheLife, cacheTag } from "next/cache";

import { createPublicClient } from "@/lib/supabase/public";

export type PublicTicketType = {
  id: string;
  name: string;
  description: string | null;
  /** Naira. 0 means free. */
  price: number;
  salesStart: string | null;
  salesEnd: string | null;
  unlimited: boolean;
};

export type PublicEventDetail = {
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  image: string | null;
  category: string | null;
  format: "in-person" | "online" | "hybrid";
  venue: string | null;
  address: string | null;
  city: string | null;
  startsAt: string;
  endsAt: string | null;
  timezone: string;
  status: string;
  organiser: string;
  tickets: PublicTicketType[];
};

/** One published event by its link name. Row-level security hides drafts, events in review and private events. */
export async function getPublicEvent(slug: string): Promise<PublicEventDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("public-events", `event-${slug}`);
  try {
    const db = createPublicClient();
    const { data } = await db
      .from("events")
      .select(
        "slug, title, summary, description, banner_url, format, venue_name, address, city, starts_at, ends_at, timezone, status, organizer_id, categories(name), ticket_types(id, name, description, price_kobo, sales_start, sales_end, unlimited, status, sort_order)",
      )
      .eq("slug", slug)
      .in("status", ["published", "ongoing", "completed"])
      .maybeSingle();
    if (!data) return null;
    const { data: org } = await db.from("public_organizers").select("org_name").eq("id", data.organizer_id).maybeSingle();
    const cat = Array.isArray(data.categories) ? data.categories[0] : data.categories;
    const tickets = (data.ticket_types ?? [])
      .filter((t) => t.status === "active")
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((t) => ({ id: t.id, name: t.name, description: t.description, price: Number(t.price_kobo) / 100, salesStart: t.sales_start, salesEnd: t.sales_end, unlimited: !!t.unlimited }));
    return {
      slug: data.slug,
      title: data.title,
      summary: data.summary,
      description: data.description,
      image: data.banner_url,
      category: cat?.name ?? null,
      format: data.format as PublicEventDetail["format"],
      venue: data.venue_name,
      address: data.address,
      city: data.city,
      startsAt: data.starts_at as string,
      endsAt: data.ends_at as string | null,
      timezone: data.timezone,
      status: data.status,
      organiser: org?.org_name ?? "Organizer",
      tickets,
    };
  } catch (e) {
    console.error("[public-event] failed", e);
    return null;
  }
}
