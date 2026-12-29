"use client";

import { useEffect, useRef, useState } from "react";
import { figures, topOf, type FigureName } from "@/lib/figures";
import { cn } from "@/lib/utils";
import { FigureDrawing } from "./figure-drawing";

const CYCLE = 3000;

/** 0 to 1 and back, with a short pause at each end. */
function position(ms: number) {
  const p = (ms % CYCLE) / CYCLE;
  const leg = p < 0.5 ? p * 2 : 2 - p * 2;
  const t = Math.min(1, Math.max(0, (leg - 0.1) / 0.8));
  return t * t * (3 - 2 * t);
}

/** An exercise demo that loops like a GIF. Tap to pause. */
export function Demo({ figure, name, fill = false }: { figure: FigureName; name: string; /** Take the height it's given, not its natural shape */ fill?: boolean }) {
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(0);
  const elapsed = useRef(0);

  useEffect(() => {
    // Phones set to "reduce motion" start paused; tapping plays it
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = setTimeout(() => {
        setPlaying(false);
        setT(1);
      });
      return () => clearTimeout(id);
    }
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let before = performance.now();
    const step = (now: number) => {
      elapsed.current += Math.min(now - before, 100);
      before = now;
      setT(position(elapsed.current));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return (
    <button
      type="button"
      onClick={() => setPlaying(!playing)}
      aria-label={`${playing ? "Pause" : "Play"} the ${name} demo`}
      style={fill ? undefined : { aspectRatio: `240 / ${208 - topOf(figures[figure])}` }}
      className={cn("relative mx-auto block w-full cursor-pointer rounded-3xl bg-stage px-2 py-3", fill ? "h-full" : "max-w-sm")}
    >
      <FigureDrawing figure={figures[figure]} t={t} label={`${name} demo`} />
      {!playing && (
        <span className="absolute top-3 right-3 rounded-full bg-secondary px-3 py-1.5 text-base font-semibold">Paused, tap to play</span>
      )}
    </button>
  );
}
