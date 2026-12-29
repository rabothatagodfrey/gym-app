import { integer, numeric, pgTable, primaryKey, date, text, timestamp } from "drizzle-orm/pg-core";
import type { Effort, Profile } from "@/lib/profile";
import { user } from "./auth-schema";

export * from "./auth-schema";

const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

/** Quiz answers. The routine is worked out from these. */
export const profile = pgTable("profile", {
  userId: owner().primaryKey(),
  place: text("place").$type<Profile["place"]>().notNull(),
  experience: text("experience").$type<Profile["experience"]>().notNull(),
  goal: text("goal").$type<Profile["goal"]>().notNull(),
  days: integer("days").array().notNull(),
  limits: text("limits").array().$type<Profile["limits"]>().notNull(),
  bodyWeight: numeric("body_weight", { precision: 4, scale: 1, mode: "number" }),
  phone: text("phone").$type<Profile["phone"]>().notNull(),
  timeZone: text("time_zone").notNull(),
  /** Monday of the week they started, for "week 3 of 12" */
  startWeek: date("start_week").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** One finished set. A workout belongs to a week and a routine day, even if it's done on another day. */
export const setLog = pgTable(
  "set_log",
  {
    userId: owner(),
    week: date("week").notNull(),
    day: integer("day").notNull(),
    exerciseId: text("exercise_id").notNull(),
    setNo: integer("set_no").notNull(),
    reps: integer("reps").notNull(),
    weight: numeric("weight", { precision: 6, scale: 2, mode: "number" }),
    effort: text("effort").$type<Effort>(),
    loggedAt: timestamp("logged_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.exerciseId, t.week, t.day, t.setNo] })],
);

export const workout = pgTable(
  "workout",
  {
    userId: owner(),
    week: date("week").notNull(),
    day: integer("day").notNull(),
    finishedAt: timestamp("finished_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.week, t.day] })],
);
