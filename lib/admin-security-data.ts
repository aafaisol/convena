/* PLACEHOLDER DATA. Replace with the platform_settings row, the admin accounts and their sessions (Supabase Auth), and the audit log once they exist. */

export const SESSION_TIMEOUTS = [
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "60", label: "1 hour" },
  { value: "120", label: "2 hours" },
] as const;

export const LOGIN_LIMITS = [
  { value: "3", label: "3 attempts" },
  { value: "5", label: "5 attempts" },
  { value: "10", label: "10 attempts" },
] as const;

export type SecuritySettings = {
  twoFactor: boolean;
  strongPasswords: boolean;
  sessionTimeout: (typeof SESSION_TIMEOUTS)[number]["value"];
  loginLimit: (typeof LOGIN_LIMITS)[number]["value"];
  ipWhitelisting: boolean;
  /** One IPv4 address (or range like 102.89.0.0/16) per line. */
  allowedIps: string;
  activityAlerts: boolean;
  dataEncryption: boolean;
};

export const SAVED_SECURITY: SecuritySettings = {
  twoFactor: true,
  strongPasswords: true,
  sessionTimeout: "30",
  loginLimit: "5",
  ipWhitelisting: false,
  allowedIps: "",
  activityAlerts: true,
  dataEncryption: true,
};

export const ADMIN_ACCOUNT_STATS = { admins: 6, withTwoFactor: 4 };

export const PASSWORD_RULES = ["Min. 8 characters", "Uppercase (A-Z)", "Lowercase (a-z)", "Number (0-9)", "Special character (!@#$)"] as const;

export type AdminSession = { id: string; device: "laptop" | "phone"; name: string; location: string; seen: string; current: boolean };

export const SESSIONS: AdminSession[] = [
  { id: "s1", device: "laptop", name: "Windows • Chrome", location: "Lagos, Nigeria", seen: "Current Session", current: true },
  { id: "s2", device: "phone", name: "iPhone • Safari", location: "Lagos, Nigeria", seen: "2 hours ago", current: false },
  { id: "s3", device: "laptop", name: "MacBook • Chrome", location: "Abuja, Nigeria", seen: "Yesterday, 8:14 PM", current: false },
  { id: "s4", device: "laptop", name: "Windows • Edge", location: "Lagos, Nigeria", seen: "Yesterday, 3:40 PM", current: false },
  { id: "s5", device: "phone", name: "Android • Chrome", location: "Ibadan, Nigeria", seen: "Dec 18, 2026, 6:02 PM", current: false },
  { id: "s6", device: "laptop", name: "Windows • Firefox", location: "Osogbo, Nigeria", seen: "Dec 18, 2026, 11:20 AM", current: false },
  { id: "s7", device: "laptop", name: "MacBook • Safari", location: "Abuja, Nigeria", seen: "Dec 17, 2026, 9:05 AM", current: false },
  { id: "s8", device: "phone", name: "iPhone • Safari", location: "Lagos, Nigeria", seen: "Dec 17, 2026, 8:31 AM", current: false },
  { id: "s9", device: "laptop", name: "Windows • Chrome", location: "Port Harcourt, Nigeria", seen: "Dec 16, 2026, 4:32 PM", current: false },
  { id: "s10", device: "laptop", name: "Linux • Chrome", location: "Lagos, Nigeria", seen: "Dec 16, 2026, 1:15 PM", current: false },
  { id: "s11", device: "phone", name: "Android • Firefox", location: "Kano, Nigeria", seen: "Dec 15, 2026, 7:48 PM", current: false },
  { id: "s12", device: "laptop", name: "Windows • Chrome", location: "Lagos, Nigeria", seen: "Dec 15, 2026, 10:02 AM", current: false },
];

export type ActivityKind = "login" | "twofactor" | "password" | "failed";
export const ACTIVITY: { id: string; kind: ActivityKind; title: string; detail: string; when: string }[] = [
  { id: "a1", kind: "login", title: "Successful Login", detail: "Admin Portal • Lagos, Nigeria", when: "Today, 10:24 AM" },
  { id: "a2", kind: "twofactor", title: "2FA Enabled", detail: "By Faisol Abdulakeem", when: "Today, 9:18 AM" },
  { id: "a3", kind: "password", title: "Password Changed", detail: "By Hameedah Ibraheem", when: "Dec 16, 2026, 4:32 PM" },
  { id: "a4", kind: "failed", title: "Failed Login Attempt", detail: "IP: 102.89.31.24 • 3 attempts", when: "Dec 15, 2026, 11:07 PM" },
];
