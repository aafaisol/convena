/* PLACEHOLDER DATA. Replace with the platform_settings row, the platform's own bank account and the organizer_bank_accounts
   table (paged and filtered on the server) once they exist. */
import { PENDING_TOTAL } from "@/lib/admin-payouts-data";

export const PAYOUT_METHODS = [
  { value: "bank-transfer", label: "Direct Bank Transfer" },
  { value: "paystack-transfer", label: "Paystack Transfers" },
] as const;

export const PAYOUT_SCHEDULES = [
  { value: "on-request", label: "On Request (Manual Approval)" },
  { value: "weekly", label: "Weekly (every Monday)" },
  { value: "biweekly", label: "Every 2 weeks" },
  { value: "monthly", label: "Monthly (1st of the month)" },
] as const;

export const PROCESSING_TIMES = [
  { value: "same-day", label: "Same day" },
  { value: "1-3", label: "1 – 3 business days" },
  { value: "3-5", label: "3 – 5 business days" },
  { value: "5-7", label: "5 – 7 business days" },
] as const;

export const NIGERIAN_BANKS = [
  "Access Bank",
  "Citibank Nigeria",
  "Ecobank Nigeria",
  "Fidelity Bank",
  "First Bank of Nigeria",
  "First City Monument Bank",
  "GTBank",
  "Kuda Bank",
  "Moniepoint",
  "OPay",
  "Polaris Bank",
  "Stanbic IBTC Bank",
  "Sterling Bank",
  "Union Bank",
  "United Bank for Africa",
  "Wema Bank",
  "Zenith Bank",
] as const;

export type PayoutConfig = {
  method: (typeof PAYOUT_METHODS)[number]["value"];
  schedule: (typeof PAYOUT_SCHEDULES)[number]["value"];
  /** Naira, as typed in the field (digits only). */
  minimumAmount: string;
  processingTime: (typeof PROCESSING_TIMES)[number]["value"];
  allowRequests: boolean;
  autoApprove: boolean;
  notifyOrganizer: boolean;
};

export const PAYOUT_CONFIG: PayoutConfig = {
  method: "bank-transfer",
  schedule: "on-request",
  minimumAmount: "5000",
  processingTime: "1-3",
  allowRequests: true,
  autoApprove: false,
  notifyOrganizer: true,
};

export type PlatformBank = { bankName: string; accountNumber: string; accountName: string; verified: boolean };

export const PLATFORM_BANK: PlatformBank = {
  bankName: "GTBank",
  accountNumber: "0123456789",
  accountName: "Convena Technologies Ltd.",
  verified: true,
};

/** Same figures as the Admin Payouts page (96.4M requested, 7.15M kept as fees, 4.2M waiting, 12 requests). */
export const PAYOUT_SETTINGS_STATS = {
  total: 96_400_000,
  organizerEarnings: 89_250_000,
  commissions: 7_150_000,
  pending: PENDING_TOTAL,
  pendingRequests: 12,
};

export const ACCOUNT_STATUSES = ["Verified", "Pending", "Rejected"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export type OrganizerBankAccount = {
  id: string;
  organizer: string;
  email: string;
  initials: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: AccountStatus;
  /** YYYY-MM-DD, or null until it has been verified. */
  verifiedOn: string | null;
};

const ROWS: [string, string, string, string, string, AccountStatus, string | null][] = [
  ["Tawakal Olatunji Events", "tawakal@events.com", "GTBank", "0123456789", "Tawakal Olatunji", "Verified", "2026-11-12"],
  ["Qalb Creatives", "qalb@creatives.com", "Access Bank", "0987654321", "Qalb Creatives Ltd.", "Verified", "2026-11-10"],
  ["Fountain University", "events@fountain.edu.ng", "Zenith Bank", "0456789012", "Fountain University Events", "Pending", null],
  ["Lagos Tech Collective", "hello@lagostech.co", "United Bank for Africa", "2087654321", "Lagos Tech Collective Ltd.", "Verified", "2026-11-08"],
  ["Ibadan Food Fest", "team@ibadanfoodfest.ng", "First Bank of Nigeria", "3098765432", "Ibadan Food Fest Ventures", "Verified", "2026-11-05"],
  ["Osogbo Arts Hub", "info@osogboarts.org", "Wema Bank", "0234567891", "Osogbo Arts Hub", "Pending", null],
  ["Bright Minds Academy", "events@brightminds.ng", "Fidelity Bank", "5012345678", "Bright Minds Academy Ltd.", "Verified", "2026-10-29"],
  ["Naija Comedy Nights", "bookings@naijacomedy.com", "Kuda Bank", "2012345678", "Naija Comedy Nights", "Rejected", null],
  ["Sunrise Wellness Retreats", "hello@sunrisewellness.ng", "Sterling Bank", "0067891234", "Sunrise Wellness Retreats", "Verified", "2026-10-24"],
  ["Campus Beats Live", "crew@campusbeats.live", "Moniepoint", "8123456789", "Campus Beats Live Ent.", "Pending", null],
  ["Abuja Business Summit", "office@abujasummit.com", "Stanbic IBTC Bank", "0034567812", "Abuja Business Summit Ltd.", "Verified", "2026-10-18"],
  ["Halima Bello Weddings", "halima@bellowed.com", "OPay", "9012345678", "Halima Bello", "Verified", "2026-10-15"],
  ["Greenfield Sports Club", "admin@greenfieldsc.ng", "Polaris Bank", "1012345678", "Greenfield Sports Club", "Pending", null],
  ["Praise Harvest Ministries", "events@praiseharvest.org", "Ecobank Nigeria", "4012345678", "Praise Harvest Ministries", "Verified", "2026-10-09"],
];

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export const ORGANIZER_ACCOUNTS: OrganizerBankAccount[] = ROWS.map(([organizer, email, bankName, accountNumber, accountName, status, verifiedOn], i) => ({
  id: `acct-${String(i + 1).padStart(3, "0")}`,
  organizer,
  email,
  initials: initialsOf(organizer),
  bankName,
  accountNumber,
  accountName,
  status,
  verifiedOn,
}));

/** "0123456789" → "0123 4567 89", easier to read and to read out. */
export const spaceAccountNumber = (n: string) => n.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
