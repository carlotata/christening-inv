// Vercel Serverless Function — GET /api/invite?token=...
// Looks up a guest's server-tracked single-use invite token in Neon Postgres.

const { getDb } = require("./_db");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const token = typeof req.query?.token === "string" ? req.query.token.trim() : "";
  if (!token) {
    return res.status(400).json({ error: "Missing token." });
  }

  try {
    const sql = await getDb();
    if (!sql) {
      return res.status(503).json({ error: "Database not configured." });
    }

    const rows = await sql`
      SELECT name, status, message, expires_at, responded_at, submission_count
      FROM guests
      WHERE token = ${token}
      LIMIT 1
    `;
    const guest = rows[0] || null;
    if (!guest) {
      return res.status(404).json({ valid: false, error: "Invitation not found." });
    }

    const expStr = guest.expires_at
      ? new Date(guest.expires_at).toISOString().slice(0, 10)
      : "";
    const isExpired = Boolean(expStr) && new Date(`${expStr}T23:59:59`).getTime() < Date.now();
    const isResponded = guest.status === "yes" || guest.status === "no";

    return res.status(200).json({
      valid: true,
      expired: isExpired && !isResponded,
      responded: isResponded,
      guest: {
        name: guest.name,
        status: guest.status,
        message: guest.message || "",
        expires_at: expStr,
        submission_count: Number(guest.submission_count) || (isResponded ? 1 : 0),
      },
    });
  } catch {
    return res.status(500).json({ error: "Unexpected error." });
  }
};
