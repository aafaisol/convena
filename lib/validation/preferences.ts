import { z } from "zod";

import { CURRENCIES, DATE_FORMATS, LANGUAGES, THEMES, TIME_FORMATS, TIMEZONES } from "../preferences-config";

const oneOf = <T extends readonly { value: string }[]>(list: T) => z.enum(list.map((i) => i.value) as [T[number]["value"], ...T[number]["value"][]]);

export const preferencesSchema = z.object({
  theme: oneOf(THEMES),
  language: oneOf(LANGUAGES),
  timezone: oneOf(TIMEZONES),
  currency: oneOf(CURRENCIES),
  dateFormat: oneOf(DATE_FORMATS),
  timeFormat: oneOf(TIME_FORMATS),
  eventPublic: z.boolean(),
  eventCheckIn: z.boolean(),
  eventResale: z.boolean(),
  showTips: z.boolean(),
  showRecommendations: z.boolean(),
});
