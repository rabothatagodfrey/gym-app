import { describe, expect, test } from "vitest";
import { exercises, getExercise, type ExerciseId, type Limit } from "./exercises";
import { bend, figures, poseAt, shoulderOf, ARM, LEG, type Figure } from "./figures";
import { buildPlan, focusOf, nextTarget } from "./plan";
import { profileSchema, type Profile } from "./profile";
import { today, weekNumber } from "./dates";

const base: Profile = { place: "gym", experience: "beginner", goal: "lean", days: [1, 2, 3, 4, 5], limits: [], phone: "iphone", timeZone: "Africa/Johannesburg" };
const allLimits: Limit[] = ["knees", "back", "shoulders"];
const limitSets = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => allLimits.filter((_, i) => n & (1 << i)));

describe("routine", () => {
  test("every set of quiz answers gives a usable week", () => {
    for (const place of ["gym", "home", "bodyweight"] as const)
      for (const experience of ["beginner", "some", "experienced"] as const)
        for (const goal of ["lean", "muscle", "strength"] as const)
          for (const days of [[1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5]])
            for (const limits of limitSets) {
              const plan = buildPlan({ ...base, place, experience, goal, days, limits });
              const label = JSON.stringify({ place, days, limits });
              expect(plan.map((d) => d.day), label).toEqual(days);
              for (const day of plan) {
                const ids = day.exercises.map((e) => e.id);
                expect(new Set(ids).size, label).toBe(ids.length);
                expect(ids.length, `${label} ${day.title}: ${ids}`).toBeGreaterThanOrEqual(limits.length ? 2 : 3);
                for (const id of ids) expect(getExercise(id).hardOn?.some((l) => limits.includes(l)) ?? false, label).toBe(false);
              }
            }
  });

  test("each day says what it trains", () => {
    const [push, pull] = buildPlan(base).map(focusOf);
    expect([push, pull]).toEqual(["Chest, shoulders and triceps", "Back, shoulders and biceps"]);
  });

  test("beginners don't get low-rep heavy sets", () => {
    const plan = buildPlan({ ...base, goal: "strength" });
    expect(plan.flatMap((d) => d.exercises).every((e) => e.low >= 8)).toBe(true);
  });
});

describe("what to lift next", () => {
  const bench = { id: "bench-press" as ExerciseId, sets: 3, low: 8, high: 12, rest: 120 };
  const sets = (reps: number[], weight: number | null) => reps.map((r, i) => ({ setNo: i + 1, reps: r, weight }));

  test("goes up after hitting the top on every set", () => expect(nextTarget(bench, sets([12, 12, 12], 40))?.weight).toBe(42.5));
  test("stays put otherwise", () => expect(nextTarget(bench, sets([12, 12, 9], 40))?.weight).toBe(40));
  test("stays put when sets were skipped", () => expect(nextTarget(bench, sets([12, 12], 40))?.weight).toBe(40));
  test("says nothing the first time", () => expect(nextTarget(bench, [])).toBeNull());
});

describe("dates", () => {
  test("uses the person's own day, not the server's", () => {
    // Sunday 23:30 UTC is already Monday in Johannesburg
    const now = new Date("2026-12-27T23:30:00Z");
    expect(today("Africa/Johannesburg", now)).toEqual({ date: "2026-12-28", weekday: 1, weekStart: "2026-12-28" });
    expect(today("UTC", now)).toEqual({ date: "2026-12-27", weekday: 7, weekStart: "2026-12-21" });
  });
  test("counts weeks across the new year", () => expect(weekNumber("2026-12-28", "2027-01-11")).toBe(3));
});

test("quiz answers are checked", () => {
  expect(profileSchema.safeParse({ ...base, days: [1] }).success).toBe(false);
  expect(profileSchema.safeParse({ ...base, days: [1, 1] }).success).toBe(false);
  expect(profileSchema.safeParse({ ...base, timeZone: "Mars/Base" }).success).toBe(false);
  expect(profileSchema.parse({ ...base, days: [5, 1, 1] }).days).toEqual([1, 5]);
});

test("every demo stays in the picture and its hands and feet are within reach", () => {
  for (const ex of Object.values(exercises)) expect(figures[ex.figure], ex.name).toBeDefined();
  for (const [name, f] of Object.entries(figures) as [string, Figure][])
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const p = poseAt(f, t);
      const sh = shoulderOf(p.hip, p.lean);
      const front = f.view === "front";
      const from = front ? ([sh[0] + 16, sh[1]] as [number, number]) : sh;
      const hand = front ? ([120 + p.hand[0], p.hand[1]] as [number, number]) : p.hand;
      const hip = front ? ([p.hip[0] + 8, p.hip[1]] as [number, number]) : p.hip;
      const foot = front ? ([120 + p.foot[0], p.foot[1]] as [number, number]) : p.foot;
      const arm = bend(from, hand, ARM, f.elbow);
      const leg = bend(hip, foot, LEG, f.knee);
      expect(Math.hypot(arm.end[0] - hand[0], arm.end[1] - hand[1]), `${name} hand at ${t}`).toBeLessThan(3);
      expect(Math.hypot(leg.end[0] - foot[0], leg.end[1] - foot[1]), `${name} foot at ${t}`).toBeLessThan(3);
      for (const [x, y] of [sh, arm.joint, arm.end, leg.joint, leg.end]) {
        expect(x, name).toBeGreaterThan(8);
        expect(x, name).toBeLessThan(232);
        expect(y, `${name} at ${t}`).toBeLessThan(201);
      }
    }
});
