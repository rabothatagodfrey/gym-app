// First-time setup on your computer: writes .env, creates the database and its tables.
// Safe to run again: it keeps the .env you already have.
import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import pg from "pg";

if (!existsSync(".env")) {
  let password = "postgres";
  if (process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    password = (await rl.question("Your Postgres password (press Enter for 'postgres'): ")) || password;
    rl.close();
  }
  writeFileSync(
    ".env",
    `DATABASE_URL=postgres://postgres:${encodeURIComponent(password)}@localhost:5432/gym_app\nBETTER_AUTH_URL=http://localhost:3000\nBETTER_AUTH_SECRET=${randomBytes(32).toString("hex")}\n`,
  );
  console.log("Wrote .env");
}
process.loadEnvFile(".env");

const url = new URL(process.env.DATABASE_URL);
const name = decodeURIComponent(url.pathname.slice(1));
const admin = new URL(url);
admin.pathname = "/postgres";
const client = new pg.Client({ connectionString: admin.href });
try {
  await client.connect();
  const { rowCount } = await client.query("select 1 from pg_database where datname = $1", [name]);
  if (!rowCount) {
    await client.query(`create database "${name.replaceAll('"', '""')}"`);
    console.log(`Created the database ${name}`);
  }
} catch (error) {
  console.error(`\nCouldn't connect to Postgres: ${error.message || error.code}`);
  console.error("Check that Postgres is running and that the password in .env is right, then run this again.");
  process.exit(1);
} finally {
  await client.end().catch(() => {});
}
execSync("npm run db:migrate", { stdio: "inherit" });
console.log("\nReady. Start the app with: npm run dev");
