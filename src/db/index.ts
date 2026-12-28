import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

let db: NodePgDatabase<typeof schema> | undefined;

/** Connects on first use, so the app can be built (in Jenkins, say) without a database. */
export function getDb() {
  if (!db) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is missing. Run: npm run setup");
    db = drizzle(new pg.Pool({ connectionString, max: 5 }), { schema });
  }
  return db;
}
