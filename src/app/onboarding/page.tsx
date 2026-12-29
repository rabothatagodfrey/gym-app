import { Suspense } from "react";
import { Quiz } from "@/components/quiz";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/data";

export default function Onboarding() {
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <Suspense fallback={<p className="text-muted-foreground">Loading your answers</p>}>
        <Questions />
      </Suspense>
    </main>
  );
}

async function Questions() {
  const user = await requireUser();
  const saved = await getProfile(user.id);
  if (!saved) return <Quiz saved={null} />;
  const { place, experience, goal, days, limits, bodyWeight, phone } = saved;
  return <Quiz saved={{ place, experience, goal, days, limits, bodyWeight, phone }} />;
}
