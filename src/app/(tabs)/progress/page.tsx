import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { allWorkouts, getProfile, strengthChanges } from "@/lib/data";
import { dayNames, PROGRAMME_WEEKS, today, weekNumber } from "@/lib/dates";
import { exercises, getExercise, type ExerciseId } from "@/lib/exercises";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Progress | Gym App" };

export default function ProgressPage() {
  return (
    <>
      <h1 className="display text-7xl">Progress</h1>
      <Suspense fallback={<p className="mt-4 text-muted-foreground">Loading your progress</p>}>
        <Results />
      </Suspense>
    </>
  );
}

async function Results() {
  const user = await requireUser();
  const answers = await getProfile(user.id);
  if (!answers) redirect("/onboarding");
  const [workouts, strength] = await Promise.all([allWorkouts(user.id), strengthChanges(user.id)]);
  const now = today(answers.timeZone);
  const week = weekNumber(answers.startWeek, now.weekStart);
  // Shows 12 weeks at a time, and starts a new block after that
  const from = Math.floor((week - 1) / PROGRAMME_WEEKS) * PROGRAMME_WEEKS + 1;
  const done = new Set(workouts.map((w) => `${weekNumber(answers.startWeek, w.week)}-${w.day}`));
  const lifts = [...strength].filter(([id]) => id in exercises).map(([id, change]) => ({ name: getExercise(id as ExerciseId).name, ...change }));
  lifts.sort((a, b) => b.latest - b.first - (a.latest - a.first) || b.latest - a.latest);

  return (
    <>
      <section className="mt-6 rounded-3xl bg-primary p-5 text-primary-foreground">
        <p className="display text-8xl tabular-nums">{workouts.length}</p>
        <p className="mt-1 text-lg font-semibold">{workouts.length === 1 ? "workout" : "workouts"} finished</p>
      </section>
      <section className="mt-6">
        <h2 className="text-xl font-bold">
          Weeks {from} to {from + PROGRAMME_WEEKS - 1}
        </h2>
        <div aria-hidden className="mt-3 flex gap-2 rounded-3xl bg-card p-4">
          <div className="grid grid-rows-5 gap-1 text-sm font-semibold text-muted-foreground">
            {dayNames.map((d) => (
              <span key={d} className="flex items-center">
                {d.slice(0, 1)}
              </span>
            ))}
          </div>
          <div className="grid flex-1 grid-cols-12 gap-1">
            {Array.from({ length: PROGRAMME_WEEKS }, (_, w) => from + w).map((w) => (
              <div key={w} className="grid grid-rows-5 gap-1">
                {dayNames.map((d, i) => (
                  <span
                    key={d}
                    className={cn("aspect-square rounded-[5px]", done.has(`${w}-${i + 1}`) ? "bg-primary" : answers.days.includes(i + 1) ? "bg-[#454545]" : "bg-[#262626]", w === week && i + 1 === now.weekday && "outline-2 outline-white")}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-muted-foreground">Yellow is a finished workout. The white outline is today.</p>
      </section>
      <section className="mt-6">
        <h2 className="text-xl font-bold">Heaviest sets</h2>
        {lifts.length ? (
          <ul className="mt-2 divide-y border-t">
            {lifts.map((l) => (
              <li key={l.name} className="flex min-h-14 items-center justify-between gap-4 text-lg font-semibold">
                <span>{l.name}</span>
                <span className="shrink-0 tabular-nums">
                  {l.weeks > 1 && <span className="text-muted-foreground">{l.first} to </span>}
                  <span className={cn(l.latest > l.first && "text-primary")}>{l.latest} kg</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-lg text-muted-foreground">Tick a set with a weight and it shows up here.</p>
        )}
      </section>
    </>
  );
}
