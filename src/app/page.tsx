import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Barbell } from "@/components/barbell";
import { Demo } from "@/components/demo";
import { currentUser } from "@/lib/auth";

export default function Home() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-5xl content-center gap-10 px-5 py-10 md:grid-cols-2 md:items-center md:gap-16">
      <Suspense fallback={null}>
        <SkipIfLoggedIn />
      </Suspense>
      <div>
        <h1 className="wide text-5xl text-balance sm:text-6xl">Never forget today&apos;s workout</h1>
        <p className="mt-5 max-w-md text-lg text-pretty">
          Answer six questions and get a Monday to Friday routine, with sets, rest times and a moving demo for every exercise. It&apos;s free.
        </p>
        <div className="mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
          <Link href="/sign-up" className="btn flex-1">
            Create account
          </Link>
          <Link href="/sign-in" className="flex min-h-13 flex-1 items-center justify-center rounded-lg border-2 border-ink px-6 text-lg font-bold">
            Log in
          </Link>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <Demo figure="deadliftBar" color="#c4202f" name="Romanian deadlift" />
        <div className="mt-6">
          <Barbell training={[1, 2, 3, 4, 5]} done={[1, 2, 3]} linked={false} />
        </div>
      </div>
    </main>
  );
}

async function SkipIfLoggedIn() {
  await connection();
  // The welcome page should still show if the database is down
  const user = await currentUser().catch(() => null);
  if (user) redirect("/today");
  return null;
}
