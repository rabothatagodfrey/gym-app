import type { Profile } from "@/lib/profile";

const steps: Record<Profile["phone"], string[]> = {
  iphone: ["Open this page in Safari.", "Tap the Share button.", "Tap Add to Home Screen, then Add."],
  android: ["Open this page in Chrome.", "Tap the three-dot menu.", "Tap Add to home screen or Install app."],
  other: ["Open this page in your phone's browser.", "Look for Add to home screen in its menu."],
};

export function InstallSteps({ phone }: { phone: Profile["phone"] }) {
  return (
    <ol className="list-decimal space-y-1 pl-5">
      {steps[phone].map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}
