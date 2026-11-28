// One-time setup for a hosted Postgres (e.g. Neon): creates tables and imports the Fergie seed.
// Usage: DATABASE_URL=postgres://... npm run db:setup
import { neon } from "@neondatabase/serverless";
import { ensureSeeded, findSeedDir } from "../lib/seed.mjs";

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL first. (Without it, `npm run dev` seeds an embedded database automatically.)");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);
const db = { query: (s, p = []) => sql.query(s, p) };
const seeded = await ensureSeeded(db, findSeedDir());
console.log(seeded ? "Schema created and Fergie seed imported." : "Already seeded; nothing to do.");
