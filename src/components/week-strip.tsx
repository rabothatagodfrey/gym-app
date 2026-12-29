import { Check } from "lucide-react";
import Link from "next/link";
import { dayNames } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Ring } from "./ring";

export type StripDay = {
  /** 1 is Monday */
  day: number;
  state: "rest" | "todo" | "done";
  /** How much of the workout is ticked, 0 to 1 */
  progress: number;
};

/** Monday to Friday, each with a ring that fills as sets get done. */
export function WeekStrip({ days, selected }: { days: StripDay[]; selected?: number }) {
  return (
    <ol className="grid grid-cols-5 gap-2">
      {days.map(({ day, state, progress }) => {
        const active = day === selected;
        const name = dayNames[day - 1];
        const status = state === "rest" ? "rest day" : state === "done" ? "done" : progress > 0 ? "started" : "to do";
        return (
          <li key={day}>
            <Link
              href={`/today?day=${day}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              aria-label={`${name}, ${status}`}
              className={cn("flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl font-bold", active ? "bg-white text-black" : "bg-card")}
            >
              {name.slice(0, 3)}
              <span className="flex size-9 items-center justify-center">
                {state === "done" ? (
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary text-black">
                    <Check className="size-6" strokeWidth={3.5} aria-hidden />
                  </span>
                ) : state === "rest" ? (
                  <span className="h-1.5 w-4 rounded-full bg-[#8a8a8a]" />
                ) : (
                  <Ring value={progress} size={36} stroke={6} track={active ? "#c4c4c4" : "#4a4a4a"} color={active ? "#000000" : undefined} />
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
