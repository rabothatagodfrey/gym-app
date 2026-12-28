import { z } from "zod";

const validTimeZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

/** The quiz answers. The routine is built from these. */
export const profileSchema = z.object({
  place: z.enum(["gym", "home", "bodyweight"]),
  experience: z.enum(["beginner", "some", "experienced"]),
  goal: z.enum(["lean", "muscle", "strength"]),
  /** 1 is Monday, 5 is Friday */
  days: z
    .array(z.number().int().min(1).max(5))
    .transform((d) => [...new Set(d)].sort((a, b) => a - b))
    .refine((d) => d.length >= 2, "Pick at least 2 days"),
  limits: z.array(z.enum(["knees", "back", "shoulders"])).transform((l) => [...new Set(l)]),
  phone: z.enum(["iphone", "android", "other"]),
  timeZone: z.string().max(64).refine(validTimeZone, "Unknown time zone"),
});

export type Profile = z.infer<typeof profileSchema>;
