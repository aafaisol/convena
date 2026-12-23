export const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;

/** Only English is offered because nothing is translated yet. */
export const LANGUAGES = [
  { value: "en-NG", label: "English (Nigeria)" },
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "en-US", label: "English (United States)" },
] as const;

export const TIMEZONES = [
  { value: "Africa/Lagos", label: "(WAT) West Africa Time – Lagos" },
  { value: "Africa/Accra", label: "(GMT) Greenwich Mean Time – Accra" },
  { value: "Africa/Nairobi", label: "(EAT) East Africa Time – Nairobi" },
  { value: "Africa/Johannesburg", label: "(SAST) South Africa Standard Time – Johannesburg" },
  { value: "Africa/Cairo", label: "(EET) Eastern European Time – Cairo" },
  { value: "Europe/London", label: "(GMT/BST) London" },
  { value: "America/New_York", label: "(ET) Eastern Time – New York" },
  { value: "Asia/Dubai", label: "(GST) Gulf Standard Time – Dubai" },
] as const;

export const CURRENCIES = [
  { value: "NGN", label: "₦ Nigerian Naira (NGN)" },
  { value: "GHS", label: "GH₵ Ghanaian Cedi (GHS)" },
  { value: "KES", label: "KSh Kenyan Shilling (KES)" },
  { value: "ZAR", label: "R South African Rand (ZAR)" },
  { value: "USD", label: "$ US Dollar (USD)" },
  { value: "GBP", label: "£ British Pound (GBP)" },
  { value: "EUR", label: "€ Euro (EUR)" },
] as const;

export const DATE_FORMATS = [
  { value: "dd-mmm-yyyy", label: "DD MMM, YYYY (e.g. 20 Dec, 2026)" },
  { value: "dd/mm/yyyy", label: "DD/MM/YYYY (e.g. 20/12/2026)" },
  { value: "mm/dd/yyyy", label: "MM/DD/YYYY (e.g. 12/20/2026)" },
  { value: "yyyy-mm-dd", label: "YYYY-MM-DD (e.g. 2026-12-20)" },
] as const;

export const TIME_FORMATS = [
  { value: "12h", label: "12-hour (e.g. 4:30 PM)" },
  { value: "24h", label: "24-hour (e.g. 16:30)" },
] as const;

type Values<T extends readonly { value: string }[]> = T[number]["value"];

export type Preferences = {
  theme: Values<typeof THEMES>;
  language: Values<typeof LANGUAGES>;
  timezone: Values<typeof TIMEZONES>;
  currency: Values<typeof CURRENCIES>;
  dateFormat: Values<typeof DATE_FORMATS>;
  timeFormat: Values<typeof TIME_FORMATS>;
  eventPublic: boolean;
  eventCheckIn: boolean;
  eventResale: boolean;
  showTips: boolean;
  showRecommendations: boolean;
};

/** What "Reset to Default" goes back to, and the PLACEHOLDER saved state. */
export const PREFERENCE_DEFAULTS: Preferences = {
  theme: "light",
  language: "en-NG",
  timezone: "Africa/Lagos",
  currency: "NGN",
  dateFormat: "dd-mmm-yyyy",
  timeFormat: "24h",
  eventPublic: true,
  eventCheckIn: true,
  eventResale: false,
  showTips: true,
  showRecommendations: true,
};
