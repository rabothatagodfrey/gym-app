// Runs before "npm run dev". If packages were installed since last time, it clears Next.js's saved
// cache, which can otherwise keep showing "Can't resolve ..." for a package that is now there.
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";

const installed = "node_modules/.modules.yaml"; // pnpm rewrites this on every install
const note = "node_modules/.cache-cleared-for";

if (existsSync(installed)) {
  const now = String(statSync(installed).mtimeMs);
  const before = existsSync(note) ? readFileSync(note, "utf8") : "";
  if (now !== before) {
    try {
      rmSync(".next", { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
      writeFileSync(note, now);
    } catch {
      console.error("Couldn't clear the old cache. Close any other window that is running the app, then try again.");
      process.exit(1);
    }
  }
}
