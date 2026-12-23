export type SettingsSection = {
  slug: string;
  href: string;
  title: string;
  description: string;
  /** Mapped to an icon inside the client component (components can't cross from server to client). */
  icon: "user" | "bank" | "shield" | "bell" | "link" | "sliders";
};

export const SETTINGS_SECTIONS: SettingsSection[] = [
  { slug: "profile", href: "/dashboard/settings", title: "Profile & Organization", description: "Your information and event brand", icon: "user" },
  { slug: "payouts", href: "/dashboard/settings/payouts", title: "Payouts & Bank Details", description: "Withdrawal and payment settings", icon: "bank" },
  { slug: "security", href: "/dashboard/settings/security", title: "Security", description: "Password, 2FA and account safety", icon: "shield" },
  { slug: "notifications", href: "/dashboard/settings/notifications", title: "Notifications", description: "Choose what updates you receive", icon: "bell" },
  { slug: "integrations", href: "/dashboard/settings/integrations", title: "Integrations", description: "Connect third-party tools", icon: "link" },
  { slug: "preferences", href: "/dashboard/settings/preferences", title: "Preferences", description: "Platform and event preferences", icon: "sliders" },
];

/** Pages reached from the Profile & Organization cards. Not built yet. */
export const EXTRA_SETTINGS_PAGES: Record<string, { title: string; description: string }> = {
  verification: { title: "Request Verification", description: "Get a verified badge to build trust and credibility." },
  domain: { title: "Custom Domain", description: "Use your own domain for your event pages." },
};
