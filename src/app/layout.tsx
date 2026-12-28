import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gym App",
  description: "Your weekly gym routine, one day at a time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
