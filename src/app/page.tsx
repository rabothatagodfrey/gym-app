import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Demo } from "@/components/demo";
import { Button } from "@/components/ui/button";
import { currentUser } from "@/lib/auth";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh justify-center max-w-md flex-col px-5 py-8">
      <Suspense fallback={null}>
        <SkipIfLoggedIn />
      </Suspense>
      <h1 className="display text-7xl text-balance">Never forget today&apos;s workout</h1>
      <p className="mt-4 text-lg text-pretty text-muted-foreground">
        Answer six questions and get a Monday to Friday routine, with sets, rest times and a moving demo for every exercise.
      </p>
      <div className="my-6 h-60">
        <Demo figure="deadliftBar" name="Romanian deadlift" fill />
      </div>
      <Button asChild size="big">
        <Link href="/sign-up">Create account</Link>
      </Button>
      <Button asChild size="big" variant="secondary" className="mt-2.5">
        <Link href="/sign-in">Log in</Link>
      </Button>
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
