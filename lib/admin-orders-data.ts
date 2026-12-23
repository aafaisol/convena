/* Types and constants for the admin Orders page. The rows come from Supabase (see getAdminOrders in admin-queries.ts). */
import type { EventCategoryName } from "@/lib/admin-events-data";

export const ORDER_STATUSES = ["Paid", "Pending", "Failed", "Refunded"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** The payment gateway that took the money, e.g. "Paystack"; "—" when none is recorded. */
export type PaymentMethod = string;

export type ManagedOrder = {
  /** The order reference, e.g. CVN-AB12CD34EF. */
  id: string;
  buyer: string;
  initials: string;
  email: string;
  /** The event slug. */
  eventId: string;
  eventTitle: string;
  eventCategory: EventCategoryName;
  tickets: number;
  /** Naira, what the buyer paid for tickets. */
  amount: number;
  /** Naira, what Convena keeps. */
  fee: number;
  method: PaymentMethod;
  status: OrderStatus;
  /** Lagos wall-clock time, "YYYY-MM-DDTHH:mm" */
  placedAt: string;
};

export type OrderTrendPoint = { label: string; orders: number; revenue: number };
