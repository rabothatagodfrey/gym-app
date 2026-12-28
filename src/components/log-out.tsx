"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function LogOut() {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        type="button"
        className="min-h-13 w-full cursor-pointer rounded-lg border-2 border-ink px-6 font-bold"
        onClick={async () => {
          const { error } = await authClient.signOut().catch(() => ({ error: true }));
          if (error) setFailed(true);
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- clears everything from the screen
          else location.assign("/");
        }}
      >
        Log out
      </button>
      {failed && (
        <p role="alert" className="mt-2 font-semibold text-danger">
          Couldn&apos;t log out. Check your signal and tap again.
        </p>
      )}
    </>
  );
}
