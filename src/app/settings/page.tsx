import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { InstallSteps } from "@/components/install-steps";
import { Button } from "@/components/ui/button";
import { LogOut } from "@/components/log-out";
import { requireUser } from "@/lib/auth";
import { getProfile } from "@/lib/data";
import { dayNames } from "@/lib/dates";

export const metadata: Metadata = { title: "Settings | Gym App" };

const labels = {
  gym: "Full gym", home: "Dumbbells and a bench", bodyweight: "Bodyweight",
  beginner: "New to lifting", some: "6 months to 2 years", experienced: "More than 2 years",
  lean: "Get lean and build muscle", muscle: "Build muscle", strength: "Get stronger",
  knees: "Knees", back: "Lower back", shoulders: "Shoulders",
};

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-md px-5 py-6">
      <Link href="/today" className="-ml-1 inline-flex min-h-11 items-center gap-1 pr-2 font-semibold">
        <ChevronLeft className="size-6" aria-hidden /> Today
      </Link>
      <h1 className="display mt-2 text-7xl">Settings</h1>
      <Suspense fallback={<p className="mt-6 text-muted-foreground">Loading</p>}>
        <Details />
      </Suspense>
    </main>
  );
}

async function Details() {
  const user = await requireUser();
  const p = await getProfile(user.id);
  if (!p) redirect("/onboarding");
  const rows = [
    ["Account", user.email],
    ["Where you train", labels[p.place]],
    ["Experience", labels[p.experience]],
    ["Goal", labels[p.goal]],
    ["Days", p.days.map((d) => dayNames[d - 1]).join(", ")],
    ["Body weight", p.bodyWeight ? `${p.bodyWeight} kg` : "Not given"],
    ["Go easy on", p.limits.map((l) => labels[l]).join(", ") || "Nothing"],
  ];
  return (
    <div className="mt-6 space-y-10">
      <section>
        <dl className="divide-y divide-border border-y">
          {rows.map(([name, value]) => (
            <div key={name} className="py-3">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <Button asChild size="big" className="mt-5 w-full">
          <Link href="/onboarding">Change my answers</Link>
        </Button>
        <p className="mt-2 text-muted-foreground">Your routine updates to match. Sets you&apos;ve logged are kept.</p>
      </section>
      <section>
        <h2 className="mb-3 text-xl font-bold">Add to your Home Screen</h2>
        <InstallSteps phone={p.phone} />
      </section>
      <LogOut />
    </div>
  );
}
