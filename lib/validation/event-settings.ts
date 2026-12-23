import type { FieldErrors } from "./organizer";

export type Visibility = "public" | "unlisted" | "private";
export type PolicyKey = "refund" | "terms" | "privacy";

export type CustomField = { id: string; label: string };

export type AdditionalSettings = {
  requireRegistration: boolean;
  requireApproval: boolean;
  waitlist: boolean;
  /** Full name and email are always collected. */
  phone: boolean;
  institution: boolean;
  occupation: boolean;
  customFields: CustomField[];
  visibility: Visibility;
  policies: Record<PolicyKey, string>;
  checkIn: boolean;
  certificates: boolean;
  survey: boolean;
};

export const MAX_CUSTOM_FIELDS = 5;
export const CUSTOM_LABEL_MAX = 40;
export const POLICY_MAX = 2000;

export const VISIBILITY: readonly { value: Visibility; label: string; hint: string; badge: string }[] = [
  { value: "public", label: "Public", hint: "Anyone can find and register", badge: "Public Event" },
  { value: "unlisted", label: "Unlisted", hint: "Only people with the link can access", badge: "Unlisted Event" },
  { value: "private", label: "Private", hint: "Only invited people can register", badge: "Private Event" },
];

export const POLICIES: readonly { key: PolicyKey; title: string; hint: string; placeholder: string }[] = [
  { key: "refund", title: "Refund Policy", hint: "Set your ticket refund and cancellation rules.", placeholder: "e.g. Tickets can be refunded up to 7 days before the event. After that, all sales are final." },
  { key: "terms", title: "Terms & Conditions", hint: "Add event-specific terms for attendees.", placeholder: "e.g. Attendees must carry a valid ID. The organizer may refuse entry for unsafe behaviour." },
  { key: "privacy", title: "Privacy Policy", hint: "Specify how attendee data will be used.", placeholder: "e.g. We use your details only to run this event and won't share them with third parties." },
];

export const DEFAULT_SETTINGS: AdditionalSettings = {
  requireRegistration: true,
  requireApproval: false,
  waitlist: true,
  phone: true,
  institution: false,
  occupation: false,
  customFields: [],
  visibility: "public",
  policies: { refund: "", terms: "", privacy: "" },
  checkIn: true,
  certificates: false,
  survey: true,
};

const BUILT_IN = ["full name", "name", "email address", "email", "phone number", "phone", "institution / organization", "institution", "organization", "occupation / role", "occupation", "role"];

/** Names of the details we'll collect, for the summary. */
export function collectedFields(s: AdditionalSettings) {
  const names = ["Name", "Email"];
  if (s.phone) names.push("Phone");
  if (s.institution) names.push("Institution");
  if (s.occupation) names.push("Occupation");
  for (const f of s.customFields) if (f.label.trim()) names.push(f.label.trim());
  return names;
}

/** Error keys are the ids of the inputs on the page. */
export function validateEventSettings(s: AdditionalSettings): FieldErrors {
  const e: FieldErrors = {};
  const seen = new Set<string>(BUILT_IN);
  for (const f of s.customFields) {
    const label = f.label.trim();
    const key = label.toLowerCase();
    if (!label) e[`as-cf-${f.id}`] = "Name this field";
    else if (label.length > CUSTOM_LABEL_MAX) e[`as-cf-${f.id}`] = `Use ${CUSTOM_LABEL_MAX} characters or fewer`;
    else if (seen.has(key)) e[`as-cf-${f.id}`] = "You already collect this";
    seen.add(key);
  }
  if (s.customFields.length > MAX_CUSTOM_FIELDS) e["as-cf-list"] = `Add at most ${MAX_CUSTOM_FIELDS} custom fields`;
  for (const p of POLICIES) {
    if (s.policies[p.key].length > POLICY_MAX) e[`as-policy-${p.key}`] = `Use ${POLICY_MAX.toLocaleString("en-US")} characters or fewer`;
  }
  return e;
}
