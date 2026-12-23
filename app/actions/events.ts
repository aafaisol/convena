"use server";

import { updateTag } from "next/cache";
import { z } from "zod";

import { CATEGORY_SLUG } from "@/lib/event-categories";
import { getSessionUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { lagosNow } from "@/lib/time";
import { zonedToUtcIso } from "@/lib/tz";
import type { FieldErrors } from "@/lib/validation/organizer";
import { validateEvent } from "@/lib/validation/event";
import { MAX_CUSTOM_FIELDS, validateEventSettings } from "@/lib/validation/event-settings";
import { MAX_TICKETS, validateTickets } from "@/lib/validation/tickets";

const input = z.object({
  status: z.enum(["draft", "publish"]),
  hasBanner: z.boolean(),
  /** Path inside the event-banners bucket, uploaded by the browser as "<user id>/<file>". */
  bannerPath: z.string().max(200).nullable(),
  tickets: z
    .array(
      z.object({
        id: z.string().max(20),
        name: z.string().max(500),
        description: z.string().max(1000),
        price: z.string().max(20),
        quantity: z.string().max(20),
        active: z.boolean(),
      }),
    )
    .max(MAX_TICKETS),
  ticketSettings: z.object({
    paid: z.boolean(),
    salesStartDate: z.string().max(10),
    salesStartTime: z.string().max(5),
    salesEndDate: z.string().max(10),
    salesEndTime: z.string().max(5),
    limitOn: z.boolean(),
    limit: z.string().max(20),
    transfers: z.boolean(),
  }),
  settings: z.object({
    requireRegistration: z.boolean(),
    requireApproval: z.boolean(),
    waitlist: z.boolean(),
    phone: z.boolean(),
    institution: z.boolean(),
    occupation: z.boolean(),
    customFields: z.array(z.object({ id: z.string().max(20), label: z.string().max(500) })).max(MAX_CUSTOM_FIELDS),
    visibility: z.enum(["public", "unlisted", "private"]),
    policies: z.object({ refund: z.string().max(5000), terms: z.string().max(5000), privacy: z.string().max(5000) }),
    checkIn: z.boolean(),
    certificates: z.boolean(),
    survey: z.boolean(),
  }),
  values: z.object({
    title: z.string().max(500),
    category: z.string().max(40),
    format: z.string().max(40),
    description: z.string().max(5000),
    startDate: z.string().max(10),
    startTime: z.string().max(5),
    endDate: z.string().max(10),
    endTime: z.string().max(5),
    venue: z.string().max(1000),
    link: z.string().max(2000),
  }),
});

export type CreateEventResult =
  | { ok: true; status: "draft" | "publish"; /** Published, but held for review before it goes live */ inReview: boolean; slug: string }
  | { ok: false; errors: FieldErrors };

const TIMEZONE = "Africa/Lagos"; // TODO(convena): use the organizer's time zone once Settings > Preferences is saved.

function slugify(title: string) {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "event"}-${Math.random().toString(36).slice(2, 7)}`;
}

const toInt = (text: string) => {
  const n = Number(text.replace(/[\s,]/g, ""));
  return Number.isFinite(n) ? Math.round(n) : 0;
};

export async function createEvent(raw: unknown): Promise<CreateEventResult> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: { form: "We couldn't read that event. Refresh the page and try again." } };

  const { status, values, hasBanner, tickets, ticketSettings, settings } = parsed.data;
  const errors = validateEvent(values, status, lagosNow(), hasBanner);
  // A draft can be saved half-finished. Publishing needs valid tickets too.
  if (status === "publish" && !Object.keys(errors).length) {
    Object.assign(errors, validateTickets(tickets, ticketSettings, values));
    if (!Object.keys(errors).length) Object.assign(errors, validateEventSettings(settings));
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const user = await getSessionUser();
  if (!user) return { ok: false, errors: { form: "Your session has expired. Log in again to save this event." } };
  const supabase = await createClient();

  const { data: organizer } = await supabase.from("organizers").select("id, status").eq("user_id", user.id).maybeSingle();
  if (!organizer) return { ok: false, errors: { form: "Only organizer accounts can create events." } };
  if (organizer.status !== "active") return { ok: false, errors: { form: "Your organizer account is suspended." } };

  const bannerPath = parsed.data.bannerPath;
  if (bannerPath && (!bannerPath.startsWith(`${user.id}/`) || bannerPath.includes(".."))) {
    return { ok: false, errors: { banner: "That banner couldn't be used. Upload it again." } };
  }
  const bannerUrl = bannerPath ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/event-banners/${bannerPath}` : null;

  const catSlug = CATEGORY_SLUG[values.category];
  let categoryId: string | null = null;
  if (catSlug) {
    const { data: cat } = await supabase.from("categories").select("id").eq("slug", catSlug).maybeSingle();
    categoryId = cat?.id ?? null;
  }

  const format = values.format === "online" || values.format === "hybrid" ? values.format : "in-person";
  const hasDates = !!(values.startDate && values.startTime);
  const startsAt = hasDates ? zonedToUtcIso(values.startDate, values.startTime, TIMEZONE) : null;
  const endsAt = values.endDate && values.endTime ? zonedToUtcIso(values.endDate, values.endTime, TIMEZONE) : null;

  const { visibility, ...otherSettings } = settings;
  const limit = ticketSettings.limitOn ? toInt(ticketSettings.limit) : 0;

  let eventRow: { id: string; slug: string; status: string } | null = null;
  let lastError = "";
  for (let attempt = 0; attempt < 3 && !eventRow; attempt++) {
    const { data, error } = await supabase
      .from("events")
      .insert({
        organizer_id: organizer.id,
        category_id: categoryId,
        title: values.title.trim(),
        slug: slugify(values.title),
        description: values.description.trim() || null,
        summary: values.description.trim().slice(0, 160) || null,
        banner_url: bannerUrl,
        format,
        is_online: format !== "in-person",
        venue_name: format === "online" ? null : values.venue.trim() || null,
        online_url: format === "in-person" ? null : values.link.trim() || null,
        starts_at: startsAt,
        ends_at: endsAt,
        timezone: TIMEZONE,
        status: status === "publish" ? "published" : "draft",
        visibility,
        attendee_limit: limit > 0 ? limit : null,
        transfers_allowed: ticketSettings.transfers,
        settings: otherSettings,
      })
      .select("id, slug, status")
      .single();
    if (!error) eventRow = data;
    else if (error.code !== "23505") {
      lastError = error.message;
      break;
    }
  }
  if (!eventRow) {
    console.error("[createEvent] insert failed:", lastError);
    return { ok: false, errors: { form: "We couldn't save the event. Please try again." } };
  }

  // Ticket types. Free events price every ticket at 0. The sales window and transfer rule apply to all of them.
  const salesStart = ticketSettings.salesStartDate ? zonedToUtcIso(ticketSettings.salesStartDate, ticketSettings.salesStartTime || "00:00", TIMEZONE) : null;
  const salesEnd = ticketSettings.salesEndDate ? zonedToUtcIso(ticketSettings.salesEndDate, ticketSettings.salesEndTime || "23:59", TIMEZONE) : null;
  const rows = tickets
    // A draft keeps only the tickets that are filled in enough to mean something.
    .filter((t) => t.name.trim() && (status === "publish" || toInt(t.quantity) >= 1))
    .map((t, i) => ({
      event_id: eventRow!.id,
      name: t.name.trim(),
      description: t.description.trim() || null,
      price_kobo: ticketSettings.paid ? toInt(t.price) * 100 : 0,
      quantity: Math.max(1, toInt(t.quantity)),
      sales_start: salesStart,
      sales_end: salesEnd,
      transferable: ticketSettings.transfers,
      status: t.active ? "active" : "paused",
      sort_order: i,
    }));
  if (rows.length) {
    const { error } = await supabase.from("ticket_types").insert(rows);
    if (error) {
      // Don't leave an event with no tickets behind.
      console.error("[createEvent] tickets failed:", error.message);
      await supabase.from("events").delete().eq("id", eventRow.id).eq("status", "draft");
      if (eventRow.status !== "draft") await supabase.from("events").update({ status: "cancelled" }).eq("id", eventRow.id);
      return { ok: false, errors: { form: "We couldn't save the tickets, so the event wasn't created. Please try again." } };
    }
  }

  updateTag("public-events");
  updateTag("public-stats");
  return { ok: true, status, inReview: status === "publish" && eventRow.status === "pending_review", slug: eventRow.slug };
}

