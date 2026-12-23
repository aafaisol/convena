/* Shape of one row in Tickets > Check-ins. Rows come from issued tickets in Supabase (see lib/dashboard-queries.ts). */

export type CheckInAttendee = {
  /** Unique within an event */
  id: string;
  /** What a QR code or handheld scanner reads, e.g. "TKT-10023-2" */
  code: string;
  name: string;
  email: string;
  ticketType: string;
  /** "YYYY-MM-DDTHH:mm" Lagos time, or null */
  checkedInAt: string | null;
};
