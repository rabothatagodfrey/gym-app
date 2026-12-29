"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function LogOut() {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        type="button"
        className="w-full"
        onClick={async () => {
          const { error } = await authClient.signOut().catch(() => ({ error: true }));
          if (error) setFailed(true);
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- clears everything from the screen
          else location.assign("/");
        }}
      >
        Log out
      </Button>
      {failed && (
        <p role="alert" className="mt-2 font-semibold text-destructive">
          Couldn&apos;t log out. Check your signal and tap again.
        </p>
      )}
    </>
  );
}
