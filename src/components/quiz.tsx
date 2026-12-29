"use client";

import { useEffect, useRef, useState } from "react";
import { saveProfile } from "@/app/actions";
import { dayNames } from "@/lib/dates";
import type { Profile } from "@/lib/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InstallSteps } from "./install-steps";

type Answers = Partial<Omit<Profile, "timeZone">>;
type Key = keyof Answers;
type Question = { key: Key; title: string; help?: string; many?: boolean; /** Type a number instead of picking */ number?: boolean; options: { value: string | number; label: string; note?: string }[] };

const questions: Question[] = [
  {
    key: "place",
    title: "Where do you train?",
    options: [
      { value: "gym", label: "A full gym", note: "Barbells, machines and cables" },
      { value: "home", label: "Dumbbells and a bench", note: "At home or in a small gym" },
      { value: "bodyweight", label: "Bodyweight", note: "Just you and a pull-up bar" },
    ],
  },
  {
    key: "experience",
    title: "How long have you been lifting?",
    options: [
      { value: "beginner", label: "I'm new to it", note: "Less than 6 months, or starting again" },
      { value: "some", label: "A while", note: "6 months to 2 years" },
      { value: "experienced", label: "Years", note: "More than 2 years, fairly steadily" },
    ],
  },
  {
    key: "goal",
    title: "What do you want most?",
    options: [
      { value: "lean", label: "Get lean and build muscle", note: "Lifting plus a short cardio finish" },
      { value: "muscle", label: "Build muscle", note: "Lifting only" },
      { value: "strength", label: "Get stronger", note: "Heavier weights, fewer reps" },
    ],
  },
  { key: "days", title: "Which days can you train?", help: "Pick 2 to 5.", many: true, options: dayNames.map((d, i) => ({ value: i + 1, label: d })) },
  {
    key: "limits",
    title: "Anything to go easy on?",
    help: "Optional. We leave out the exercises that load it most. If something hurts, check with a doctor or physio before training it.",
    many: true,
    options: [
      { value: "knees", label: "Knees" },
      { value: "back", label: "Lower back" },
      { value: "shoulders", label: "Shoulders" },
    ],
  },
  {
    key: "bodyWeight",
    title: "How much do you weigh?",
    help: "Optional. It helps us pick your first weights. Without it, you just start lighter.",
    number: true,
    options: [],
  },
  {
    key: "phone",
    title: "Which phone do you have?",
    help: "So we can show you how to put the app on your Home Screen.",
    options: [
      { value: "iphone", label: "iPhone" },
      { value: "android", label: "Android" },
      { value: "other", label: "Something else" },
    ],
  },
];

export function Quiz({ saved }: { saved: Answers | null }) {
  const [answers, setAnswers] = useState<Answers>(saved ?? { days: [1, 2, 3, 4, 5], limits: [], bodyWeight: null });
  const [kg, setKg] = useState(saved?.bodyWeight?.toString() ?? "");
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Moves screen readers and keyboards to each new question
  useEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step]);

  if (step === questions.length)
    return (
      <div>
        <h1 ref={heading} tabIndex={-1} className="display text-5xl outline-none">
          Your routine is ready
        </h1>
        <p className="mt-4 mb-3 text-lg">Put the app on your Home Screen, so it opens like any other app:</p>
        <InstallSteps phone={answers.phone!} />
        <Button
          type="button"
          size="big"
          className="mt-8 w-full"
          onClick={() => {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load shows the new routine straight away
            location.assign("/today");
          }}
        >
          See my routine
        </Button>
      </div>
    );

  const q = questions[step];
  const value = answers[q.key];
  const picked = (v: string | number) => (Array.isArray(value) ? (value as (string | number)[]).includes(v) : value === v);
  const ready = q.key === "days" ? (answers.days?.length ?? 0) >= 2 : value !== undefined;

  function choose(v: string | number) {
    if (!q.many) return setAnswers({ ...answers, [q.key]: v });
    const list = (value ?? []) as (string | number)[];
    setAnswers({ ...answers, [q.key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
  }

  async function next() {
    setError(null);
    if (q.number) {
      const typed = kg.trim() === "" ? null : Number(kg.replace(",", "."));
      if (typed !== null && !(typed >= 30 && typed <= 250)) return setError("Type your weight in kg, from 30 to 250, or leave it empty.");
      setAnswers({ ...answers, bodyWeight: typed === null ? null : Math.round(typed * 10) / 10 });
    }
    if (step < questions.length - 1) return setStep(step + 1);
    setBusy(true);
    setError(null);
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Johannesburg";
      const result = await saveProfile({ ...answers, timeZone } as Profile);
      if (result.ok) setStep(step + 1);
      else setError(result.message);
    } catch {
      setError("Your answers didn't save. Check your signal and tap again.");
    }
    setBusy(false);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <div className="flex items-center gap-4">
        <div className="grid flex-1 auto-cols-fr grid-flow-col gap-1.5" aria-hidden>
          {questions.map((x, i) => (
            <span key={x.key} className={`h-2 rounded-full ${i <= step ? "bg-primary" : "bg-secondary"}`} />
          ))}
        </div>
        <p className="font-bold">
          <span className="sr-only">Question </span>
          {step + 1} of {questions.length}
        </p>
      </div>
      <h1 ref={heading} tabIndex={-1} className="display mt-3 text-5xl outline-none">
        {q.title}
      </h1>
      {q.help && <p className="mt-3 text-muted-foreground">{q.help}</p>}
      {q.number && (
        <label className="mt-6 block font-semibold">
          Body weight, kg
          <Input inputMode="decimal" autoComplete="off" value={kg} onChange={(e) => {
              setKg(e.target.value);
              setError(null);
            }} className="display mt-1.5 h-20 text-5xl" />
        </label>
      )}
      <fieldset className="mt-6 space-y-2.5" hidden={q.number}>
        <legend className="sr-only">{q.title}</legend>
        {q.options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border-2 border-transparent bg-card px-4 py-3 has-checked:border-primary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input type={q.many ? "checkbox" : "radio"} name={q.key} checked={picked(o.value)} onChange={() => choose(o.value)} className="size-5 shrink-0 accent-primary outline-none" />
            <span>
              <span className="block text-lg font-bold">{o.label}</span>
              {o.note && <span className="block text-muted-foreground">{o.note}</span>}
            </span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="mt-4 font-semibold text-destructive">
          {error}
        </p>
      )}
      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <Button type="button" variant="secondary" size="big" onClick={() => setStep(step - 1)}>
            Back
          </Button>
        )}
        <Button size="big" className="flex-1" disabled={!ready || busy}>
          {busy ? "Building your routine" : step === questions.length - 1 ? "Build my routine" : q.key === "limits" && !answers.limits?.length ? "Nothing, continue" : q.number && !kg.trim() ? "Skip" : "Continue"}
        </Button>
      </div>
    </form>
  );
}
