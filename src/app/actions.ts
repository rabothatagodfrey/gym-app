"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { profile, setLog, workout } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getRoutine } from "@/lib/data";
import { today } from "@/lib/dates";
import { efforts, profileSchema, type Profile } from "@/lib/profile";

type Result = { ok: true } | { ok: false; message: string };

export async function saveProfile(input: Profile): Promise<Result> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const answers = parsed.data;
  // Keeps the original start week when someone changes their answers later
  await getDb()
    .insert(profile)
    .values({ userId: user.id, ...answers, startWeek: today(answers.timeZone).weekStart })
    .onConflictDoUpdate({ target: profile.userId, set: { ...answers, updatedAt: new Date() } });
  return { ok: true };
}

const where = z.object({ week: z.iso.date(), day: z.number().int().min(1).max(5) });
const setInput = where.extend({
  exerciseId: z.string().max(60),
  setNo: z.number().int().min(1).max(10),
  reps: z.number().int().min(1).max(999),
  weight: z.number().min(0).max(999).nullable(),
  effort: z.enum(efforts).nullable(),
});

/** The routine day being logged, if it really is in this person's plan for this week. */
async function plannedDay(input: z.infer<typeof where>) {
  const user = await requireUser();
  const routine = await getRoutine(user.id);
  if (!routine || routine.now.weekStart !== input.week) return null;
  const day = routine.plan.find((d) => d.day === input.day);
  return day ? { userId: user.id, day } : null;
}

const stale: Result = { ok: false, message: "This workout has changed. Reload the page and try again." };

export async function logSet(input: z.infer<typeof setInput>): Promise<Result> {
  const parsed = setInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the numbers for that set." };
  const s = parsed.data;
  const found = await plannedDay(s);
  const planned = found?.day.exercises.find((e) => e.id === s.exerciseId);
  if (!found || !planned || s.setNo > planned.sets) return stale;
  await getDb()
    .insert(setLog)
    .values({ userId: found.userId, ...s })
    .onConflictDoUpdate({
      target: [setLog.userId, setLog.exerciseId, setLog.week, setLog.day, setLog.setNo],
      set: { reps: s.reps, weight: s.weight, effort: s.effort, loggedAt: new Date() },
    });
  return { ok: true };
}

export async function removeSet(input: Omit<z.infer<typeof setInput>, "reps" | "weight" | "effort">): Promise<Result> {
  const parsed = setInput.omit({ reps: true, weight: true, effort: true }).safeParse(input);
  if (!parsed.success) return stale;
  const s = parsed.data;
  const user = await requireUser();
  await getDb()
    .delete(setLog)
    .where(and(eq(setLog.userId, user.id), eq(setLog.exerciseId, s.exerciseId), eq(setLog.week, s.week), eq(setLog.day, s.day), eq(setLog.setNo, s.setNo)));
  return { ok: true };
}

export async function setFinished(input: z.infer<typeof where> & { finished: boolean }): Promise<Result> {
  const parsed = where.extend({ finished: z.boolean() }).safeParse(input);
  if (!parsed.success) return stale;
  const { week, day, finished } = parsed.data;
  const found = await plannedDay({ week, day });
  if (!found) return stale;
  const db = getDb();
  if (finished) await db.insert(workout).values({ userId: found.userId, week, day }).onConflictDoNothing();
  else await db.delete(workout).where(and(eq(workout.userId, found.userId), eq(workout.week, week), eq(workout.day, day)));
  return { ok: true };
}
