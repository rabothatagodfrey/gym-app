import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/account-form";

export const metadata: Metadata = { title: "Create your account | Gym App" };

export default function SignUp() {
  return (
    <main className="mx-auto max-w-md px-5 pt-16 pb-10">
      <h1 className="display text-6xl">Create your account</h1>
      <AccountForm mode="sign-up" />
      <p className="mt-6">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-semibold underline underline-offset-4">
          Log in
        </Link>
      </p>
    </main>
  );
}
