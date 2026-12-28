import Link from "next/link";
import { dayNames } from "@/lib/dates";
import { plates } from "@/lib/plates";

type Props = {
  /** Days in the routine */
  training: number[];
  done: number[];
  selected?: number;
  /** Without links it's just a picture */
  linked?: boolean;
};

/** The week as a loaded barbell: one plate per training day, filled in once it's done. */
export function Barbell({ training, done, selected, linked = true }: Props) {
  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-0 top-14 h-3 -translate-y-1/2 rounded-full bg-steel/70" />
      <ol className="relative grid grid-cols-5 gap-2 px-3 sm:gap-3">
        {dayNames.map((name, i) => {
          const day = i + 1;
          const rest = !training.includes(day);
          const isDone = done.includes(day);
          const p = plates[day];
          const status = rest ? "rest day" : isDone ? "done" : "to do";
          const shape = rest ? (
            <span className="block h-8 w-4 rounded bg-steel" />
          ) : (
            <span
              className="flex h-28 w-full items-center justify-center rounded-lg border-[5px]"
              style={{ borderColor: day === 5 ? "#17212b" : p.color, background: isDone ? p.color : "#fafbfc", color: isDone ? p.text : "#17212b" }}
            >
              {isDone && (
                <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M4 13l5 5L20 6" />
                </svg>
              )}
            </span>
          );
          const body = (
            <>
              <span className="flex h-28 items-center justify-center">{shape}</span>
              <span className={`mt-2 block border-b-4 pb-1 text-center text-[0.95rem] ${selected === day ? "border-ink font-bold" : "border-transparent text-steel"}`}>
                {name.slice(0, 3)}
                <span className="sr-only">, {status}</span>
              </span>
            </>
          );
          return (
            <li key={name}>
              {linked ? (
                <Link href={`/today?day=${day}`} aria-current={selected === day ? "page" : undefined} className="block rounded-lg">
                  {body}
                </Link>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
