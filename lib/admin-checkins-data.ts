/* Types and constants for the admin Check-ins page. The rows come from Supabase (see getAdminCheckins in admin-queries.ts). */
import type { EventCategoryName } from "@/lib/admin-events-data";
import { TICKET_CATEGORIES, type TicketCategory } from "@/lib/admin-tickets-data";
export const CHECKIN_STATUSES = ["Checked In", "Failed"] as const;
export type CheckinStatus = (typeof CHECKIN_STATUSES)[number];
export const CHECKIN_METHODS = ["QR Code", "Manual"] as const;
export type CheckinMethod = (typeof CHECKIN_METHODS)[number];
export { TICKET_CATEGORIES };

export type ManagedCheckin = {
  /** Ticket number that was scanned. */
  id: string;
  attendee: string;
  initials: string;
  email: string;
  eventId: string;
  eventTitle: string;
  eventCategory: EventCategoryName;
  /** YYYY-MM-DD */
  eventDate: string;
  ticketType: string;
  ticketCategory: TicketCategory;
  method: CheckinMethod;
  status: CheckinStatus;
  /** Lagos wall-clock time, "YYYY-MM-DDTHH:mm" */
  checkedAt: string;
};

export type CheckinTrendPoint = { label: string; checkIns: number };
