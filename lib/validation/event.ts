import type { FieldErrors } from "./organizer";

export const EVENT_CATEGORIES = [
  { value: "technology", label: "Technology" },
  { value: "business", label: "Business" },
  { value: "education", label: "Education" },
  { value: "music", label: "Music" },
  { value: "sports", label: "Sports" },
  { value: "community", label: "Community" },
] as const;

export const EVENT_FORMATS = [
  { value: "in-person", label: "In-Person" },
  { value: "online", label: "Online" },
  { value: "hybrid", label: "Hybrid" },
] as const;

export const TITLE_MAX = 100;
export const DESC_MIN = 20;
export const DESC_MAX = 500;
export const VENUE_MAX = 200;
export const LINK_MAX = 300;
export const BANNER_MAX_BYTES = 5 * 1024 * 1024;
export const BANNER_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function slotLabel(value: string) {
  const [h, m] = value.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Every half hour of the day: "00:00" … "23:30". */
export const TIME_SLOTS = Array.from({ length: 48 }, (_, i) => {
  const value = `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
  return { value, label: slotLabel(value) };
});

export type EventValues = {
  title: string;
  category: string;
  format: string;
  description: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  venue: string;
  link: string;
};

export const EMPTY_EVENT: EventValues = {
  title: "",
  category: "",
  format: "",
  description: "",
  startDate: "",
  startTime: "10:00",
  endDate: "",
  endTime: "17:00",
  venue: "",
  link: "",
};

/** The order fields appear on the page, used to focus the first problem. */
export const EVENT_FIELD_ORDER = ["title", "category", "format", "description", "startDate", "startTime", "endDate", "endTime", "venue", "link", "banner"] as const;

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function isUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function checkBanner(file: File): string | null {
  if (!BANNER_TYPES.includes(file.type)) return "Use a JPG, PNG or WebP image";
  if (file.size > BANNER_MAX_BYTES) return "Use an image under 5 MB";
  return null;
}

/**
 * Checks the form. A draft only needs a title. Publishing needs everything on this step.
 * `now` is "YYYY-MM-DDTHH:mm" in Lagos. Pass it in so this stays free of the clock (and safe to render).
 */
export function validateEvent(v: EventValues, mode: "draft" | "publish", now: string, hasBanner: boolean): FieldErrors {
  const e: FieldErrors = {};
  const title = v.title.trim();
  if (!title) e.title = "Enter an event title";
  else if (title.length < 3) e.title = "Use at least 3 characters";
  else if (title.length > TITLE_MAX) e.title = `Use ${TITLE_MAX} characters or fewer`;

  if (v.link.trim()) {
    if (v.link.trim().length > LINK_MAX) e.link = "That link is too long";
    else if (!isUrl(v.link.trim())) e.link = "Enter a full link, like https://meet.example.com/abc";
  }
  if (v.venue.length > VENUE_MAX) e.venue = `Use ${VENUE_MAX} characters or fewer`;
  if (v.description.length > DESC_MAX) e.description = `Use ${DESC_MAX} characters or fewer`;

  const start = v.startDate && v.startTime ? `${v.startDate}T${v.startTime}` : "";
  const end = v.endDate && v.endTime ? `${v.endDate}T${v.endTime}` : "";
  if (v.startDate && !isRealDate(v.startDate)) e.startDate = "Choose a valid date";
  if (v.endDate && !isRealDate(v.endDate)) e.endDate = "Choose a valid date";
  if (!e.startDate && !e.endDate && start && end && end <= start) e.endDate = "The event must end after it starts";

  if (mode === "publish") {
    if (!EVENT_CATEGORIES.some((c) => c.value === v.category)) e.category = "Choose a category";
    if (!EVENT_FORMATS.some((f) => f.value === v.format)) e.format = "Choose a format";

    const description = v.description.trim();
    if (!description) e.description = "Describe your event";
    else if (description.length < DESC_MIN && !e.description) e.description = `Use at least ${DESC_MIN} characters`;

    if (!v.startDate) e.startDate = "Choose a start date";
    if (!v.endDate) e.endDate = "Choose an end date";
    if (!TIME_SLOTS.some((s) => s.value === v.startTime)) e.startTime = "Choose a start time";
    if (!TIME_SLOTS.some((s) => s.value === v.endTime)) e.endTime = "Choose an end time";
    if (!e.startDate && !e.startTime && start && start <= now) e.startDate = "The event must start in the future";

    if (v.format !== "online") {
      if (!v.venue.trim()) e.venue = "Enter the venue";
    }
    if (v.format === "online" && !v.link.trim()) e.link = "Enter the link attendees will use to join";
    if (!hasBanner) e.banner = "Upload a banner for your event";
  }
  return e;
}
