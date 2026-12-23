export const INTEGRATION_CATEGORIES = [
  { key: "all", label: "All Integrations", icon: "grid" },
  { key: "payments", label: "Payments", icon: "card" },
  { key: "marketing", label: "Marketing", icon: "mail" },
  { key: "productivity", label: "Productivity", icon: "calendar" },
  { key: "automation", label: "Automation", icon: "zap" },
] as const;

export type IntegrationCategory = Exclude<(typeof INTEGRATION_CATEGORIES)[number]["key"], "all">;

export type Integration = {
  id: string;
  name: string;
  description: string;
  category: IntegrationCategory;
  /** "app" can be connected and disconnected. "key" hands out an API key instead. */
  kind: "app" | "key";
  /** Letter shown on a coloured tile. These are not the companies' logos. */
  initial?: string;
  tint: string;
  /** Mapped to a lucide icon inside the client component. */
  icon?: "webhook" | "code";
};

export const INTEGRATIONS: Integration[] = [
  { id: "stripe", name: "Stripe", description: "Accept card payments for your events.", category: "payments", kind: "app", initial: "S", tint: "bg-[#635BFF]" },
  { id: "mailchimp", name: "Mailchimp", description: "Sync attendees and grow your audience.", category: "marketing", kind: "app", initial: "M", tint: "bg-[#F2B705] !text-[#14122B]" },
  { id: "google-calendar", name: "Google Calendar", description: "Add your events to Google Calendar automatically.", category: "productivity", kind: "app", initial: "G", tint: "bg-[#2563EB]" },
  { id: "slack", name: "Slack", description: "Get real-time updates about your events and sales in Slack.", category: "productivity", kind: "app", initial: "S", tint: "bg-[#7C2D92]" },
  { id: "zapier", name: "Zapier", description: "Automate workflows with thousands of other apps.", category: "automation", kind: "app", initial: "Z", tint: "bg-[#E8590C]" },
  { id: "sendgrid", name: "SendGrid", description: "Send transactional and event emails at scale.", category: "marketing", kind: "app", initial: "SG", tint: "bg-[#0E9AA7]" },
  { id: "webhook", name: "Webhook", description: "Receive real-time event updates to your own app.", category: "automation", kind: "app", tint: "bg-[#6A12B8]", icon: "webhook" },
  { id: "api", name: "API Access", description: "Build custom integrations with the Convena API.", category: "automation", kind: "key", tint: "bg-[#14122B]", icon: "code" },
];

/** PLACEHOLDER: which integrations this organizer has connected. */
export const INITIAL_CONNECTED = ["stripe", "mailchimp"];
