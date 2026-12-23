export const CHANNELS = [
  { key: "email", title: "Email Notifications", description: "Receive updates in your inbox", short: "Email" },
  { key: "push", title: "Push Notifications", description: "Get real-time alerts in the app", short: "Push" },
  { key: "whatsapp", title: "WhatsApp Notifications", description: "Get key updates on WhatsApp", short: "WhatsApp" },
] as const;

export type ChannelKey = (typeof CHANNELS)[number]["key"];

export const CATEGORIES = [
  { key: "events", title: "Event Updates", description: "Event creation, approval, changes and reminders.", icon: "calendar" },
  { key: "sales", title: "Ticket & Sales", description: "New ticket purchases, sales summaries and low ticket alerts.", icon: "ticket" },
  { key: "payouts", title: "Payouts & Earnings", description: "Payout requests, processing updates and completion alerts.", icon: "coins" },
  { key: "attendees", title: "Attendee Activity", description: "New registrations, check-ins and attendance summaries.", icon: "user" },
  { key: "security", title: "Account & Security", description: "Login alerts, password changes and security updates.", icon: "shield" },
  { key: "product", title: "Product & Platform Updates", description: "New features, improvements and important announcements.", icon: "megaphone" },
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

export type NotificationSettings = {
  channels: Record<ChannelKey, boolean>;
  prefs: Record<CategoryKey, Record<ChannelKey, boolean>>;
};

/** What "Reset to Default" goes back to. */
export const NOTIFICATION_DEFAULTS: NotificationSettings = {
  channels: { email: true, push: true, whatsapp: false },
  prefs: {
    events: { email: true, push: true, whatsapp: false },
    sales: { email: true, push: true, whatsapp: true },
    payouts: { email: true, push: false, whatsapp: false },
    attendees: { email: true, push: true, whatsapp: false },
    security: { email: true, push: true, whatsapp: true },
    product: { email: true, push: false, whatsapp: false },
  },
};
