/* Types and constants for the admin Tickets page. The rows come from Supabase (see getAdminTickets in admin-queries.ts). */
import type { EventCategoryName } from "@/lib/admin-events-data";

export const TICKET_CATEGORIES = ["General Access", "VIP", "Student", "Early Bird", "Others"] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];
export const TICKET_STATUSES = ["Active", "Upcoming", "Paused", "Sold Out", "Ended"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type ManagedTicket = {
  /** Display code, e.g. TKT-12. */
  id: string;
  /** The ticket type's database id (what actions send). */
  typeId: string;
  name: string;
  description: string;
  category: TicketCategory;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventCategory: EventCategoryName;
  organizer: string;
  price: number;
  quantity: number;
  sold: number;
  revenue: number;
  status: TicketStatus;
  /** YYYY-MM-DD */
  salesStart: string;
  salesEnd: string;
};
