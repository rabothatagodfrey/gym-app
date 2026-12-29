"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setFinished } from "@/app/actions";
import { Button } from "@/components/ui/button";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick"> & { week: string; day: number; finished: boolean };

/** Marks a day as done, or takes that back. */
export function FinishButton({ week, day, finished, children, ...props }: Props) {
  const router = useRouter();
  const [saving, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const save = () =>
    start(async () => {
      setError(null);
      try {
        const result = await setFinished({ week, day, finished });
        if (!result.ok) return setError(result.message);
        router.push(`/today?day=${day}`, { scroll: false });
        router.refresh();
      } catch {
        setError("That didn't save. Check your signal and tap again.");
      }
    });

  return (
    <>
      <Button type="button" disabled={saving} onClick={save} {...props}>
        {saving ? "Saving" : children}
      </Button>
      {error && (
        <p role="alert" className="mt-2 font-semibold">
          {error}
        </p>
      )}
    </>
  );
}
