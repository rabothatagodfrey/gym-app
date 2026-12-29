import { Check, Settings } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FinishButton } from "@/components/finish-button";
import { Button } from "@/components/ui/button";
import { WeekStrip } from "@/components/week-strip";
import { requireUser } from "@/lib/auth";
import { finishedDays, getHistory, getRoutine, setsPerDay, type History } from "@/lib/data";
import { advise, type Lifter } from "@/lib/coach";
import { dayNames, PROGRAMME_WEEKS, weekNumber } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { focusOf, lowerFirst, type PlannedDay } from "@/lib/plan";

export const metadata: Metadata = { title: "Today | Gym App" };

type Props = { searchParams: Promise<{ day?: string | string[] }> };

export default function TodayPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading your week</p>}>
      <Week searchParams={searchParams} />
    </Suspense>
  );
}

const setCount = (d: PlannedDay) => d.exercises.reduce((n, e) => n + e.sets, 0);

async function Week({ searchParams }: Props) {
  const user = await requireUser();
  const routine = await getRoutine(user.id);
  if (!routine) redirect("/onboarding");
  const { answers, plan } = routine;

  const { weekday, weekStart } = routine.now;
  const asked = Number((await searchParams).day);
  const chosen = Number.isInteger(asked) && asked >= 1 && asked <= 5 ? asked : null;
  const day = chosen ?? weekday;

  const planned = plan.find((d) => d.day === day);
  const [done, logged, history] = await Promise.all([
    finishedDays(user.id, weekStart),
    setsPerDay(user.id, weekStart),
    getHistory(user.id, planned?.exercises.map((e) => e.id) ?? [], weekStart, day),
  ]);
  const weekend = day > 5;
  const week = weekNumber(answers.startWeek, weekStart);
  const strip = dayNames.map((_, i) => {
    const d = plan.find((p) => p.day === i + 1);
    const state = !d ? ("rest" as const) : done.includes(i + 1) ? ("done" as const) : ("todo" as const);
    return { day: i + 1, state, progress: d ? (logged[i + 1] ?? 0) / setCount(d) : 0 };
  });

  return (
    <>
      <header>
        <div className="flex items-center justify-between">
          <p className="font-semibold text-muted-foreground">{week <= PROGRAMME_WEEKS ? `Week ${week} of ${PROGRAMME_WEEKS}` : `Week ${week}`}</p>
          <Link href="/settings" aria-label="Settings" className="-mr-2.5 flex size-11 items-center justify-center rounded-full">
            <Settings className="size-6" aria-hidden />
          </Link>
        </div>
        <h1 className="display text-7xl">{weekend ? "Weekend" : dayNames[day - 1]}</h1>
      </header>
      <nav aria-label="Your week" className="mt-5">
        <WeekStrip days={strip} selected={weekend ? undefined : day} />
      </nav>
      {planned ? (
        <Planned plan={planned} week={weekStart} finished={done.includes(day)} history={history} lifter={{ experience: answers.experience, bodyWeight: answers.bodyWeight }} />
      ) : (
        <Rest
          missed={chosen ? undefined : plan.find((d) => d.day < weekday && !done.includes(d.day))}
          next={plan.find((d) => d.day > day) ?? plan[0]}
        />
      )}
    </>
  );
}

function Planned({ plan, week, finished, history, lifter }: { plan: PlannedDay; week: string; finished: boolean; history: History; lifter: Lifter }) {
  const logged = plan.exercises.map((e) => Math.min(e.sets, history[e.id].current.length));
  const total = setCount(plan);
  const ticked = logged.reduce((a, b) => a + b, 0);
  const firstSet = (e: PlannedDay["exercises"][number]) => {
    const { last, lastWeek } = history[e.id];
    const { reps, weight } = advise({ plan: e, lifter, setNo: 1, current: [], last, lastWeek, week });
    return `${e.sets} x ${reps}${getExercise(e.id).timed ? " s" : ""}${weight !== null ? `, ${weight} kg` : ""}`;
  };
  const href = `/workout?day=${plan.day}`;
  return (
    <>
      {finished ? (
        <section className="mt-5 rounded-3xl bg-card p-5">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-black">
              <Check className="size-9" strokeWidth={3.5} aria-hidden />
            </span>
            <div>
              <h2 className="display text-4xl">{plan.title} is done</h2>
              <p className="mt-1 text-lg text-muted-foreground">
                {ticked} of {total} sets
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button asChild variant="secondary" className="px-3">
              <Link href={href}>Edit sets</Link>
            </Button>
            <FinishButton week={week} day={plan.day} finished={false} variant="outline" className="px-3">
              Not done
            </FinishButton>
          </div>
        </section>
      ) : (
        <section className="mt-5 rounded-3xl bg-primary p-5 text-primary-foreground">
          <h2 className="display text-[4.25rem] text-balance">{plan.title}</h2>
          <p className="mt-2 text-lg font-semibold">{focusOf(plan)}</p>
          <Button asChild size="big" className="mt-5 w-full bg-black text-white hover:bg-black/85">
            <Link href={href}>{ticked ? "Continue workout" : "Start workout"}</Link>
          </Button>
          {ticked > 0 && (
            <FinishButton week={week} day={plan.day} finished variant="outline" className="mt-2.5 w-full border-black hover:bg-black/10">
              Finish early
            </FinishButton>
          )}
        </section>
      )}
      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold">{plan.exercises.length} exercises</h2>
          <p className="font-semibold text-muted-foreground">{ticked ? `${ticked} of ${total} sets` : `${total} sets`}</p>
        </div>
        {lifter.bodyWeight === null && (
          <p className="mt-2">
            <Link href="/onboarding" className="font-semibold text-primary underline underline-offset-4">
              Add your body weight
            </Link>{" "}
            to get better starting weights.
          </p>
        )}
        <ul className="mt-2 divide-y border-t">
          {plan.exercises.map((e, i) => (
            <li key={e.id}>
              <Link href={`${href}&exercise=${e.id}`} className="flex min-h-14 items-center justify-between gap-4 text-lg font-semibold">
                <span>{getExercise(e.id).name}</span>
                {logged[i] >= e.sets ? (
                  <>
                    <Check className="size-6 shrink-0 text-primary" strokeWidth={3.5} aria-hidden />
                    <span className="sr-only">Done</span>
                  </>
                ) : (
                  <span className="shrink-0 text-muted-foreground">{logged[i] ? `${logged[i]} of ${e.sets} sets` : firstSet(e)}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Rest({ missed, next }: { missed?: PlannedDay; next: PlannedDay }) {
  return (
    <>
      <section className="mt-5 rounded-3xl bg-card p-5">
        <h2 className="display text-6xl">Rest day</h2>
        <p className="mt-3 text-lg">Your muscles grow while you rest. Eat well, sleep, and go for a walk if you feel like it.</p>
        <p className="mt-3 text-lg text-muted-foreground">
          Next: {lowerFirst(next.title)} on {dayNames[next.day - 1]}
        </p>
      </section>
      {missed && (
        <Button asChild size="big" className="mt-4 w-full">
          <Link href={`/today?day=${missed.day}`}>Catch up on {dayNames[missed.day - 1]}</Link>
        </Button>
      )}
    </>
  );
}
