/** Nigerian numbers: accepts 0803…, 803…, 234803… and +234803… and returns +234803…, or null if it isn't a valid number. */
export function normalisePhone(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, "");
  const digits = d.startsWith("+234") ? d.slice(4) : d.startsWith("234") ? d.slice(3) : d.replace(/^0/, "");
  return /^\d{10}$/.test(digits) ? `+234${digits}` : null;
}
