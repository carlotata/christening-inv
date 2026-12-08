// Vercel Serverless Function — /api/admin (GET, POST, DELETE)
// PIN-protected Host Dashboard API backed by Neon Postgres (auto-creates table).
// Env vars: DATABASE_URL (from Vercel Neon Storage), ADMIN_PIN (default: "1234")

const crypto = require("crypto");
const { getDb } = require("./_db");

function getPin() {
  return (process.env.ADMIN_PIN || "1234").trim();
}

function generateToken() {
  return crypto.randomBytes(6).toString("base64url");
}

module.exports = async function handler(req, res) {
  const providedPin = String(req.headers["x-admin-pin"] || "").trim();
  if (!providedPin || providedPin !== getPin()) {
    return res.status(401).json({ error: "Invalid host PIN." });
  }

  try {
    const sql = await getDb();
    if (!sql) {
      return res.status(503).json({
        error: "Neon database not connected yet. Connect Neon in Vercel -> Storage (sets DATABASE_URL) and redeploy.",
      });
    }

    if (req.method === "GET") {
      const rows = await sql`
        SELECT id, token, name, status, message, expires_at, responded_at, created_at
        FROM guests
        ORDER BY created_at DESC
        LIMIT 500
      `;
      const list = rows.map((g) => ({
        ...g,
        expires_at: g.expires_at ? new Date(g.expires_at).toISOString().slice(0, 10) : null,
      }));
      const stats = {
        total: list.length,
        attending: list.filter((g) => g.status === "yes").length,
        declined: list.filter((g) => g.status === "no").length,
        pending: list.filter((g) => g.status === "pending").length,
      };
      return res.status(200).json({ guests: list, stats });
    }

    if (req.method === "POST") {
      const { name, expires_at } = req.body || {};
      const cleanName = typeof name === "string" ? name.replace(/[\r\n]+/g, " ").trim().replace(/\s+/g, " ").slice(0, 80) : "";
      const parts = cleanName.split(" ").filter((p) => p.length >= 2);
      if (!cleanName || parts.length < 2) {
        return res.status(400).json({ error: "Please enter both First and Last Name." });
      }

      const id = crypto.randomUUID();
      const token = generateToken();
      const exp = expires_at && /^\d{4}-\d{2}-\d{2}$/.test(expires_at) ? expires_at : null;

      const created = await sql`
        INSERT INTO guests (id, token, name, status, message, expires_at)
        VALUES (${id}, ${token}, ${cleanName}, 'pending', '', ${exp})
        RETURNING id, token, name, status, message, expires_at, responded_at, created_at
      `;
      const guest = created[0];
      return res.status(201).json({
        guest: {
          ...guest,
          expires_at: guest.expires_at ? new Date(guest.expires_at).toISOString().slice(0, 10) : null,
        },
      });
    }

    if (req.method === "DELETE") {
      const id = typeof req.query?.id === "string" ? req.query.id.trim() : "";
      if (!id) {
        return res.status(400).json({ error: "Missing guest id." });
      }
      await sql`DELETE FROM guests WHERE id = ${id}`;
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Unexpected server error." });
  }
};
