import { ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Demo } from "@/components/demo";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getRoutine } from "@/lib/data";
import { dayNames } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { focusOf, lowerFirst } from "@/lib/plan";

export const metadata: Metadata = { title: "Plan | Gym App" };

export default function PlanPage() {
  return (
    <>
      <h1 className="display text-7xl">Plan</h1>
      <Suspense fallback={<p className="mt-4 text-muted-foreground">Loading your plan</p>}>
        <Days />
      </Suspense>
    </>
  );
}

async function Days() {
  const user = await requireUser();
  const routine = await getRoutine(user.id);
  if (!routine) redirect("/onboarding");
  const { plan } = routine;
  return (
    <>
      <p className="mt-2 text-lg text-muted-foreground">Tap an exercise to see how it&apos;s done. You get more sets as you finish more weeks.</p>
      <div className="mt-6 space-y-4">
        {dayNames.map((name, i) => {
          const d = plan.find((p) => p.day === i + 1);
          if (!d)
            return (
              <section key={name} className="flex items-baseline justify-between rounded-3xl border-2 px-5 py-4">
                <h2 className="display text-3xl">{name}</h2>
                <p className="text-lg text-muted-foreground">Rest day</p>
              </section>
            );
          return (
            <section key={name} className="rounded-3xl bg-card px-5 pt-5 pb-2">
              <h2 className="display text-3xl">
                {name}: <span className="text-primary">{lowerFirst(d.title)}</span>
              </h2>
              <p className="mt-1.5 text-muted-foreground">{focusOf(d)}</p>
              <ul className="mt-3 divide-y border-t">
                {d.exercises.map((e) => {
                  const ex = getExercise(e.id);
                  return (
                    <li key={e.id}>
                      {/* One open at a time across the page, so only one demo runs */}
                      <details name="exercise" className="group">
                        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                          <span className="flex-1">{ex.name}</span>
                          <span className="text-base text-muted-foreground">
                            {e.sets} x {e.low} to {e.high}
                            {ex.timed && " s"}
                          </span>
                          <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                        </summary>
                        <div className="pb-5">
                          <Demo figure={ex.figure} name={ex.name} />
                          <ul className="mt-3 list-disc space-y-1.5 pl-5">
                            {ex.cues.map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <Button asChild variant="outline" className="mt-6 w-full">
        <Link href="/onboarding">Change my answers</Link>
      </Button>
    </>
  );
}
