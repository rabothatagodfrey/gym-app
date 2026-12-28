"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { logSet, removeSet, setFinished } from "@/app/actions";
import { dayNames } from "@/lib/dates";
import { getExercise } from "@/lib/exercises";
import { nextTarget, type LoggedSet, type PlannedDay, type PlannedExercise } from "@/lib/plan";
import { plates } from "@/lib/plates";
import type { History } from "@/lib/data";
import { Demo } from "./demo";

type Props = { plan: PlannedDay; history: History; week: string; finished: boolean };
type Done = Record<string, LoggedSet[]>;

const range = (e: PlannedExercise) => `${e.low} to ${e.high} ${getExercise(e.id).timed ? "seconds" : "reps"}`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const secondsFromNow = (s: number) => Date.now() + s * 1000;
/** Waits for the finished exercise to close first, because that moves everything below it. */
const scrollToExercise = (id: string) =>
  setTimeout(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }, 50);
const failed = "That didn't save. Check your signal and tap again.";

const Tick = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 13l5 5L20 6" />
  </svg>
);

export function Workout({ plan, history, week, finished }: Props) {
  const router = useRouter();
  const [done, setDone] = useState<Done>(() => Object.fromEntries(plan.exercises.map((e) => [e.id, history[e.id].current])));
  const firstLeft = plan.exercises.find((e) => history[e.id].current.length < e.sets);
  const [open, setOpen] = useState<string | null>(finished ? null : (firstLeft?.id ?? null));
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const loggedSets = Object.values(done).reduce((n, s) => n + s.length, 0);

  async function save(e: PlannedExercise, set: LoggedSet) {
    setError(null);
    try {
      const result = await logSet({ week, day: plan.day, exerciseId: e.id, ...set });
      if (!result.ok) return setError(result.message), false;
    } catch {
      return setError(failed), false;
    }
    const sets = [...done[e.id].filter((s) => s.setNo !== set.setNo), set];
    setDone((d) => ({ ...d, [e.id]: [...d[e.id].filter((s) => s.setNo !== set.setNo), set] }));
    const next = plan.exercises.find((x) => x.id !== e.id && done[x.id].length < x.sets);
    if (sets.length < e.sets || next) setRestUntil(secondsFromNow(e.rest));
    if (sets.length >= e.sets) {
      setOpen(next?.id ?? null);
      if (next) scrollToExercise(next.id);
    }
    return true;
  }

  async function undo(e: PlannedExercise, setNo: number) {
    setError(null);
    try {
      const result = await removeSet({ week, day: plan.day, exerciseId: e.id, setNo });
      if (!result.ok) return setError(result.message), false;
    } catch {
      return setError(failed), false;
    }
    setDone((d) => ({ ...d, [e.id]: d[e.id].filter((s) => s.setNo !== setNo) }));
    return true;
  }

  const finish = (value: boolean) =>
    startSaving(async () => {
      setError(null);
      try {
        const result = await setFinished({ week, day: plan.day, finished: value });
        if (!result.ok) return setError(result.message);
        if (value) setRestUntil(null);
        router.refresh();
      } catch {
        setError(failed);
      }
    });

  return (
    <>
      <ul className="divide-y divide-rack border-y border-rack bg-chalk sm:rounded-lg sm:border-x">
        {plan.exercises.map((e) => {
          const ex = getExercise(e.id);
          const complete = done[e.id].length >= e.sets;
          const isOpen = open === e.id;
          return (
            <li key={e.id} id={e.id}>
              <h2>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : e.id)}
                  className="flex w-full cursor-pointer items-center gap-4 px-4 py-4 text-left"
                >
                  <span className="flex-1">
                    <span className="block text-lg font-bold">{ex.name}</span>
                    <span className="block text-steel">
                      {e.sets} sets of {range(e)}
                    </span>
                  </span>
                  {complete ? (
                    <>
                      <Tick className="size-7 text-[#187a43]" />
                      <span className="sr-only">Done</span>
                    </>
                  ) : (
                    <span className="text-steel tabular-nums">
                      {done[e.id].length} of {e.sets}
                    </span>
                  )}
                </button>
              </h2>
              {isOpen && (
                <div className="px-4 pb-6">
                  <Demo figure={ex.figure} color={plates[plan.day].figure} name={ex.name} />
                  <p className="mt-3 text-steel">Works your {ex.muscles.toLowerCase().replace(/, ([^,]*)$/, " and $1")}.</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {ex.cues.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <Sets plan={e} done={done[e.id]} last={history[e.id].last} onSave={(s) => save(e, s)} onUndo={(n) => undo(e, n)} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="px-4 pt-6 sm:px-0">
        {plan.finisher && <p className="mb-5">{plan.finisher}</p>}
        {error && (
          <p role="alert" className="mb-4 font-semibold text-danger">
            {error}
          </p>
        )}
        {finished ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p className="text-lg font-bold">{dayNames[plan.day - 1]} is done.</p>
            <button type="button" disabled={saving} onClick={() => finish(false)} className="min-h-11 cursor-pointer underline underline-offset-4">
              Mark as not done
            </button>
          </div>
        ) : (
          <>
            <button type="button" disabled={saving || loggedSets === 0} onClick={() => finish(true)} className="btn w-full">
              {saving ? "Saving" : "Finish workout"}
            </button>
            {loggedSets === 0 && <p className="mt-2 text-steel">Tick off at least one set to finish.</p>}
          </>
        )}
      </div>

      {restUntil !== null && <RestTimer key={restUntil} until={restUntil} onAdd={() => setRestUntil(restUntil + 30_000)} onStop={() => setRestUntil(null)} />}
    </>
  );
}

function Sets({ plan, done, last, onSave, onUndo }: {
  plan: PlannedExercise;
  done: LoggedSet[];
  last: LoggedSet[];
  onSave: (s: LoggedSet) => Promise<boolean>;
  onUndo: (setNo: number) => Promise<boolean>;
}) {
  const ex = getExercise(plan.id);
  const target = nextTarget(plan, last);
  return (
    <div className="mt-5">
      {target && <p className="mb-3 font-semibold">{target.message}</p>}
      <div className="grid grid-cols-[3.25rem_1fr_1fr_3.25rem] items-end gap-x-3 pb-1 text-sm text-steel" aria-hidden>
        <span>Set</span>
        <span>{ex.step ? "Weight, kg" : ""}</span>
        <span>{ex.timed ? "Seconds" : "Reps"}</span>
        <span />
      </div>
      <div className="space-y-2">
        {Array.from({ length: plan.sets }, (_, i) => i + 1).map((n) => (
          <SetRow
            key={n}
            n={n}
            weighted={Boolean(ex.step)}
            unit={ex.timed ? "Seconds" : "Reps"}
            saved={done.find((s) => s.setNo === n)}
            // Carries the weight you just used down to the next set
            weight={done.at(-1)?.weight ?? target?.weight ?? null}
            reps={plan.low}
            onSave={onSave}
            onUndo={onUndo}
          />
        ))}
      </div>
      {ex.weightNote && <p className="mt-2 text-sm text-steel">Weight: {ex.weightNote.charAt(0).toLowerCase() + ex.weightNote.slice(1)}.</p>}
    </div>
  );
}

function SetRow({ n, weighted, unit, saved, weight, reps, onSave, onUndo }: {
  n: number;
  weighted: boolean;
  unit: string;
  saved?: LoggedSet;
  weight: number | null;
  reps: number;
  onSave: (s: LoggedSet) => Promise<boolean>;
  onUndo: (setNo: number) => Promise<boolean>;
}) {
  // null means untouched, so the suggestion shows until something is typed
  const [kg, setKg] = useState<string | null>(null);
  const [count, setCount] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const kgValue = kg ?? (saved ? (saved.weight?.toString() ?? "") : (weight?.toString() ?? ""));
  const countValue = count ?? (saved?.reps ?? reps).toString();

  async function tick() {
    // Accept a decimal comma, as South African keyboards type it
    const w = kgValue.trim() === "" ? null : Number(kgValue.replace(",", "."));
    const r = Number(countValue);
    if (!Number.isInteger(r) || r < 1 || r > 999) return setProblem(`${unit} must be a whole number from 1 to 999.`);
    if (w !== null && !(w >= 0 && w <= 999)) return setProblem("Weight must be a number from 0 to 999.");
    setProblem(null);
    setBusy(true);
    const ok = await (saved ? onUndo(n) : onSave({ setNo: n, reps: r, weight: weighted ? w : null }));
    if (ok && saved) {
      // Keep the numbers so a mistake can be corrected and ticked again
      setKg(kgValue);
      setCount(countValue);
    }
    setBusy(false);
  }

  const input = "field px-2 text-center text-lg font-bold tabular-nums read-only:border-transparent read-only:bg-floor";
  return (
    <div>
      <div className="grid grid-cols-[3.25rem_1fr_1fr_3.25rem] items-center gap-x-3">
        <span className="text-lg font-bold">{n}</span>
        {weighted ? (
          <input className={input} inputMode="decimal" autoComplete="off" readOnly={Boolean(saved)} value={kgValue} placeholder="kg" aria-label={`Set ${n} weight in kg`} onChange={(e) => setKg(e.target.value)} />
        ) : (
          <span className="text-center text-steel">Bodyweight</span>
        )}
        <input className={input} inputMode="numeric" autoComplete="off" readOnly={Boolean(saved)} value={countValue} aria-label={`Set ${n} ${unit.toLowerCase()}`} onChange={(e) => setCount(e.target.value)} />
        <button
          type="button"
          disabled={busy}
          aria-pressed={Boolean(saved)}
          aria-label={`Set ${n} done`}
          onClick={tick}
          className={`flex size-13 cursor-pointer items-center justify-center rounded-lg border-2 disabled:opacity-50 ${saved ? "border-[#187a43] bg-[#187a43] text-white" : "border-ink bg-white text-rack"}`}
        >
          <Tick className="size-7" />
        </button>
      </div>
      {problem && (
        <p role="alert" className="mt-1 text-sm font-semibold text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

function RestTimer({ until, onAdd, onStop }: { until: number; onAdd: () => void; onStop: () => void }) {
  // Counts to a fixed moment, so it's still right after the phone locks
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [until]);

  const over = left === 0;
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 bg-ink text-white" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-3">
        <p className="flex-1" role="timer">
          <span className="block text-sm text-rack">{over ? "Rest is over" : "Rest"}</span>
          <span className="wide block text-3xl tabular-nums">{over ? "Go" : left === null ? "" : clock(left)}</span>
        </p>
        {!over && (
          <button type="button" onClick={onAdd} className="min-h-12 cursor-pointer rounded-lg border-2 border-steel px-4 font-semibold focus-visible:outline-white">
            Add 30 s
          </button>
        )}
        <button type="button" onClick={onStop} className="min-h-12 cursor-pointer rounded-lg bg-white px-4 font-semibold text-ink focus-visible:outline-white">
          {over ? "Close" : "Skip rest"}
        </button>
      </div>
    </div>
  );
}
