import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";

export const metadata: Metadata = { title: "Log in | Gym App" };

export default function SignIn() {
  return (
    <main className="mx-auto max-w-md px-5 pt-16 pb-10">
      <h1 className="display text-6xl">Log in</h1>
      <AccountForm mode="sign-in" />
      <p className="mt-6">
        New here?{" "}
        <Link href="/sign-up" className="font-semibold underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </main>
  );
}
