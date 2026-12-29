"use client";

import { Check, CircleHelp, Minus, Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { logSet, removeSet } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { advise, heavier, lighter, summarise, warmUp, type Advice, type Lifter, type LoggedSet } from "@/lib/coach";
import type { History } from "@/lib/data";
import { getExercise, type Exercise } from "@/lib/exercises";
import type { PlannedDay, PlannedExercise } from "@/lib/plan";
import type { Effort } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { Demo } from "./demo";
import { FinishButton } from "./finish-button";
import { Ring } from "./ring";

type Props = { plan: PlannedDay; history: History; lifter: Lifter; week: string; startAt?: string; finished: boolean };
type Rest = { until: number; length: number; /** Set when an exercise was just finished */ completed?: PlannedExercise };
/** ready: about to lift. working: lifting. report: say how it went. */
type Phase = { name: "ready" } | { name: "working"; since: number } | { name: "report"; seconds: number };

const ready: Phase = { name: "ready" };
const failed = "That didn't save. Check your signal and tap again.";
const now = () => Date.now();
const startRest = (seconds: number, completed?: PlannedExercise): Rest => ({ until: now() + seconds * 1000, length: seconds, completed });
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const firstOpen = (sets: number, done: LoggedSet[]) => Array.from({ length: sets }, (_, i) => i + 1).find((n) => !done.some((s) => s.setNo === n));
const toNumber = (text: string) => Number(text.trim().replace(",", "."));

const feelings: { value: Effort; label: string; note: string }[] = [
  { value: "easy", label: "Easy", note: "I had 4 or more left" },
  { value: "good", label: "Good", note: "I had 1 to 3 left" },
  { value: "hard", label: "Too hard", note: "I had nothing left" },
];

/** One exercise at a time: start a set, do it, say how it felt, rest, repeat. The coach picks the weights. */
export function Workout({ plan, history, lifter, week, startAt, finished }: Props) {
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
  const [phase, setPhase] = useState<Phase>(ready);
  // Numbers changed by hand and not saved yet, kept per set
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
  const unit = ex.timed ? "Seconds" : "Reps";
  const { last, lastWeek } = history[planned.id];
  const advice = advise({ plan: planned, lifter, setNo, current: sets, last, lastWeek, week });

  const key = `${planned.id}-${setNo}`;
  const draft = drafts[key] ?? {};
  const kg = draft.kg ?? (saved ? saved.weight : advice.weight)?.toString() ?? "";
  const held = phase.name === "report" && ex.timed ? Math.max(1, phase.seconds) : null;
  const reps = draft.reps ?? (saved?.reps ?? held ?? advice.reps).toString();
  const edit = (change: { kg?: string; reps?: string }) => setDrafts((d) => ({ ...d, [key]: { ...d[key], ...change } }));

  const nudgeReps = (direction: 1 | -1) => edit({ reps: String(Math.min(999, Math.max(1, (toNumber(reps) || 0) + direction * (ex.timed ? 5 : 1)))) });
  const nudgeKg = (direction: 1 | -1) => {
    const from = kg.trim() === "" ? null : toNumber(kg) || 0;
    edit({ kg: String(Math.min(999, direction > 0 ? heavier(ex, from) : lighter(ex, from))) });
  };

  // Next.js keeps this screen in memory after you leave it. Reset on the way out,
  // so "Continue workout" opens at the next unfinished exercise.
  const onLeave = useEffectEvent(() => goTo(startIndex(done)));
  useEffect(() => () => onLeave(), []);

  function goTo(i: number, set: number | null = null) {
    setIndex(i);
    setPicked(set);
    setPhase(ready);
    setRest(null);
    setAllDone(false);
    setError(null);
  }

  function startSet() {
    if (weightProblem()) return setError(weightProblem());
    setError(null);
    setRest(null);
    setPhase({ name: "working", since: now() });
  }

  function weightProblem() {
    if (!ex.step || kg.trim() === "") return null;
    const value = toNumber(kg);
    return value >= 0 && value <= 999 ? null : "Weight must be a number from 0 to 999.";
  }

  async function save(effort: Effort | null) {
    const count = toNumber(reps);
    if (!Number.isInteger(count) || count < 1 || count > 999) return setError(`${unit} must be a whole number from 1 to 999.`);
    if (weightProblem()) return setError(weightProblem());
    const weight = ex.step && kg.trim() !== "" ? toNumber(kg) : null;
    setError(null);
    setBusy(true);
    try {
      const set = { setNo, reps: count, weight, effort };
      const result = await logSet({ week, day: plan.day, exerciseId: planned.id, ...set });
      if (!result.ok) return setError(result.message);
      const updated = { ...done, [planned.id]: [...sets.filter((s) => s.setNo !== setNo), set] };
      setDone(updated);
      setDrafts((d) => ({ ...d, [key]: {} }));
      setPicked(null);
      setPhase(ready);
      if (saved) return; // Only corrected a set, so there's nothing to rest from

      if (firstOpen(planned.sets, updated[planned.id])) return setRest(startRest(planned.rest));
      // Next unfinished exercise, looking forward first and then back to any that were skipped
      const order = [...exercises.keys()].slice(index + 1).concat([...exercises.keys()].slice(0, index));
      const next = order.find((i) => firstOpen(exercises[i].sets, updated[exercises[i].id]));
      if (next === undefined) return setAllDone(true);
      setIndex(next);
      setRest(startRest(planned.rest, planned));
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

  const total = exercises.reduce((n, e) => n + e.sets, 0);
  const ticked = exercises.reduce((n, e) => n + Math.min(e.sets, done[e.id].length), 0);
  const warm = setNo === 1 && !saved ? warmUp(planned, advice.weight) : null;

  const problem = error && (
    <p role="alert" className="mt-3 font-semibold text-destructive">
      {error}
    </p>
  );
  const kgStepper = ex.step && <Stepper label="Weight, kg" value={kg} placeholder="0" mode="decimal" onType={(v) => edit({ kg: v })} onNudge={nudgeKg} />;
  const repsStepper = <Stepper label={unit} value={reps} mode="numeric" onType={(v) => edit({ reps: v })} onNudge={nudgeReps} />;
  const target = <Target ex={ex} advice={advice} kg={kg} changed={draft.kg !== undefined} onChange={() => edit({ kg })} onReset={() => setDrafts((d) => ({ ...d, [key]: {} }))} stepper={kgStepper} />;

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
                  aria-label={`${getExercise(e.id).name}, ${Math.min(e.sets, done[e.id].length)} of ${e.sets} sets done`}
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
            <h1 className="display text-6xl">All exercises complete</h1>
            <p className="text-lg text-muted-foreground">
              {ticked} of {total} sets done.
            </p>
            {plan.finisher && <p className="text-xl font-semibold text-balance">{plan.finisher}</p>}
          </div>
          <FinishButton week={week} day={plan.day} finished size="big" className="w-full">
            Finish workout
          </FinishButton>
        </section>
      ) : rest?.completed ? (
        <section className="flex flex-1 flex-col">
          <div role="status" className="mt-3 rounded-3xl bg-primary p-5 text-primary-foreground">
            <div className="flex items-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-black text-primary">
                <Check className="size-9" strokeWidth={3.5} aria-hidden />
              </span>
              <div>
                <h1 className="display text-5xl text-balance">{getExercise(rest.completed.id).name} complete</h1>
                <p className="mt-2 text-lg font-semibold">{summarise(rest.completed, done[rest.completed.id])}</p>
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-5 py-5">
            <Countdown rest={rest} />
            <div className="text-center">
              <p className="text-lg font-semibold text-muted-foreground">Moving on to</p>
              <h2 className="display mt-1 text-4xl text-balance">{ex.name}</h2>
              <p className="mt-2 text-lg font-semibold">
                {planned.sets} sets, starting with {goal(advice, ex)}
              </p>
            </div>
          </div>
          <RestButtons rest={rest} setRest={setRest} go="Next exercise" onGo={() => setRest(null)} />
        </section>
      ) : phase.name === "report" ? (
        <section className="flex flex-1 flex-col">
          <h1 className="display mt-3 text-5xl">Set {setNo} done</h1>
          <p className="mt-2 text-lg font-semibold text-muted-foreground">
            {ex.name}
            {kg && `, ${kg} kg`}
          </p>
          <div className="mt-5">{repsStepper}</div>
          <h2 className="mt-6 text-xl font-bold">How did it feel?</h2>
          <p className="mt-1 text-muted-foreground">This decides your next weight.</p>
          <div className="mt-3 grid gap-2.5">
            {feelings.map((f) => (
              <Button key={f.value} type="button" variant="secondary" disabled={busy} onClick={() => save(f.value)} className="min-h-18 justify-between px-5 text-left whitespace-normal">
                <span className="text-xl">{f.label}</span>
                <span className="text-base font-semibold text-muted-foreground">{f.note}</span>
              </Button>
            ))}
          </div>
          {problem}
          <Button type="button" variant="link" disabled={busy} onClick={() => setPhase(ready)} className="mt-auto w-full text-base">
            Do this set again
          </Button>
        </section>
      ) : (
        <>
          <div className="mt-2 flex items-start justify-between gap-3">
            <div>
              <h1 className="display text-[3.25rem] text-balance">{ex.name}</h1>
              <p className="mt-1.5 text-lg font-semibold text-muted-foreground">
                {planned.sets} sets of {planned.low} to {planned.high} {unit.toLowerCase()}
              </p>
            </div>
            <Tips ex={ex} />
          </div>
          <div className={cn("mt-3 max-h-60 min-h-32 flex-1 basis-40", rest && "[@media(max-height:780px)]:hidden")}>
            <Demo key={planned.id} figure={ex.figure} name={ex.name} fill />
          </div>

          {phase.name === "working" ? (
            <Working
              since={phase.since}
              label={`Set ${setNo} of ${planned.sets}`}
              aim={goal({ ...advice, weight: kg.trim() === "" ? null : toNumber(kg) }, ex)}
              holdFor={ex.timed ? advice.reps : null}
              onDone={(seconds) => setPhase({ name: "report", seconds })}
              onCancel={() => setPhase(ready)}
            />
          ) : rest ? (
            <section aria-label="Rest" className="mt-3 flex flex-1 flex-col">
              <div className="flex flex-1 items-center justify-center py-2">
                <Countdown rest={rest} />
              </div>
              <p className="mb-2 text-lg font-bold">
                Next: set {setNo} of {planned.sets}
              </p>
              {target}
              {problem}
              <RestButtons rest={rest} setRest={setRest} go={`Start set ${setNo}`} onGo={startSet} />
            </section>
          ) : (
            <>
              <ol className="mt-3 grid auto-cols-fr grid-flow-col gap-2">
                {Array.from({ length: planned.sets }, (_, i) => i + 1).map((n) => {
                  const isDone = sets.some((s) => s.setNo === n);
                  return (
                    <li key={n}>
                      <button
                        type="button"
                        onClick={() => goTo(index, n)}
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
              <div className="mt-3">
                {saved ? (
                  <div className={cn("grid gap-2.5", ex.step && "grid-cols-2")}>
                    {kgStepper}
                    {repsStepper}
                  </div>
                ) : (
                  target
                )}
              </div>
              {warm !== null && !saved && <p className="mt-2.5 font-semibold">Warm up first: 8 easy reps with {warm} kg.</p>}
              {problem}
              <div className="sticky bottom-0 mt-auto bg-background pt-4">
                {saved ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button type="button" size="big" variant="secondary" disabled={busy} onClick={remove} className="px-3">
                      Remove set
                    </Button>
                    <Button type="button" size="big" disabled={busy} onClick={() => save(saved.effort)} className="px-3">
                      Save set
                    </Button>
                  </div>
                ) : (
                  <Button type="button" size="big" onClick={startSet} className="w-full">
                    Start set {setNo}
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

/** "10 reps at 40 kg" */
function goal({ reps, weight }: Pick<Advice, "reps" | "weight">, ex: Exercise) {
  return `${reps} ${ex.timed ? "seconds" : "reps"}${weight !== null ? ` at ${weight} kg` : ""}`;
}

/** The coach's pick for the set. The weight can still be swapped, because gyms don't have every size. */
function Target({ ex, advice, kg, changed, onChange, onReset, stepper }: {
  ex: Exercise;
  advice: Advice;
  kg: string;
  changed: boolean;
  onChange: () => void;
  onReset: () => void;
  stepper: React.ReactNode;
}) {
  if (changed)
    return (
      <div>
        {stepper}
        <Button type="button" variant="link" onClick={onReset} className="min-h-11 w-full text-base">
          Use the recommended {advice.weight !== null ? `${advice.weight} kg` : "bodyweight"}
        </Button>
      </div>
    );
  return (
    <div className="rounded-3xl bg-card px-5 pt-4 pb-3">
      <p className="display flex flex-wrap items-baseline gap-x-5 gap-y-1 text-6xl tabular-nums">
        <span>
          {advice.reps} <span className="text-3xl">{ex.timed ? "seconds" : "reps"}</span>
        </span>{" "}
        {kg !== "" && (
          <span className="text-primary">
            {kg} <span className="text-3xl">kg</span>
          </span>
        )}
      </p>
      <p className="mt-2 font-semibold">{advice.message}</p>
      {ex.step && (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <span className="text-muted-foreground">{kg !== "" && ex.weightNote}</span>
          <button type="button" onClick={onChange} className="min-h-11 cursor-pointer font-semibold underline underline-offset-4">
            {kg === "" ? "Add weight" : "Don't have this weight?"}
          </button>
        </div>
      )}
    </div>
  );
}

function Working({ since, label, aim, holdFor, onDone, onCancel }: {
  since: number;
  label: string;
  aim: string;
  /** Seconds to hold, for exercises that are held */
  holdFor: number | null;
  onDone: (seconds: number) => void;
  onCancel: () => void;
}) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds(Math.max(0, Math.floor((now() - since) / 1000))), 200);
    return () => clearInterval(id);
  }, [since]);
  const reached = holdFor !== null && seconds >= holdFor;

  return (
    <section aria-label={label} className="mt-3 flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-3xl bg-card py-5 text-center">
        <p className="text-lg font-semibold text-muted-foreground">{label}</p>
        <p role="timer" className={cn("display text-8xl tabular-nums", reached && "text-primary")}>
          {clock(seconds)}
        </p>
        <p className="text-xl font-bold">{reached ? "Goal reached. Hold on if you can." : aim}</p>
      </div>
      <div className="sticky bottom-0 mt-auto grid grid-cols-[auto_1fr] gap-2.5 bg-background pt-4">
        <Button type="button" size="big" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" size="big" onClick={() => onDone(Math.floor((now() - since) / 1000))}>
          Set done
        </Button>
      </div>
    </section>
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
          {ex.weightNote && <li>What to count as the weight: {ex.weightNote.charAt(0).toLowerCase() + ex.weightNote.slice(1)}.</li>}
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

/** Seconds left, counted to a fixed moment so it's still right after the phone locks. */
function useLeft(rest: Rest) {
  const [left, setLeft] = useState(rest.length);
  useEffect(() => {
    const id = setInterval(() => setLeft(Math.max(0, Math.ceil((rest.until - now()) / 1000))), 200);
    return () => clearInterval(id);
  }, [rest.until]);
  return left;
}

function Countdown({ rest }: { rest: Rest }) {
  const left = useLeft(rest);
  const over = left === 0;
  return (
    <div className="relative flex size-40 flex-col items-center justify-center">
      <span className="absolute inset-0">
        <Ring value={left / rest.length} size={160} stroke={16} track="#2e2e2e" smooth />
      </span>
      <span className="font-semibold text-muted-foreground">{over ? "Rest is over" : "Rest"}</span>
      <span role="timer" className="display text-6xl tabular-nums">
        {over ? "Go" : clock(left)}
      </span>
    </div>
  );
}

function RestButtons({ rest, setRest, go, onGo }: { rest: Rest; setRest: (r: Rest) => void; go: string; onGo: () => void }) {
  const over = useLeft(rest) === 0;
  return (
    <div className="sticky bottom-0 mt-auto flex gap-2.5 bg-background pt-3">
      {!over && (
        <Button type="button" size="big" variant="secondary" onClick={() => setRest({ ...rest, until: rest.until + 30_000, length: rest.length + 30 })} className="px-5">
          Add 30 s
        </Button>
      )}
      <Button type="button" size="big" onClick={onGo} className="flex-1 px-3">
        {go}
      </Button>
    </div>
  );
}
