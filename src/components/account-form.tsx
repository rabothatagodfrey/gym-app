"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

export function AccountForm({ mode }: { mode: "sign-up" | "sign-in" }) {
  const signingUp = mode === "sign-up";
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(form: FormData) {
    setBusy(true);
    setError(null);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    try {
      const { error } = signingUp
        ? await authClient.signUp.email({ name: String(form.get("name")).trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (!error) {
        // A full page load, so nothing from a previous account is left on screen
        location.assign(signingUp ? "/onboarding" : "/today");
        return;
      }
      setError(
        error.status === 429
          ? "Too many tries. Wait a few minutes, then try again."
          : error.status && error.status >= 500
            ? "The app can't reach its database right now. Try again in a minute."
            : (error.message ?? "Check your details and try again."),
      );
    } catch {
      setError("No connection. Check your signal and try again.");
    }
    setBusy(false);
  }

  return (
    <form
      className="mt-8 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit(new FormData(e.currentTarget));
      }}
    >
      {signingUp && (
        <label className="block font-semibold">
          First name
          <Input className="mt-1.5 font-normal" name="name" autoComplete="given-name" required maxLength={60} pattern=".*\S.*" />
        </label>
      )}
      <label className="block font-semibold">
        Email
        <Input className="mt-1.5 font-normal" name="email" type="email" autoComplete="email" required maxLength={200} />
      </label>
      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="font-semibold">
            Password
          </label>
          <button type="button" className="min-h-8 cursor-pointer px-1 underline underline-offset-4" onClick={() => setShow(!show)}>
            {show ? "Hide" : "Show"}
          </button>
        </div>
        <Input id="password" className="mt-1" name="password" type={show ? "text" : "password"} autoComplete={signingUp ? "new-password" : "current-password"} required minLength={signingUp ? 8 : 1} maxLength={128} aria-describedby={signingUp ? "password-hint" : undefined} />
        {signingUp && (
          <p id="password-hint" className="mt-1.5 text-muted-foreground">
            At least 8 characters.
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="font-semibold text-destructive">
          {error}
        </p>
      )}
      <Button size="big" className="w-full" disabled={busy}>
        {busy ? "One moment" : signingUp ? "Create account" : "Log in"}
      </Button>
    </form>
  );
}