const updateInput = z.object({
  slug: z.string().min(1).max(120),
  intent: z.enum(["save", "publish"]),
  hasBanner: z.boolean(),
  /** Path inside the event-banners bucket when a new banner was uploaded. */
  bannerPath: z.string().max(200).nullable(),
  /** Keep the banner the event already has. */
  keepBanner: z.boolean(),
  values: input.shape.values,
});

export type UpdateEventResult =
  | { ok: true; published: boolean; inReview: boolean; slug: string }
  | { ok: false; errors: FieldErrors };

/** Edit the details of one of the organizer's own events. Tickets are managed from the Tickets page. */
export async function updateEvent(raw: unknown): Promise<UpdateEventResult> {
  const parsed = updateInput.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: { form: "We couldn't read that event. Refresh the page and try again." } };
  const { slug, intent, values, bannerPath, keepBanner } = parsed.data;

  const user = await getSessionUser();
  if (!user) return { ok: false, errors: { form: "Your session has expired. Log in again to save this event." } };
  const supabase = await createClient();

  const { data: ev } = await supabase.from("events").select("id, slug, status, starts_at, timezone, banner_url").eq("slug", slug).maybeSingle();
  if (!ev) return { ok: false, errors: { form: "We couldn't find that event." } };
  const { data: mine } = await supabase.rpc("can_manage_event", { p_event_id: ev.id });
  if (!mine) return { ok: false, errors: { form: "You can't change this event." } };
  if (ev.status === "cancelled") return { ok: false, errors: { form: "This event was cancelled, so it can't be edited." } };

  if (bannerPath && (!bannerPath.startsWith(`${user.id}/`) || bannerPath.includes(".."))) {
    return { ok: false, errors: { banner: "That banner couldn't be uploaded. Upload it again." } };
  }
  const hasBanner = !!bannerPath || (keepBanner && !!ev.banner_url);

  // Drafts can be saved half-finished. Anything live (or being published) must stay complete.
  const isDraft = ev.status === "draft";
  const mode = isDraft && intent === "save" ? "draft" : "publish";
  const errors = validateEvent(values, mode, lagosNow(), hasBanner);
  // An event that already started (or is over) keeps its start time. Only a changed start has to be in the future.
  const tz = ev.timezone || TIMEZONE;
  const sameStart = !!ev.starts_at && !!values.startDate && zonedToUtcIso(values.startDate, values.startTime, tz) === new Date(ev.starts_at).toISOString();
  if (sameStart && errors.startDate === "The event must start in the future") delete errors.startDate;
  if (Object.keys(errors).length) return { ok: false, errors };

  if (isDraft && intent === "publish") {
    const { data: types } = await supabase.from("ticket_types").select("id").eq("event_id", ev.id).eq("status", "active").limit(1);
    if (!types?.length) return { ok: false, errors: { form: "Add at least one active ticket type on the Tickets page before you publish." } };
  }

  let categoryId: string | null | undefined;
  const catSlug = CATEGORY_SLUG[values.category];
  if (catSlug) {
    const { data: cat } = await supabase.from("categories").select("id").eq("slug", catSlug).maybeSingle();
    categoryId = cat?.id ?? undefined;
  }

  const format = values.format === "online" || values.format === "hybrid" ? values.format : "in-person";
  const startsAt = values.startDate && values.startTime ? zonedToUtcIso(values.startDate, values.startTime, tz) : null;
  const endsAt = values.endDate && values.endTime ? zonedToUtcIso(values.endDate, values.endTime, tz) : null;

  const patch: Record<string, unknown> = {
    title: values.title.trim(),
    description: values.description.trim() || null,
    summary: values.description.trim().slice(0, 160) || null,
    format,
    is_online: format !== "in-person",
    venue_name: format === "online" ? null : values.venue.trim() || null,
    online_url: format === "in-person" ? null : values.link.trim() || null,
    starts_at: startsAt,
    ends_at: endsAt,
  };
  if (categoryId) patch.category_id = categoryId;
  if (bannerPath) patch.banner_url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/event-banners/${bannerPath}`;
  else if (!keepBanner) patch.banner_url = null;
  if (isDraft && intent === "publish") patch.status = "published";

  const { data: saved, error } = await supabase.from("events").update(patch).eq("id", ev.id).select("status").maybeSingle();
  if (error || !saved) {
    console.error("[updateEvent] failed:", error?.message);
    return { ok: false, errors: { form: "We couldn't save your changes. Please try again." } };
  }

  // Ticket sales can't run past the end of the event.
  if (endsAt) await supabase.from("ticket_types").update({ sales_end: endsAt }).eq("event_id", ev.id).gt("sales_end", endsAt);

  updateTag("public-events");
  updateTag("public-stats");
  updateTag(`event-${slug}`);
  return { ok: true, published: isDraft && intent === "publish", inReview: saved.status === "pending_review", slug };
}
