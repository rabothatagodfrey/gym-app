"use client";

import { Check, CircleHelp, Minus, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { logSet, removeSet } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import type { History } from "@/lib/data";
import { getExercise, type Exercise } from "@/lib/exercises";
import { nextTarget, type LoggedSet, type PlannedDay } from "@/lib/plan";
import { cn } from "@/lib/utils";
import { Demo } from "./demo";
import { FinishButton } from "./finish-button";
import { Ring } from "./ring";

type Props = { plan: PlannedDay; history: History; week: string; startAt?: string; finished: boolean };
type Rest = { until: number; length: number };

const failed = "That didn't save. Check your signal and tap again.";
const restFor = (seconds: number): Rest => ({ until: Date.now() + seconds * 1000, length: seconds });
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const firstOpen = (sets: number, done: LoggedSet[]) => Array.from({ length: sets }, (_, i) => i + 1).find((n) => !done.some((s) => s.setNo === n));

/** One exercise at a time: do a set, tick it, rest, repeat. */
export function Workout({ plan, history, week, startAt, finished }: Props) {
  const router = useRouter();
  const { exercises } = plan;
  const [done, setDone] = useState<Record<string, LoggedSet[]>>(() => Object.fromEntries(exercises.map((e) => [e.id, history[e.id].current])));
  const startIndex = (sets: Record<string, LoggedSet[]>) => {
    const asked = exercises.findIndex((e) => e.id === startAt);
    const open = exercises.findIndex((e) => firstOpen(e.sets, sets[e.id]));
    return asked >= 0 ? asked : Math.max(0, open);
  };
  const [index, setIndex] = useState(() => startIndex(done));
  const [picked, setPicked] = useState<number | null>(null);
  // What's typed but not saved yet, kept per set
  const [drafts, setDrafts] = useState<Record<string, { kg?: string; reps?: string }>>({});
  const [rest, setRest] = useState<Rest | null>(null);
  const [allDone, setAllDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const planned = exercises[index];
  const ex: Exercise = getExercise(planned.id);
  const sets = done[planned.id];
  const setNo = picked ?? firstOpen(planned.sets, sets) ?? planned.sets;
  const saved = sets.find((s) => s.setNo === setNo);
  const target = nextTarget(planned, history[planned.id].last);
  const unit = ex.timed ? "Seconds" : "Reps";

  const key = `${planned.id}-${setNo}`;
  const draft = drafts[key] ?? {};
  // A new set starts from the weight of the one before it
  const before = [...sets].filter((s) => s.setNo < setNo).sort((a, b) => b.setNo - a.setNo)[0];
  const kg = draft.kg ?? (saved ? saved.weight : (before?.weight ?? target?.weight ?? null))?.toString() ?? "";
  const reps = draft.reps ?? (saved?.reps ?? planned.low).toString();
  const edit = (change: { kg?: string; reps?: string }) => setDrafts((d) => ({ ...d, [key]: { ...d[key], ...change } }));

  const number = (text: string) => Number(text.trim().replace(",", "."));
  function nudge(field: "kg" | "reps", direction: 1 | -1) {
    if (field === "reps") {
      const now = number(reps) || 0;
      return edit({ reps: String(Math.min(999, Math.max(1, now + direction * (ex.timed ? 5 : 1)))) });
    }
    if (kg.trim() === "") return edit({ kg: String(ex.from ?? ex.step) });
    const next = Math.min(999, Math.max(0, (number(kg) || 0) + direction * ex.step!));
    edit({ kg: String(Math.round(next * 100) / 100) });
  }

  function goTo(i: number) {
    setIndex(i);
    setPicked(null);
    setRest(null);
    setAllDone(false);
    setError(null);
  }

  async function save() {
    const weight = ex.step && kg.trim() !== "" ? number(kg) : null;
    const count = number(reps);
    if (!Number.isInteger(count) || count < 1 || count > 999) return setError(`${unit} must be a whole number from 1 to 999.`);
    if (weight !== null && !(weight >= 0 && weight <= 999)) return setError("Weight must be a number from 0 to 999.");
    setError(null);
    setBusy(true);
    try {
      const set = { setNo, reps: count, weight };
      const result = await logSet({ week, day: plan.day, exerciseId: planned.id, ...set });
      if (!result.ok) return setError(result.message);
      const updated = { ...done, [planned.id]: [...sets.filter((s) => s.setNo !== setNo), set] };
      setDone(updated);
      setDrafts((d) => ({ ...d, [key]: {} }));
      setPicked(null);
      if (saved) return; // Only corrected a set, so there's nothing to rest from

      if (firstOpen(planned.sets, updated[planned.id])) return setRest(restFor(planned.rest));
      // Next unfinished exercise, looking forward first and then back to any that were skipped
      const order = [...exercises.keys()].slice(index + 1).concat([...exercises.keys()].slice(0, index));
      const next = order.find((i) => firstOpen(exercises[i].sets, updated[exercises[i].id]));
      if (next === undefined) return setAllDone(true);
      setIndex(next);
      setRest(restFor(planned.rest));
    } catch {
      setError(failed);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setError(null);
    setBusy(true);
    try {
      const result = await removeSet({ week, day: plan.day, exerciseId: planned.id, setNo });
      if (!result.ok) return setError(result.message);
      setDone((d) => ({ ...d, [planned.id]: d[planned.id].filter((s) => s.setNo !== setNo) }));
      setPicked(setNo);
    } catch {
      setError(failed);
    } finally {
      setBusy(false);
    }
  }

  // Next.js keeps this screen in memory after you leave it. Reset on the way out,
  // so "Continue workout" opens at the next unfinished exercise.
  const onLeave = useEffectEvent(() => {
    setIndex(startIndex(done));
    setPicked(null);
    setRest(null);
    setAllDone(false);
    setError(null);
  });
  useEffect(() => () => onLeave(), []);

  const total = exercises.reduce((n, e) => n + e.sets, 0);
  const ticked = Object.values(done).reduce((n, s) => n + s.length, 0);

  return (
    <main
      className="mx-auto flex min-h-dvh max-w-md flex-col px-5"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 0.75rem)", paddingBottom: "calc(env(safe-area-inset-bottom) + 1rem)" }}
    >
      <header className="flex items-center gap-2">
        <Link href={`/today?day=${plan.day}`} onClick={() => router.refresh()} aria-label="Leave workout" className="-ml-3 flex size-12 shrink-0 items-center justify-center rounded-full">
          <X className="size-7" strokeWidth={3} aria-hidden />
        </Link>
        <ol className="grid flex-1 auto-cols-fr grid-flow-col">
          {exercises.map((e, i) => {
            const share = Math.min(1, done[e.id].length / e.sets);
            const current = i === index && !allDone;
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={current ? "step" : undefined}
                  aria-label={`${getExercise(e.id).name}, ${done[e.id].length} of ${e.sets} sets done`}
                  className="flex h-12 w-full cursor-pointer items-center px-0.5"
                >
                  <span className={cn("block h-2 w-full overflow-hidden rounded-full bg-secondary", current && "outline-2 outline-offset-2 outline-white")}>
                    <span className="block h-full bg-primary" style={{ width: `${share * 100}%` }} />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="ml-1 shrink-0 font-bold tabular-nums">
          {index + 1} of {exercises.length}
        </p>
      </header>

      {allDone ? (
        <section className="flex flex-1 flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
            <span className="flex size-32 items-center justify-center rounded-full bg-primary text-black">
              <Check className="size-20" strokeWidth={3.5} aria-hidden />
            </span>
            <h1 className="display text-6xl">All sets done</h1>
            <p className="text-lg text-muted-foreground">
              {ticked} of {total} sets ticked.
            </p>
            {plan.finisher && <p className="text-xl font-semibold text-balance">{plan.finisher}</p>}
          </div>
          <FinishButton week={week} day={plan.day} finished size="big" className="w-full">
            Finish workout
          </FinishButton>
        </section>
      ) : (
        <>
          <div className="mt-2 flex items-start justify-between gap-3">
            <div>
              <h1 className="display text-[3.25rem] text-balance">{ex.name}</h1>
              <p className="mt-1.5 text-lg font-semibold text-muted-foreground">
                {planned.low} to {planned.high} {unit.toLowerCase()}
              </p>
            </div>
            <Tips ex={ex} />
          </div>
          {target && <p className="mt-1 text-lg font-semibold text-primary">{target.message}</p>}
          <div className="mt-3 max-h-60 min-h-32 flex-1 basis-40">
            <Demo key={planned.id} figure={ex.figure} name={ex.name} fill />
          </div>

          {rest ? (
            <RestTimer
              rest={rest}
              next={`${ex.name}, set ${setNo} of ${planned.sets}`}
              onAdd={() => setRest({ until: Math.max(rest.until, Date.now()) + 30_000, length: rest.length + 30 })}
              onStop={() => setRest(null)}
            />
          ) : (
            <>
              <ol className="mt-3 grid auto-cols-fr grid-flow-col gap-2">
                {Array.from({ length: planned.sets }, (_, i) => i + 1).map((n) => {
                  const isDone = sets.some((s) => s.setNo === n);
                  return (
                    <li key={n}>
                      <button
                        type="button"
                        onClick={() => setPicked(n)}
                        aria-current={n === setNo ? "step" : undefined}
                        className={cn("flex min-h-12 w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl font-bold", n === setNo ? "bg-white text-black" : "bg-card", isDone && n !== setNo && "text-primary")}
                      >
                        Set {n}
                        {isDone && (
                          <>
                            <Check className="size-5" strokeWidth={3.5} aria-hidden />
                            <span className="sr-only">done</span>
                          </>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className={cn("mt-3 grid gap-2.5", ex.step && "grid-cols-2")}>
                {ex.step && <Stepper label="Weight, kg" value={kg} placeholder="0" mode="decimal" onType={(v) => edit({ kg: v })} onNudge={(d) => nudge("kg", d)} />}
                <Stepper label={unit} value={reps} mode="numeric" onType={(v) => edit({ reps: v })} onNudge={(d) => nudge("reps", d)} />
              </div>
              {error && (
                <p role="alert" className="mt-3 font-semibold text-destructive">
                  {error}
                </p>
              )}
              <div className="sticky bottom-0 mt-auto bg-background pt-4">
                {saved ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button type="button" size="big" variant="secondary" disabled={busy} onClick={remove} className="px-3">
                      Remove set
                    </Button>
                    <Button type="button" size="big" disabled={busy} onClick={save} className="px-3">
                      Save set
                    </Button>
                  </div>
                ) : (
                  <Button type="button" size="big" disabled={busy} onClick={save} className="w-full">
                    {busy ? "Saving" : "Done, start rest"}
                  </Button>
                )}
                {ticked >= total && !finished && (
                  <Button type="button" variant="link" onClick={() => setAllDone(true)} className="mt-1 w-full">
                    Finish workout
                  </Button>
                )}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}

function Stepper({ label, value, placeholder, mode, onType, onNudge }: {
  label: string;
  value: string;
  placeholder?: string;
  mode: "decimal" | "numeric";
  onType: (v: string) => void;
  onNudge: (direction: 1 | -1) => void;
}) {
  const name = label.toLowerCase();
  return (
    <div className="rounded-3xl bg-card p-3">
      <label className="block text-center font-semibold text-muted-foreground">
        {label}
        <input
          value={value}
          placeholder={placeholder}
          inputMode={mode}
          autoComplete="off"
          onChange={(e) => onType(e.target.value)}
          onFocus={(e) => e.target.select()}
          className="display block w-full rounded-xl bg-transparent text-center text-6xl text-white tabular-nums placeholder:text-[#8a8a8a] focus-visible:outline-offset-0"
        />
      </label>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button type="button" variant="secondary" aria-label={`Less ${name}`} onClick={() => onNudge(-1)} className="min-h-12 px-0">
          <Minus strokeWidth={3.5} />
        </Button>
        <Button type="button" variant="secondary" aria-label={`More ${name}`} onClick={() => onNudge(1)} className="min-h-12 px-0">
          <Plus strokeWidth={3.5} />
        </Button>
      </div>
    </div>
  );
}

function Tips({ ex }: { ex: Exercise }) {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button type="button" variant="secondary" className="min-h-12 shrink-0 gap-1.5 px-3.5 text-base">
          <CircleHelp /> Tips
        </Button>
      </DrawerTrigger>
      <DrawerContent className="mx-auto max-w-md bg-card">
        <DrawerHeader className="px-5 pt-5 text-left!">
          <DrawerTitle className="display text-4xl">{ex.name}</DrawerTitle>
          <DrawerDescription className="text-lg">Works your {ex.muscles.toLowerCase().replace(/, ([^,]*)$/, " and $1")}.</DrawerDescription>
        </DrawerHeader>
        <ul className="list-disc space-y-2 overflow-y-auto px-5 pl-10 text-lg">
          {ex.cues.map((c) => (
            <li key={c}>{c}</li>
          ))}
          {ex.weightNote && <li>For the weight, count: {ex.weightNote.charAt(0).toLowerCase() + ex.weightNote.slice(1)}.</li>}
        </ul>
        <div className="p-5" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 1.25rem)" }}>
          <DrawerClose asChild>
            <Button className="w-full">Got it</Button>
          </DrawerClose>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function RestTimer({ rest, next, onAdd, onStop }: { rest: Rest; next: string; onAdd: () => void; onStop: () => void }) {
  // Counts to a fixed moment, so it's still right after the phone locks
  const [left, setLeft] = useState(rest.length);
  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, Math.ceil((rest.until - Date.now()) / 1000))), 200);
    return () => clearInterval(id);
  }, [rest.until]);

  const over = left === 0;
  return (
    <section aria-label="Rest" className="mt-3 flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-1">
        <div className="relative flex size-52 flex-col items-center justify-center">
          <span className="absolute inset-0">
            <Ring value={left / rest.length} size={208} stroke={20} track="#2e2e2e" smooth />
          </span>
          <span className="font-semibold text-muted-foreground">{over ? "Rest is over" : "Rest"}</span>
          <span role="timer" className="display text-7xl tabular-nums">
            {over ? "Go" : clock(left)}
          </span>
        </div>
        <p className="text-center text-lg font-semibold">Next: {next}</p>
      </div>
      <div className="sticky bottom-0 mt-auto bg-background pt-3">
        {over ? (
          <Button type="button" size="big" onClick={onStop} className="w-full">
            Start next set
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <Button type="button" size="big" variant="secondary" onClick={onAdd} className="px-3">
              Add 30 s
            </Button>
            <Button type="button" size="big" onClick={onStop} className="px-3">
              Skip rest
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
