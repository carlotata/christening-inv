// Shared Neon Postgres helper — auto-creates the `guests` table on first request.
// Works automatically with Vercel's Neon Storage integration (DATABASE_URL / POSTGRES_URL).

const { neon } = require("@neondatabase/serverless");

let schemaReady = false;

function getConnectionString() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
}

async function getDb() {
  const conn = getConnectionString();
  if (!conn) return null;

  const sql = neon(conn);
  if (!schemaReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS guests (
        id TEXT PRIMARY KEY,
        token TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'yes', 'no')),
        message TEXT NOT NULL DEFAULT '',
        expires_at DATE,
        responded_at TIMESTAMPTZ,
        is_public BOOLEAN NOT NULL DEFAULT TRUE,
        checked_in BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE guests ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT TRUE`;
    await sql`ALTER TABLE guests ADD COLUMN IF NOT EXISTS checked_in BOOLEAN NOT NULL DEFAULT FALSE`;
    await sql`ALTER TABLE guests ADD COLUMN IF NOT EXISTS submission_count INTEGER NOT NULL DEFAULT 0`;
    await sql`UPDATE guests SET submission_count = 1 WHERE status IN ('yes', 'no') AND submission_count = 0`;
    schemaReady = true;
  }
  return sql;
}

module.exports = { getDb };
