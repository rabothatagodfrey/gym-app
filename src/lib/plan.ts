import { getExercise, type ExerciseId, type Limit } from "./exercises";
import type { Profile } from "./profile";

/**
 * Turns quiz answers into a Monday to Friday routine.
 * Each session is a list of slots ("a chest press", "a row"); each slot takes the first
 * exercise that suits where the person trains and what they need to go easy on.
 */
type Place = Profile["place"];
const all = (ids: ExerciseId[]): Record<Place, ExerciseId[]> => ({ gym: ids, home: ids, bodyweight: ids });

const slots = {
  chest: { gym: ["bench-press", "dumbbell-bench", "push-up"], home: ["dumbbell-bench", "push-up"], bodyweight: ["push-up"] },
  upperChest: { gym: ["incline-press", "dumbbell-bench"], home: ["incline-press", "push-up"], bodyweight: ["decline-push-up", "push-up"] },
  shoulders: { gym: ["shoulder-press"], home: ["shoulder-press"], bodyweight: ["decline-push-up"] },
  sideShoulders: { gym: ["lateral-raise"], home: ["lateral-raise"], bodyweight: [] },
  triceps: { gym: ["triceps-pushdown"], home: ["overhead-triceps", "close-push-up"], bodyweight: ["close-push-up"] },
  dip: { gym: [], home: [], bodyweight: ["bench-dip"] },
  pullDown: { gym: ["lat-pulldown"], home: ["dumbbell-pullover"], bodyweight: ["pull-up"] },
  row: { gym: ["cable-row"], home: ["dumbbell-row"], bodyweight: ["chin-up"] },
  heavyRow: { gym: ["barbell-row", "cable-row"], home: ["dumbbell-row"], bodyweight: ["chin-up"] },
  upperBack: { gym: ["face-pull"], home: ["superman"], bodyweight: ["superman"] },
  curl: { gym: ["biceps-curl"], home: ["biceps-curl"], bodyweight: [] },
  hammer: { gym: ["hammer-curl"], home: ["hammer-curl"], bodyweight: [] },
  squat: { gym: ["back-squat", "leg-press", "hip-thrust"], home: ["goblet-squat", "single-leg-bridge"], bodyweight: ["bodyweight-squat", "single-leg-bridge"] },
  hinge: { gym: ["romanian-deadlift", "hip-thrust"], home: ["dumbbell-deadlift", "single-leg-bridge"], bodyweight: ["single-leg-bridge"] },
  legs: { gym: ["leg-press", "leg-curl"], home: ["dumbbell-lunge"], bodyweight: ["split-squat"] },
  hamstrings: { gym: ["leg-curl"], home: ["glute-bridge"], bodyweight: ["glute-bridge"] },
  glutes: { gym: ["hip-thrust"], home: ["single-leg-bridge"], bodyweight: ["single-leg-bridge"] },
  calves: all(["calf-raise"]),
  core: all(["plank"]),
  lowerCore: { gym: ["hanging-leg-raise", "reverse-crunch"], home: ["reverse-crunch"], bodyweight: ["reverse-crunch"] },
} satisfies Record<string, Record<Place, ExerciseId[]>>;

type Slot = keyof typeof slots;
type Session = { title: string; slots: Slot[] };

const push: Session = { title: "Push", slots: ["chest", "shoulders", "upperChest", "sideShoulders", "triceps", "dip"] };
const pull: Session = { title: "Pull", slots: ["pullDown", "row", "upperBack", "curl", "core"] };
const legs: Session = { title: "Legs and abs", slots: ["squat", "hinge", "hamstrings", "calves", "core"] };
const upper: Session = { title: "Upper body", slots: ["upperChest", "heavyRow", "pullDown", "sideShoulders", "hammer", "triceps"] };
const upperHeavy: Session = { title: "Upper body", slots: ["chest", "row", "shoulders", "pullDown", "curl", "triceps"] };
const lower: Session = { title: "Lower body and abs", slots: ["legs", "glutes", "hamstrings", "calves", "lowerCore"] };
const fullA: Session = { title: "Full body A", slots: ["squat", "chest", "row", "sideShoulders", "core"] };
const fullB: Session = { title: "Full body B", slots: ["hinge", "shoulders", "pullDown", "legs", "lowerCore"] };
const fullC: Session = { title: "Full body C", slots: ["glutes", "upperChest", "heavyRow", "legs", "curl", "calves"] };

