import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Workout } from "@/components/workout";
import { requireUser } from "@/lib/auth";
import { finishedDays, getHistory, getProfile } from "@/lib/data";
import { today } from "@/lib/dates";
import { buildPlan } from "@/lib/plan";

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
  const answers = await getProfile(user.id);
  if (!answers) redirect("/onboarding");
  const { day, exercise } = await searchParams;
  const plan = buildPlan(answers).find((d) => d.day === Number(day));
  if (!plan) redirect("/today");
  const { weekStart } = today(answers.timeZone);
  const [history, done] = await Promise.all([
    getHistory(user.id, plan.exercises.map((e) => e.id), weekStart, plan.day),
    finishedDays(user.id, weekStart),
  ]);
  return <Workout key={`${weekStart}-${plan.day}-${exercise ?? ""}`} plan={plan} history={history} week={weekStart} startAt={exercise} finished={done.includes(plan.day)} />;
}
