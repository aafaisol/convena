const isoPlus = (base: string, days: number) => new Date(Date.parse(`${base}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/** "Joined" filter cut-offs, worked out from the real today passed down from the server. */
export function joinedBounds(today: string) {
  return { ago30: isoPlus(today, -30), ago90: isoPlus(today, -90), ago365: isoPlus(today, -365), yearStart: `${today.slice(0, 4)}-01-01` };
}
