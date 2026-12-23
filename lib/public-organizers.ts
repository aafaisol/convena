import { cacheLife, cacheTag } from "next/cache";

import { createPublicClient } from "@/lib/supabase/public";

export type PublicOrganizer = {
  id: string;
  name: string;
  verified: boolean;
  city: string | null;
  description: string | null;
  logo: string | null;
  createdAt: string;
  events: number;
  attendees: number;
  categories: string[];
};

/** Organizers with at least one published event. Row-level security and the public_organizers view decide what is visible. */
export async function getPublicOrganizers(): Promise<PublicOrganizer[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("public-events", "public-organizers");
  try {
    const db = createPublicClient();
    const { data, error } = await db
      .from("public_organizers")
      .select("id, org_name, verified, city, description, logo_url, created_at, events_count, attendees_count, categories")
      .limit(500);
    if (error) throw error;
    return (data ?? [])
      .filter((o) => o.id && o.org_name)
      .map((o) => ({
        id: o.id as string,
        name: o.org_name as string,
        verified: !!o.verified,
        city: o.city,
        description: o.description,
        logo: o.logo_url,
        createdAt: (o.created_at as string) ?? "",
        events: Number(o.events_count ?? 0),
        attendees: Number(o.attendees_count ?? 0),
        categories: (o.categories as string[] | null) ?? [],
      }));
  } catch (e) {
    console.error("[public-organizers] failed", e);
    return [];
  }
}
