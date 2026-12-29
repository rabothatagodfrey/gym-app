import { weekNumber } from "./dates";
import { getExercise, type Exercise } from "./exercises";
import type { PlannedExercise } from "./plan";
import type { Effort, Profile } from "./profile";

/** Decides the weight and reps for every set, from the person's level and how earlier sets went. */
export type LoggedSet = { setNo: number; reps: number; weight: number | null; effort: Effort | null };
export type Advice = { weight: number | null; reps: number; message: string };
export type Lifter = Pick<Profile, "experience" | "bodyWeight">;

/** Used when someone skips the body weight question. Low, so the first weights are light. */
const FALLBACK_BODY_WEIGHT = 60;
const levels = { beginner: 0, some: 1, experienced: 2 };

/* Weights a gym actually has: dumbbells go up by 1 kg to 10, then by 2.5 */
const isDumbbell = (ex: Exercise) => ex.step === 1;
const gap = (ex: Exercise, kg: number) => (isDumbbell(ex) && kg >= 10 ? 2.5 : (ex.step ?? 1));
const lightest = (ex: Exercise) => ex.from ?? ex.step ?? 0;
const roundDown = (ex: Exercise, kg: number) => {
  const size = gap(ex, kg);
  return Math.max(lightest(ex), Math.floor(kg / size + 1e-6) * size);
};

/** The next weight up. share makes a bigger jump, such as 0.1 for 10%. */
export function heavier(ex: Exercise, kg: number | null, share = 0): number {
  if (kg === null) return isDumbbell(ex) ? 5 : lightest(ex);
  const size = gap(ex, kg);
  const next = Math.max(lightest(ex), Math.floor(kg / size + 1e-6) * size + size);
  return Math.max(next, roundDown(ex, kg * (1 + share)));
}

/** The next weight down, or the lightest there is. */
export function lighter(ex: Exercise, kg: number | null, share = 0): number {
  if (kg === null) return lightest(ex);
  return roundDown(ex, Math.min(kg - 0.01, kg * (1 - share)));
}

function firstWeight(ex: Exercise, lifter: Lifter): number | null {
  if (!ex.start) return null;
  const share = ex.start[levels[lifter.experience]];
  return share ? roundDown(ex, share * (lifter.bodyWeight ?? FALLBACK_BODY_WEIGHT)) : null;
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

type Input = {
  plan: PlannedExercise;
  lifter: Lifter;
  setNo: number;
  /** Sets already done in this workout */
  current: LoggedSet[];
  /** Sets from the last time this exercise was done */
  last: LoggedSet[];
  lastWeek: string | null;
  week: string;
};

export function advise({ plan, lifter, setNo, current, last, lastWeek, week }: Input): Advice {
  const ex = getExercise(plan.id);
  const { low, high } = plan;
  const middle = ex.timed ? low + 5 : Math.round((low + high) / 2);
  const more = ex.timed ? 5 : 1;
  const unit = ex.timed ? "seconds" : "reps";
  const previous = current.filter((s) => s.setNo < setNo).sort((a, b) => b.setNo - a.setNo)[0];

  // Later sets: react to the set just done
  if (previous) {
    const { weight, reps, effort } = previous;
    const tooHeavy = reps < low && (effort === "hard" || reps <= low - 2);
    const tooLight = effort === "easy" || reps > high;
    if (ex.step && tooLight) {
      // A first-ever weight is a guess, so it may need a bigger correction
      const next = heavier(ex, weight, last.length ? 0 : 0.1);
      return { weight: next, reps: middle, message: `That was easy, so go up to ${next} kg.` };
    }
    if (ex.step && weight !== null && tooHeavy) {
      const next = lighter(ex, weight, 0.1);
      if (next < weight) return { weight: next, reps: middle, message: `That was too heavy, so drop to ${next} kg.` };
      return { weight, reps: clamp(reps, 1, high), message: "This is the lightest there is. Do what you can with good form." };
    }
    if (!ex.step && tooLight) return { weight, reps: Math.min(high, reps + more * 2), message: `That was easy, so aim for more ${unit}.` };
    if (effort === "hard") return { weight, reps: clamp(reps - more, 1, high), message: `Hard set. ${weight !== null ? "Same weight" : "Same again"}, and stop when your form slips.` };
    return { weight, reps: clamp(reps, low, high), message: weight !== null ? "Just right. Same weight again." : "Just right. Same again." };
  }

  // First set: build on last time
  if (last.length) {
    const sets = [...last].sort((a, b) => a.setNo - b.setNo);
    const final = sets[sets.length - 1];
    const { weight } = final;
    const away = lastWeek ? weekNumber(lastWeek, week) - 1 : 0;
    if (away >= 3) {
      const back = weight !== null ? lighter(ex, weight, 0.1) : null;
      return { weight: back, reps: low, message: `Welcome back. It's been ${away} weeks, so start a bit easier.` };
    }
    // Earlier sets may have been lighter, because the weight can go up during a workout
    const mastered = sets.every((s) => (s.weight ?? 0) <= (weight ?? 0) && s.reps >= high && s.effort !== "hard") || final.effort === "easy";
    const struggled = sets.filter((s) => s.reps < low).length * 2 > sets.length;
    if (ex.step && mastered) {
      const next = heavier(ex, weight);
      return { weight: next, reps: low, message: `You're stronger than last time. Go up to ${next} kg.` };
    }
    if (ex.step && weight !== null && struggled) {
      const next = lighter(ex, weight);
      return { weight: next, reps: middle, message: next < weight ? `Last time was a fight, so drop to ${next} kg and own it.` : "Same weight. Aim for one more rep than last time." };
    }
    if (mastered) return { weight, reps: high, message: "You've mastered this. Slow each one down to make it harder." };
    const before = sets.find((s) => s.weight === weight)!.reps;
    const reps = clamp(before + more, low, high);
    return { weight, reps, message: `Last time you did ${before}. Go for ${reps}${ex.timed ? " seconds" : ""}.` };
  }

  // Never done before
  const weight = firstWeight(ex, lifter);
  if (weight === null) return { weight, reps: middle, message: "First time. Focus on good form." };
  return { weight, reps: middle, message: "First time, so this starts light. Say how it feels and the weight adjusts." };
}

/** Something light to do before the first heavy set, or null when it isn't needed. */
export function warmUp(plan: PlannedExercise, weight: number | null): number | null {
  const ex = getExercise(plan.id);
  if (!ex.main || weight === null) return null;
  const half = roundDown(ex, weight / 2);
  return half < weight * 0.75 && weight >= 10 ? half : null;
}

/** "3 sets, best 12 reps at 40 kg" */
export function summarise(plan: PlannedExercise, sets: LoggedSet[]): string {
  const best = [...sets].sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0) || b.reps - a.reps)[0];
  if (!best) return "";
  const unit = getExercise(plan.id).timed ? "seconds" : best.reps === 1 ? "rep" : "reps";
  return `${sets.length} ${sets.length === 1 ? "set" : "sets"}, best ${best.reps} ${unit}${best.weight !== null ? ` at ${best.weight} kg` : ""}`;
}
