import type { DashboardEvent } from "../dashboard-data";
import type { FieldErrors } from "./organizer";

export const TT_CATEGORIES = [
  { value: "general", label: "General" },
  { value: "vip", label: "VIP" },
  { value: "student", label: "Student" },
  { value: "early-bird", label: "Early Bird" },
  { value: "group", label: "Group" },
] as const;

export type TicketCategory = (typeof TT_CATEGORIES)[number]["value"];

export const TT_NAME_MAX = 60;
export const TT_DESC_MAX = 250;
export const TT_NOTE_MAX = 300;
export const TT_MIN_PRICE = 100;
export const TT_MAX_QTY = 100_000;
export const TT_MAX_PER_ORDER = 20;

export type TicketTypeValues = {
  name: string;
  category: TicketCategory | "";
  description: string;
  /** Digits, shown with commas. "0" makes the ticket free. */
  price: string;
  quantity: string;
  unlimited: boolean;
  salesStartDate: string;
  salesStartTime: string;
  salesEndDate: string;
  salesEndTime: string;
  earlyBird: boolean;
  earlyBirdPrice: string;
  earlyBirdEndDate: string;
  earlyBirdEndTime: string;
  limitOn: boolean;
  minPerOrder: string;
  maxPerOrder: string;
  approval: boolean;
  transfers: boolean;
  accessCode: string;
  note: string;
};

export const EMPTY_TICKET_TYPE: TicketTypeValues = {
  name: "",
  category: "general",
  description: "",
  price: "",
  quantity: "",
  unlimited: false,
  salesStartDate: "",
  salesStartTime: "09:00",
  salesEndDate: "",
  salesEndTime: "10:00",
  earlyBird: false,
  earlyBirdPrice: "",
  earlyBirdEndDate: "",
  earlyBirdEndTime: "23:59",
  limitOn: true,
  minPerOrder: "1",
  maxPerOrder: "5",
  approval: false,
  transfers: true,
  accessCode: "",
  note: "",
};

export const toNum = (text: string) => {
  const cleaned = text.replace(/[\s,]/g, "");
  return /^\d+$/.test(cleaned) ? Number(cleaned) : Number.NaN;
};

function to24h(label: string) {
  const m = /^(\d+):(\d+) (AM|PM)/.exec(label.trim());
  if (!m) return "09:00";
  const h = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0);
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

export type EventWindow = { startDate: string; startTime: string; endDate: string; endTime: string; title: string };

/** Start and end of an event, read from its date and its time label ("10:00 AM \u2013 4:00 PM"). */
export function eventWindow(e: DashboardEvent | undefined): EventWindow {
  if (!e) return { startDate: "", startTime: "09:00", endDate: "", endTime: "17:00", title: "" };
  const [from, to] = e.time.split("\u2013");
  return { startDate: e.date, startTime: to24h(from), endDate: e.endDate ?? e.date, endTime: to24h(to ?? from), title: e.title };
}

/** Sales end when the event starts, unless the organizer chooses otherwise. */
export function defaultsFor(e: DashboardEvent | undefined): TicketTypeValues {
  const w = eventWindow(e);
  return { ...EMPTY_TICKET_TYPE, salesEndDate: w.startDate, salesEndTime: w.startTime };
}

export const TT_FIELD_ORDER = ["name", "category", "description", "price", "quantity", "salesEndDate", "earlyBirdPrice", "earlyBirdEndDate", "minPerOrder", "maxPerOrder", "accessCode", "note"];
export const ADVANCED_FIELDS = ["accessCode", "note"];

/** Error keys match the input ids without the "tt-" prefix. A draft only needs a name. */
export function validateTicketType(v: TicketTypeValues, mode: "draft" | "publish", ctx: { window: EventWindow; takenNames: string[] }): FieldErrors {
  const e: FieldErrors = {};
  const name = v.name.trim();
  const taken = ctx.takenNames.some((n) => n.trim().toLowerCase() === name.toLowerCase());
  if (!name) e.name = "Name this ticket";
  else if (name.length > TT_NAME_MAX) e.name = `Use ${TT_NAME_MAX} characters or fewer`;
  else if (taken) e.name = "You already have a ticket with this name";
  if (v.description.length > TT_DESC_MAX) e.description = `Use ${TT_DESC_MAX} characters or fewer`;
  if (v.note.length > TT_NOTE_MAX) e.note = `Use ${TT_NOTE_MAX} characters or fewer`;
  if (v.accessCode && !/^[A-Za-z0-9-]{4,20}$/.test(v.accessCode)) e.accessCode = "Use 4 to 20 letters, numbers or hyphens";
  if (mode === "draft") return e;

  if (!v.category) e.category = "Choose a category";

  const price = toNum(v.price);
  if (!v.price.trim()) e.price = "Enter a price (0 for a free ticket)";
  else if (Number.isNaN(price)) e.price = "Digits only";
  else if (price !== 0 && price < TT_MIN_PRICE) e.price = `Use 0 for free, or at least \u20A6${TT_MIN_PRICE}`;

  const qty = toNum(v.quantity);
  if (!v.unlimited) {
    if (!v.quantity.trim()) e.quantity = "Enter a quantity";
    else if (Number.isNaN(qty) || qty < 1) e.quantity = "At least 1";
    else if (qty > TT_MAX_QTY) e.quantity = `At most ${TT_MAX_QTY.toLocaleString("en-US")}`;
  }

  const w = ctx.window;
  const start = v.salesStartDate ? `${v.salesStartDate}T${v.salesStartTime}` : "";
  const end = v.salesEndDate ? `${v.salesEndDate}T${v.salesEndTime}` : "";
  const eventEnd = w.endDate ? `${w.endDate}T${w.endTime}` : "";
  if (!v.salesEndDate) e.salesEndDate = "Choose when sales end";
  else if (start && end <= start) e.salesEndDate = "Sales must end after they start";
  else if (eventEnd && end > eventEnd) e.salesEndDate = "Sales can't run past the end of the event";

  if (v.earlyBird) {
    const eb = toNum(v.earlyBirdPrice);
    if (!v.earlyBirdPrice.trim()) e.earlyBirdPrice = "Enter the early bird price";
    else if (Number.isNaN(eb) || eb < TT_MIN_PRICE) e.earlyBirdPrice = `At least \u20A6${TT_MIN_PRICE}`;
    else if (!Number.isNaN(price) && eb >= price) e.earlyBirdPrice = "Must be lower than the regular price";
    const ebEnd = v.earlyBirdEndDate ? `${v.earlyBirdEndDate}T${v.earlyBirdEndTime}` : "";
    if (!v.earlyBirdEndDate) e.earlyBirdEndDate = "Choose when early bird pricing ends";
    else if (start && ebEnd <= start) e.earlyBirdEndDate = "Must end after sales start";
    else if (end && ebEnd >= end) e.earlyBirdEndDate = "Must end before sales end";
  }

  if (v.limitOn) {
    const min = toNum(v.minPerOrder);
    const max = toNum(v.maxPerOrder);
    if (!v.minPerOrder.trim() || Number.isNaN(min) || min < 1) e.minPerOrder = "At least 1";
    if (!v.maxPerOrder.trim() || Number.isNaN(max) || max < 1) e.maxPerOrder = "At least 1";
    else if (max > TT_MAX_PER_ORDER) e.maxPerOrder = `At most ${TT_MAX_PER_ORDER}`;
    else if (!e.minPerOrder && max < min) e.maxPerOrder = "Can't be lower than the minimum";
    else if (!v.unlimited && !Number.isNaN(qty) && max > qty) e.maxPerOrder = "More than the quantity available";
  }
  return e;
}
