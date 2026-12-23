export type AdminSettingsSection = {
  slug: string;
  href: string;
  title: string;
  description: string;
  /** Mapped to an icon inside the client component (components can't cross from server to client). */
  icon: "general" | "branding" | "payments" | "bank" | "fees" | "bell" | "shield" | "users" | "mail" | "puzzle" | "system";
  /** Words the Settings search matches, besides the title. */
  keywords: string;
};

export const ADMIN_SETTINGS_SECTIONS: AdminSettingsSection[] = [
  { slug: "general", href: "/admin/settings", title: "General", description: "Manage your platform's basic information, contact details and preferences.", icon: "general", keywords: "platform name tagline support email phone logo favicon currency timezone date format registration event creation verification" },
  { slug: "branding", href: "/admin/settings/branding", title: "Branding", description: "Colors, logos and the look of your platform.", icon: "branding", keywords: "colors colours theme fonts logo appearance" },
  { slug: "payments", href: "/admin/settings/payments", title: "Payments", description: "Payment providers and checkout options.", icon: "payments", keywords: "paystack cards bank transfer ussd checkout gateway" },
  { slug: "payouts", href: "/admin/settings/payouts", title: "Payouts & Bank Details", description: "How and when organizers are paid.", icon: "bank", keywords: "settlement schedule minimum withdrawal bank account" },
  { slug: "fees", href: "/admin/settings/fees", title: "Fees & Commissions", description: "What Convena charges on each sale.", icon: "fees", keywords: "commission percentage service charge platform fee" },
  { slug: "notifications", href: "/admin/settings/notifications", title: "Notifications", description: "Which alerts the platform sends and to whom.", icon: "bell", keywords: "alerts email sms push" },
  { slug: "security", href: "/admin/settings/security", title: "Security", description: "Password rules, 2FA and sessions.", icon: "shield", keywords: "password two factor 2fa sessions login" },
  { slug: "users-permissions", href: "/admin/settings/users-permissions", title: "Users & Permissions", description: "Admin roles and what each can do.", icon: "users", keywords: "roles admins access team" },
  { slug: "email-templates", href: "/admin/settings/email-templates", title: "Email Templates", description: "The emails Convena sends to users.", icon: "mail", keywords: "resend ticket confirmation welcome receipt" },
  { slug: "integrations", href: "/admin/settings/integrations", title: "Integrations", description: "Connect third-party services.", icon: "puzzle", keywords: "supabase resend paystack analytics api webhooks" },
  { slug: "system", href: "/admin/settings/system", title: "System", description: "Maintenance, logs and platform health.", icon: "system", keywords: "maintenance mode logs backups status" },
];
