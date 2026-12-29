import { describe, expect, test } from "vitest";
import { exercises, getExercise, type ExerciseId, type Limit } from "./exercises";
import { advise, heavier, lighter, type LoggedSet } from "./coach";
import { bend, figures, poseAt, shoulderOf, ARM, LEG, type Figure } from "./figures";
import { buildPlan, focusOf, levelAfter } from "./plan";
import { profileSchema, type Profile } from "./profile";
import { today, weekNumber } from "./dates";

const base: Profile = { place: "gym", experience: "beginner", goal: "lean", days: [1, 2, 3, 4, 5], limits: [], bodyWeight: 75, phone: "iphone", timeZone: "Africa/Johannesburg" };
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

describe("coach", () => {
  const bench = { id: "bench-press" as ExerciseId, sets: 3, low: 8, high: 12, rest: 120 };
  const week = "2027-01-11";
  const set = (setNo: number, reps: number, weight: number | null, effort: LoggedSet["effort"] = "good"): LoggedSet => ({ setNo, reps, weight, effort });
  const ask = (o: Partial<Parameters<typeof advise>[0]> = {}) =>
    advise({ plan: bench, lifter: { experience: "beginner", bodyWeight: 75 }, setNo: 1, current: [], last: [], lastWeek: "2027-01-04", week, ...o });

  test("first weight depends on experience and body weight", () => {
    const first = (experience: Profile["experience"], bodyWeight: number | null) => ask({ lifter: { experience, bodyWeight } }).weight;
    expect([first("beginner", 75), first("some", 75), first("experienced", 75)]).toEqual([22.5, 37.5, 52.5]);
    expect(first("beginner", null)).toBe(20); // never below the empty bar
  });
  test("every weighted exercise gets a sensible first weight for everyone", () => {
    for (const id of Object.keys(exercises) as ExerciseId[])
      for (const bodyWeight of [30, 60, 100, 250]) {
        const w = (["beginner", "some", "experienced"] as const).map((experience) => ask({ plan: { ...bench, id }, lifter: { experience, bodyWeight } }).weight ?? 0);
        expect(w[0], id).toBeLessThanOrEqual(w[1]);
        expect(w[1], id).toBeLessThanOrEqual(w[2]);
        if (!getExercise(id).step) expect(w, id).toEqual([0, 0, 0]);
      }
  });
  test("easy goes up, too heavy comes down, good stays", () => {
    const after = (s: LoggedSet, last: LoggedSet[] = [set(1, 10, 40)]) => ask({ setNo: 2, current: [s], last }).weight;
    expect(after(set(1, 10, 40, "easy"))).toBe(42.5);
    expect(after(set(1, 10, 60, "easy"), [])).toBe(65); // bigger correction the first time
    expect(after(set(1, 6, 40, "hard"))).toBe(35);
    expect(after(set(1, 9, 40, "hard"))).toBe(40);
    expect(after(set(1, 10, 40))).toBe(40);
    expect(after(set(1, 5, 20, "hard"))).toBe(20);
  });
  test("next time is heavier once every set reaches the top", () => {
    const next = (last: LoggedSet[], lastWeek = "2027-01-04") => ask({ last, lastWeek });
    expect(next([set(1, 12, 40), set(2, 12, 40), set(3, 12, 40)]).weight).toBe(42.5);
    expect(next([set(1, 12, 35), set(2, 12, 40)]).weight).toBe(42.5); // went up during the workout
    expect(next([set(1, 12, 35), set(2, 9, 40)])).toMatchObject({ weight: 40, reps: 10 });
    expect(next([set(1, 10, 40), set(2, 9, 40), set(3, 8, 40)])).toMatchObject({ weight: 40, reps: 11 });
    expect(next([set(1, 7, 40, "hard"), set(2, 6, 40, "hard"), set(3, 5, 40, "hard")]).weight).toBe(37.5);
    expect(next([set(1, 12, 40), set(2, 12, 40), set(3, 12, 40)], "2026-12-14").weight).toBe(35); // 4 weeks off
  });
  test("dumbbells use sizes a gym has", () => {
    const curl = getExercise("biceps-curl");
    expect([heavier(curl, 6), heavier(curl, 9), heavier(curl, 10), lighter(curl, 12.5), lighter(curl, 10), lighter(curl, 1)]).toEqual([7, 10, 12.5, 10, 9, 1]);
  });
  test("bodyweight and timed exercises get more reps or seconds", () => {
    expect(ask({ plan: { ...bench, id: "push-up" }, setNo: 2, current: [set(1, 9, null, "easy")] })).toMatchObject({ weight: null, reps: 11 });
    expect(ask({ plan: { ...bench, id: "plank", low: 20, high: 40 }, last: [set(1, 25, null)] })).toMatchObject({ weight: null, reps: 30 });
  });
});

test("sets and level grow with finished training weeks", () => {
  const sets = (experience: Profile["experience"], weeks: number) => buildPlan({ ...base, experience }, weeks)[0].exercises.map((e) => e.sets);
  expect(sets("beginner", 0)).toEqual([2, 2, 2, 2, 2]);
  expect(sets("beginner", 2)).toEqual([3, 3, 3, 3, 3]);
  expect(sets("beginner", 8)).toEqual([4, 4, 4, 3, 3]);
  expect(sets("experienced", 0)).toEqual([4, 4, 4, 3, 3]);
  expect([levelAfter("beginner", 25), levelAfter("beginner", 26), levelAfter("some", 78)]).toEqual(["beginner", "some", "experienced"]);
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
