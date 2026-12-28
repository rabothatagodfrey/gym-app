"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <h1 className="wide text-4xl">This page didn&apos;t load</h1>
      <p className="mt-4 text-lg">The app couldn&apos;t reach its database, or your signal dropped. Sets you&apos;ve already ticked are saved.</p>
      <button type="button" onClick={reset} className="btn mt-8 w-full">
        Try again
      </button>
    </main>
  );
}
