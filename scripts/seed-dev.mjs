// Adds a test family + kid to the LOCAL DEV database (Neon "dev" branch) only.
// Usage: npm run db:seed-dev
//   Family code: TESTKD   Kid: Tester 🦊   PIN: 2468
// Reads only .env.development.local, so it can't touch production.
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";

const env = readFileSync(".env.development.local", "utf8");
const url = env.match(/^DATABASE_URL=(.+)$/m)?.[1];
if (!url) throw new Error("No DATABASE_URL in .env.development.local");

const salt = randomBytes(16);
const pinHash = `${salt.toString("hex")}:${scryptSync("2468", salt, 32).toString("hex")}`;

const client = new pg.Client({ connectionString: url });
await client.connect();
const { rows } = await client.query(
  `INSERT INTO families (name, kid_code, invite_code) VALUES ('Test Family', 'TESTKD', 'TESTINVITE')
   ON CONFLICT (kid_code) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
);
await client.query(
  `INSERT INTO kids (family_id, nickname, avatar, pin_hash) VALUES ($1, 'Tester', '🦊', $2)
   ON CONFLICT (family_id, nickname) DO UPDATE SET pin_hash = EXCLUDED.pin_hash, failed_attempts = 0, locked_until = NULL`,
  [rows[0].id, pinHash],
);
await client.end();
console.log("Seeded dev: family code TESTKD, kid Tester, PIN 2468");