const splits: Record<number, Session[]> = {
  2: [fullA, fullB],
  3: [fullA, fullB, fullC],
  4: [upperHeavy, legs, upper, lower],
  5: [push, pull, legs, upper, lower],
};

export type PlannedExercise = {
  id: ExerciseId;
  sets: number;
  /** Reps, or seconds when the exercise is held */
  low: number;
  high: number;
  rest: number;
};
export type PlannedDay = { day: number; title: string; exercises: PlannedExercise[]; finisher?: string };

function prescribe(id: ExerciseId, p: Profile): PlannedExercise {
  const ex = getExercise(id);
  const beginner = p.experience === "beginner";
  if (ex.timed) return { id, sets: 3, low: beginner ? 20 : 30, high: beginner ? 40 : 60, rest: 60 };

  const main = Boolean(ex.main);
  const sets = main && p.experience === "experienced" ? 4 : 3;
  // Low reps only make sense with weights, and once the technique is there
  if (p.goal === "strength" && main && ex.step && !beginner) return { id, sets, low: 5, high: 8, rest: 150 };
  if (main) return { id, sets, low: 8, high: 12, rest: 120 };
  return { id, sets, low: 10, high: 15, rest: 75 };
}

export function buildPlan(p: Profile): PlannedDay[] {
  const days = [...new Set(p.days)].sort((a, b) => a - b);
  const split = splits[days.length];
  if (!split) throw new Error(`No routine for ${days.length} training days`);
  const suits = (id: ExerciseId) => !getExercise(id).hardOn?.some((l: Limit) => p.limits.includes(l));

  return days.map((day, i) => {
    const picked: ExerciseId[] = [];
    for (const slot of split[i].slots) {
      const choice = (slots[slot][p.place] as ExerciseId[]).find((id) => suits(id) && !picked.includes(id));
      if (choice) picked.push(choice);
    }
    return {
      day,
      title: split[i].title,
      exercises: picked.map((id) => prescribe(id, p)),
      finisher: p.goal === "lean" ? "Finish with 15 minutes of fast walking, cycling or rowing." : undefined,
    };
  });
}

export type LoggedSet = { setNo: number; reps: number; weight: number | null };

/** What to aim for today, from what was done last time. */
export function nextTarget(plan: PlannedExercise, last: LoggedSet[]): { weight: number | null; message: string } | null {
  if (!last.length) return null;
  const ex = getExercise(plan.id);
  const unit = ex.timed ? "seconds" : "reps";
  const weights = last.map((s) => s.weight).filter((w): w is number => w !== null);
  const weight = weights.length ? Math.max(...weights) : null;
  const atWeight = last.filter((s) => s.weight === weight);
  const hitTop = atWeight.length >= plan.sets && atWeight.every((s) => s.reps >= plan.high);

  if (hitTop && ex.step && weight !== null) {
    const next = weight + ex.step;
    return { weight: next, message: `You hit ${plan.high} on every set last time. Go up to ${next} kg.` };
  }
  if (hitTop) return { weight, message: `You hit ${plan.high} ${unit} on every set last time. Slow each one down to make it harder.` };
  const best = last.map((s) => s.reps).join(", ");
  return {
    weight,
    message: `Last time: ${best} ${unit}${weight !== null ? ` at ${weight} kg` : ""}. Try to beat it.`,
  };
}

/** "Push" to "push", but "Full body A" to "full body A". */
export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** The muscles a day trains, in workout order: "Chest, shoulders and triceps". */
export function focusOf(plan: PlannedDay): string {
  const muscles = [...new Set(plan.exercises.map((e) => getExercise(e.id).muscles.split(", ")[0].toLowerCase().replace(/^(upper|lower|middle|side|rear) /, "")))].slice(0, 3);
  const text = muscles.length > 1 ? `${muscles.slice(0, -1).join(", ")} and ${muscles.at(-1)}` : muscles[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
}
