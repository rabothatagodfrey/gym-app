import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Barbell } from "@/components/barbell";
import { Workout } from "@/components/workout";
import { requireUser } from "@/lib/auth";
import { finishedDays, getHistory, getProfile } from "@/lib/data";
import { dayNames, PROGRAMME_WEEKS, today, weekNumber } from "@/lib/dates";
import { buildPlan } from "@/lib/plan";
import { plates, restPlate } from "@/lib/plates";

export const metadata: Metadata = { title: "Today | Gym App" };

type Props = { searchParams: Promise<{ day?: string | string[] }> };

export default function TodayPage({ searchParams }: Props) {
  return (
    <main className="pb-32">
      <Suspense fallback={<p className="px-5 py-10 text-steel">Loading your week</p>}>
        <Week searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Week({ searchParams }: Props) {
  const user = await requireUser();
  const answers = await getProfile(user.id);
  if (!answers) redirect("/onboarding");

  const { weekday, weekStart } = today(answers.timeZone);
  const asked = Number((await searchParams).day);
  const chosen = Number.isInteger(asked) && asked >= 1 && asked <= 5 ? asked : null;
  const day = chosen ?? weekday;

  const plan = buildPlan(answers);
  const planned = plan.find((d) => d.day === day);
  const [done, history] = await Promise.all([
    finishedDays(user.id, weekStart),
    getHistory(user.id, planned?.exercises.map((e) => e.id) ?? [], weekStart, day),
  ]);
  const weekend = day > 5;
  const missed = plan.filter((d) => d.day < weekday && !done.includes(d.day));
  const next = plan.find((d) => d.day > day) ?? plan[0];
  const colors = planned ? plates[day] : restPlate;
  const n = weekNumber(answers.startWeek, weekStart);

  return (
    <>
      <header style={{ background: colors.color, color: colors.text, paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto max-w-xl px-4 pt-4 pb-7">
          <div className="flex items-center justify-between">
            <p>{n <= PROGRAMME_WEEKS ? `Week ${n} of ${PROGRAMME_WEEKS}` : `Week ${n}`}</p>
            <Link href="/settings" className="-mr-2 flex min-h-11 items-center px-2 underline underline-offset-4 focus-visible:outline-current">
              Settings
            </Link>
          </div>
          <h1 className="wide mt-4 text-5xl sm:text-6xl">{weekend ? "Weekend" : dayNames[day - 1]}</h1>
          <p className="mt-2 text-xl font-semibold">{planned?.title ?? "Rest day"}</p>
        </div>
      </header>
      <div className="mx-auto max-w-xl">
        <nav aria-label="Your week" className="py-7">
          <Barbell training={plan.map((d) => d.day)} done={done} selected={weekend ? undefined : day} />
        </nav>
        {planned ? (
          // The key gives each workout its own fresh state when the day changes
          <Workout key={`${weekStart}-${day}`} plan={planned} history={history} week={weekStart} finished={done.includes(day)} />
        ) : (
          <div className="space-y-4 px-4 text-lg">
            <p>Your muscles grow while you rest. Eat well, sleep, and go for a walk if you feel like it.</p>
            {missed.length > 0 && !chosen && (
              <p>
                Missed one? You can still do{" "}
                <Link href={`/today?day=${missed[0].day}`} className="font-bold underline underline-offset-4">
                  {dayNames[missed[0].day - 1]}&apos;s {missed[0].title.toLowerCase()} workout
                </Link>
                .
              </p>
            )}
            <p>
              Next up: {next.title.toLowerCase()} on {dayNames[next.day - 1]}.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
