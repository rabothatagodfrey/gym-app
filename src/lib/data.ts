import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profile, setLog, workout } from "@/db/schema";
import type { LoggedSet } from "./plan";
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

export type History = Record<string, { current: LoggedSet[]; last: LoggedSet[] }>;

/** This workout's sets, and the sets from the last time each exercise was done before it. */
export async function getHistory(userId: string, ids: string[], week: string, day: number): Promise<History> {
  const history: History = Object.fromEntries(ids.map((id) => [id, { current: [], last: [] }]));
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
      const pick = (r: (typeof rows)[number]): LoggedSet => ({ setNo: r.setNo, reps: r.reps, weight: r.weight });
      history[id] = {
        current: rows.filter((r) => r.week === week && r.day === day).map(pick),
        last: before.filter((r) => r.week === before[0].week && r.day === before[0].day).map(pick),
      };
    }),
  );
  return history;
}
