// Vercel Serverless Function — GET /api/wishes
// Returns shared public guestbook wishes from Neon Postgres.

const { getDb } = require("./_db");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const sql = await getDb();
    if (!sql) {
      return res.status(200).json({ wishes: [], configured: false });
    }

    const rows = await sql`
      SELECT name, status, message
      FROM guests
      WHERE is_public = TRUE AND message <> '' AND status IN ('yes', 'no')
      ORDER BY responded_at DESC NULLS LAST
      LIMIT 50
    `;

    const wishes = rows.map((row) => ({
      name: row.name,
      attending: row.status === "no" ? "no" : "yes",
      message: row.message,
    }));

    return res.status(200).json({ wishes, configured: true });
  } catch {
    return res.status(200).json({ wishes: [], configured: true });
  }
};
