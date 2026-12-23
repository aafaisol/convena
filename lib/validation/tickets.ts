import { TIME_SLOTS, type EventValues } from "./event";
import type { FieldErrors } from "./organizer";

export type TicketDraft = {
  id: string;
  name: string;
  description: string;
  /** Digits, shown with commas: "2,000" */
  price: string;
  quantity: string;
  /** On sale */
  active: boolean;
};

export type TicketSettings = {
  paid: boolean;
  salesStartDate: string;
  salesStartTime: string;
  salesEndDate: string;
  salesEndTime: string;
  limitOn: boolean;
  limit: string;
  transfers: boolean;
};

export const MAX_TICKETS = 10;
export const NAME_MAX = 60;
export const TICKET_DESC_MAX = 120;
export const MIN_PRICE = 100;
export const MAX_QTY = 100_000;

/** The sales-end picker also offers 11:59 PM, the usual "end of the day". */
export const SALES_TIME_SLOTS = [...TIME_SLOTS, { value: "23:59", label: "11:59 PM" }];

export const DEFAULT_TICKETS: TicketDraft[] = [
  { id: "t1", name: "General Admission", description: "Standard access to the event.", price: "", quantity: "", active: true },
];

export const DEFAULT_TICKET_SETTINGS: TicketSettings = {
  paid: true,
  salesStartDate: "",
  salesStartTime: "09:00",
  salesEndDate: "",
  salesEndTime: "23:59",
  limitOn: false,
  limit: "",
  transfers: true,
};

export const toInt = (text: string) => {
  const cleaned = text.replace(/[\s,]/g, "");
  return /^\d+$/.test(cleaned) ? Number(cleaned) : Number.NaN;
};

export function ticketTotals(tickets: TicketDraft[], paid: boolean) {
  const on = tickets.filter((t) => t.active);
  const quantity = on.reduce((sum, t) => sum + (toInt(t.quantity) || 0), 0);
  const revenue = paid ? on.reduce((sum, t) => sum + (toInt(t.price) || 0) * (toInt(t.quantity) || 0), 0) : 0;
  return { types: on.length, quantity, revenue };
}

/** Error keys are the ids of the inputs on the page, in the order they appear. */
export function validateTickets(tickets: TicketDraft[], s: TicketSettings, event: EventValues): FieldErrors {
  const e: FieldErrors = {};
  if (!tickets.some((t) => t.active)) e["tk-list"] = "Keep at least one ticket on sale";

  const seen = new Set<string>();
  for (const t of tickets) {
    const name = t.name.trim();
    const key = name.toLowerCase();
    if (!name) e[`tk-${t.id}-name`] = "Name this ticket";
    else if (name.length > NAME_MAX) e[`tk-${t.id}-name`] = `Use ${NAME_MAX} characters or fewer`;
    else if (seen.has(key)) e[`tk-${t.id}-name`] = "Give each ticket a different name";
    seen.add(key);

    if (t.description.length > TICKET_DESC_MAX) e[`tk-${t.id}-description`] = `Use ${TICKET_DESC_MAX} characters or fewer`;

    if (s.paid) {
      const price = toInt(t.price);
      if (!t.price.trim()) e[`tk-${t.id}-price`] = "Enter a price";
      else if (Number.isNaN(price)) e[`tk-${t.id}-price`] = "Digits only";
      else if (price < MIN_PRICE) e[`tk-${t.id}-price`] = `At least ₦${MIN_PRICE}`;
    }
    const qty = toInt(t.quantity);
    if (!t.quantity.trim()) e[`tk-${t.id}-quantity`] = "Enter a quantity";
    else if (Number.isNaN(qty) || qty < 1) e[`tk-${t.id}-quantity`] = "At least 1";
    else if (qty > MAX_QTY) e[`tk-${t.id}-quantity`] = `At most ${MAX_QTY.toLocaleString("en-US")}`;
  }

  const start = s.salesStartDate ? `${s.salesStartDate}T${s.salesStartTime}` : "";
  const end = s.salesEndDate ? `${s.salesEndDate}T${s.salesEndTime}` : "";
  const eventEnd = event.endDate && event.endTime ? `${event.endDate}T${event.endTime}` : "";
  if (!s.salesEndDate) e["tk-salesEndDate"] = "Choose when ticket sales end";
  else if (start && end <= start) e["tk-salesEndDate"] = "Sales must end after they start";
  else if (eventEnd && end > eventEnd) e["tk-salesEndDate"] = "Sales can't run past the end of the event";

  if (s.limitOn) {
    const limit = toInt(s.limit);
    if (!s.limit.trim()) e["tk-limit"] = "Enter a limit";
    else if (Number.isNaN(limit) || limit < 1) e["tk-limit"] = "At least 1";
    else if (limit > MAX_QTY * MAX_TICKETS) e["tk-limit"] = "That limit is too high";
  }
  return e;
}
