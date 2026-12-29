import "server-only";
import { and, asc, count, desc, eq, isNotNull, lt, max } from "drizzle-orm";
import { getDb } from "@/db";
import { profile, setLog, workout } from "@/db/schema";
import type { LoggedSet } from "./coach";
import { today } from "./dates";
import { buildPlan } from "./plan";
import type { Profile } from "./profile";

export async function getProfile(userId: string): Promise<(Profile & { startWeek: string }) | null> {
  const [row] = await getDb().select().from(profile).where(eq(profile.userId, userId));
  return row ?? null;
}

export async function finishedDays(userId: string, week: string) {
  const rows = await getDb()
    .select({ day: workout.day })
    .from(workout)
    .where(and(eq(workout.userId, userId), eq(workout.week, week)));
  return rows.map((r) => r.day);
}

/** Everything needed to show or check a person's routine this week. Null until they've done the quiz. */
export async function getRoutine(userId: string) {
  const answers = await getProfile(userId);
  if (!answers) return null;
  const now = today(answers.timeZone);
  // Only earlier weeks count, so the number of sets never changes in the middle of a week
  const [{ finished }] = await getDb()
    .select({ finished: count() })
    .from(workout)
    .where(and(eq(workout.userId, userId), lt(workout.week, now.weekStart)));
  const trainingWeeks = Math.floor(finished / answers.days.length);
  return { answers, now, trainingWeeks, plan: buildPlan(answers, trainingWeeks) };
}

export type History = Record<string, { current: LoggedSet[]; last: LoggedSet[]; /** Monday of the week the last sets are from */ lastWeek: string | null }>;

/** This workout's sets, and the sets from the last time each exercise was done before it. */
export async function getHistory(userId: string, ids: string[], week: string, day: number): Promise<History> {
  const history: History = Object.fromEntries(ids.map((id) => [id, { current: [], last: [], lastWeek: null }]));
  if (!ids.length) return history;
  await Promise.all(
    ids.map(async (id) => {
      const rows = await getDb()
        .select()
        .from(setLog)
        .where(and(eq(setLog.userId, userId), eq(setLog.exerciseId, id)))
        .orderBy(desc(setLog.week), desc(setLog.day), setLog.setNo)
        .limit(60);
      const before = rows.filter((r) => r.week < week || (r.week === week && r.day < day));
      const pick = (r: (typeof rows)[number]): LoggedSet => ({ setNo: r.setNo, reps: r.reps, weight: r.weight, effort: r.effort });
      history[id] = {
        current: rows.filter((r) => r.week === week && r.day === day).map(pick),
        last: before.filter((r) => r.week === before[0].week && r.day === before[0].day).map(pick),
        lastWeek: before[0]?.week ?? null,
      };
    }),
  );
  return history;
}

/** How many sets are ticked on each day of a week. */
export async function setsPerDay(userId: string, week: string): Promise<Record<number, number>> {
  const rows = await getDb()
    .select({ day: setLog.day, sets: count() })
    .from(setLog)
    .where(and(eq(setLog.userId, userId), eq(setLog.week, week)))
    .groupBy(setLog.day);
  return Object.fromEntries(rows.map((r) => [r.day, r.sets]));
}

export async function allWorkouts(userId: string) {
  return getDb().select({ week: workout.week, day: workout.day }).from(workout).where(eq(workout.userId, userId));
}

/** The heaviest set of each exercise in its first and its latest week. */
export async function strengthChanges(userId: string) {
  const rows = await getDb()
    .select({ id: setLog.exerciseId, week: setLog.week, best: max(setLog.weight) })
    .from(setLog)
    .where(and(eq(setLog.userId, userId), isNotNull(setLog.weight)))
    .groupBy(setLog.exerciseId, setLog.week)
    .orderBy(asc(setLog.week));
  const changes = new Map<string, { first: number; latest: number; weeks: number }>();
  for (const { id, best } of rows) {
    const kg = Number(best);
    const seen = changes.get(id);
    changes.set(id, seen ? { ...seen, latest: kg, weeks: seen.weeks + 1 } : { first: kg, latest: kg, weeks: 1 });
  }
  return changes;
}
