/* PLACEHOLDER DATA. Replace with the platform_settings row and real send counts from the notifications log once they exist. */

export const NOTIFICATION_STATS = {
  sent: 124_580,
  delivered: 122_940,
  opened: 76_340,
  clicked: 18_520,
};

export const CHANNELS = ["email", "push", "whatsapp"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_INFO: Record<Channel, { title: string; description: string; short: string }> = {
  email: { title: "Email Notifications", description: "Send important updates and event information via email.", short: "Email" },
  push: { title: "Push Notifications", description: "Send real-time updates to web and mobile users.", short: "Push" },
  whatsapp: { title: "WhatsApp Notifications", description: "Send key alerts and ticket information via WhatsApp.", short: "WhatsApp" },
};

export const NOTIFICATION_TYPES = ["ticketPurchase", "eventUpdates", "checkInConfirmation", "payoutUpdates", "platformAnnouncements"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const TYPE_INFO: Record<NotificationType, { title: string; description: string }> = {
  ticketPurchase: { title: "Ticket Purchase", description: "Notify users when a ticket purchase is successful." },
  eventUpdates: { title: "Event Updates", description: "Send updates about event changes (date, time, venue, etc.)." },
  checkInConfirmation: { title: "Check-in Confirmation", description: "Notify attendees when they are successfully checked in." },
  payoutUpdates: { title: "Payout Updates", description: "Notify organizers about payout status and settlements." },
  platformAnnouncements: { title: "Platform Announcements", description: "Send important updates, maintenance notices and new features." },
};

export type Matrix = Record<NotificationType, Record<Channel, boolean>>;

export type NotificationSettings = {
  channels: Record<Channel, boolean>;
  matrix: Matrix;
};

export const DEFAULT_MATRIX: Matrix = {
  ticketPurchase: { email: true, push: true, whatsapp: false },
  eventUpdates: { email: true, push: true, whatsapp: false },
  checkInConfirmation: { email: false, push: true, whatsapp: false },
  payoutUpdates: { email: true, push: false, whatsapp: false },
  platformAnnouncements: { email: true, push: true, whatsapp: false },
};

export const SAVED_NOTIFICATIONS: NotificationSettings = {
  channels: { email: true, push: true, whatsapp: false },
  matrix: DEFAULT_MATRIX,
};
