import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Workout } from "@/components/workout";
import { requireUser } from "@/lib/auth";
import { finishedDays, getHistory, getRoutine } from "@/lib/data";

export const metadata: Metadata = { title: "Workout | Gym App" };

type Props = { searchParams: Promise<{ day?: string; exercise?: string }> };

export default function WorkoutPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="p-5 text-muted-foreground">Loading your workout</p>}>
      <Session searchParams={searchParams} />
    </Suspense>
  );
}

async function Session({ searchParams }: Props) {
  const user = await requireUser();
  const routine = await getRoutine(user.id);
  if (!routine) redirect("/onboarding");
  const { answers, now } = routine;
  const { day, exercise } = await searchParams;
  const plan = routine.plan.find((d) => d.day === Number(day));
  if (!plan) redirect("/today");
  const { weekStart } = now;
  const [history, done] = await Promise.all([
    getHistory(user.id, plan.exercises.map((e) => e.id), weekStart, plan.day),
    finishedDays(user.id, weekStart),
  ]);
  return <Workout key={`${weekStart}-${plan.day}-${exercise ?? ""}`} plan={plan} history={history} lifter={{ experience: answers.experience, bodyWeight: answers.bodyWeight }} week={weekStart} startAt={exercise} finished={done.includes(plan.day)} />;
}
