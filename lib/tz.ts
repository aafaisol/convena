/** Time zone helpers for turning the form's "date + time in the event's zone" into a UTC timestamp. */

function offsetMs(utcMs: number, timeZone: string) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const g = (t: string) => Number(f.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** "2027-03-14", "09:30", "Africa/Lagos" -> "2027-03-14T08:30:00.000Z" */
export function zonedToUtcIso(date: string, time: string, timeZone: string) {
  const guess = Date.parse(`${date}T${time}:00Z`);
  let utc = guess - offsetMs(guess, timeZone);
  const second = offsetMs(utc, timeZone);
  utc = guess - second;
  return new Date(utc).toISOString();
}
