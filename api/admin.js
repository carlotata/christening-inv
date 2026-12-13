// Vercel Serverless Function — /api/admin (GET, POST, PATCH, DELETE)
// PIN-protected Host Dashboard API backed by Neon Postgres (auto-creates/migrates table).
// Env vars: DATABASE_URL (from Vercel Neon Storage), ADMIN_PIN (default: "1234")

const crypto = require("crypto");
const { getDb } = require("./_db");

function getPin() {
  return (process.env.ADMIN_PIN || "1234").trim();
}

function generateToken() {
  return crypto.randomBytes(6).toString("base64url");
}

function cleanFullName(raw) {
  const clean = typeof raw === "string"
    ? raw.replace(/[\r\n]+/g, " ").trim().replace(/\s+/g, " ").slice(0, 80)
    : "";
  const parts = clean.split(" ").filter((p) => p.length >= 2);
  return parts.length >= 2 ? clean : "";
}

function formatGuestRow(g) {
  return {
    ...g,
    expires_at: g.expires_at ? new Date(g.expires_at).toISOString().slice(0, 10) : null,
    is_public: g.is_public !== false,
    checked_in: Boolean(g.checked_in),
  };
}

module.exports = async function handler(req, res) {
  if (String(process.env.DASHBOARD_DISABLED || "").toLowerCase() === "true") {
    return res.status(403).json({
      disabled: true,
      error: "This Host Dashboard has been archived. Please contact the developer if you need access or a copy of your guest list.",
    });
  }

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
        SELECT id, token, name, status, message, expires_at, responded_at, is_public, checked_in, created_at
        FROM guests
        ORDER BY created_at DESC
        LIMIT 500
      `;
      const list = rows.map(formatGuestRow);
      const stats = {
        total: list.length,
        attending: list.filter((g) => g.status === "yes").length,
        declined: list.filter((g) => g.status === "no").length,
        pending: list.filter((g) => g.status === "pending").length,
        checkedIn: list.filter((g) => g.checked_in).length,
      };
      return res.status(200).json({ guests: list, stats });
    }

    if (req.method === "POST") {
      const { name, names, expires_at } = req.body || {};
      const exp = expires_at && /^\d{4}-\d{2}-\d{2}$/.test(expires_at) ? expires_at : null;

      // Bulk create mode
      if (Array.isArray(names)) {
        const validNames = names.map(cleanFullName).filter(Boolean).slice(0, 100);
        if (!validNames.length) {
          return res.status(400).json({ error: "Please provide at least one valid First + Last Name." });
        }

        const existingRows = await sql`SELECT LOWER(TRIM(name)) AS lname FROM guests`;
        const seen = new Set(existingRows.map((r) => r.lname));
        const uniqueNames = [];
        let skippedDuplicates = 0;
        for (const validName of validNames) {
          const key = validName.toLowerCase();
          if (seen.has(key)) {
            skippedDuplicates++;
            continue;
          }
          seen.add(key);
          uniqueNames.push(validName);
        }

        if (!uniqueNames.length) {
          return res.status(409).json({ error: "All entered guest names are already on the guest list." });
        }

        const createdList = [];
        for (const validName of uniqueNames) {
          const id = crypto.randomUUID();
          const token = generateToken();
          const rows = await sql`
            INSERT INTO guests (id, token, name, status, message, expires_at, is_public, checked_in)
            VALUES (${id}, ${token}, ${validName}, 'pending', '', ${exp}, TRUE, FALSE)
            RETURNING id, token, name, status, message, expires_at, responded_at, is_public, checked_in, created_at
          `;
          if (rows[0]) createdList.push(formatGuestRow(rows[0]));
        }
        return res.status(201).json({ guests: createdList, count: createdList.length, skippedDuplicates });
      }

      // Single guest create mode
      const cleanName = cleanFullName(name);
      if (!cleanName) {
        return res.status(400).json({ error: "Please enter both First and Last Name." });
      }

      const dupCheck = await sql`
        SELECT id FROM guests WHERE LOWER(TRIM(name)) = LOWER(${cleanName}) LIMIT 1
      `;
      if (dupCheck.length > 0) {
        return res.status(409).json({ error: `"${cleanName}" is already on the guest list.` });
      }

      const id = crypto.randomUUID();
      const token = generateToken();
      const created = await sql`
        INSERT INTO guests (id, token, name, status, message, expires_at, is_public, checked_in)
        VALUES (${id}, ${token}, ${cleanName}, 'pending', '', ${exp}, TRUE, FALSE)
        RETURNING id, token, name, status, message, expires_at, responded_at, is_public, checked_in, created_at
      `;
      return res.status(201).json({ guest: formatGuestRow(created[0]) });
    }

    if (req.method === "PATCH") {
      const { id, name, message, status, is_public, checked_in } = req.body || {};
      const cleanId = typeof id === "string" ? id.trim() : "";
      if (!cleanId) {
        return res.status(400).json({ error: "Missing guest id." });
      }

      if (name !== undefined) {
        const cleanName = cleanFullName(name);
        if (!cleanName) {
          return res.status(400).json({ error: "Please enter both First and Last Name." });
        }
        const dupCheck = await sql`
          SELECT id FROM guests WHERE LOWER(TRIM(name)) = LOWER(${cleanName}) AND id <> ${cleanId} LIMIT 1
        `;
        if (dupCheck.length > 0) {
          return res.status(409).json({ error: `"${cleanName}" is already on the guest list.` });
        }
        await sql`UPDATE guests SET name = ${cleanName} WHERE id = ${cleanId}`;
      }

      if (message !== undefined) {
        const cleanMessage = typeof message === "string" ? message.trim().slice(0, 500) : "";
        await sql`UPDATE guests SET message = ${cleanMessage} WHERE id = ${cleanId}`;
      }

      if (status !== undefined) {
        if (!["pending", "yes", "no"].includes(status)) {
          return res.status(400).json({ error: "Invalid status." });
        }
        if (status === "pending") {
          await sql`
            UPDATE guests
            SET status = 'pending', responded_at = NULL, checked_in = FALSE, submission_count = 0
            WHERE id = ${cleanId}
          `;
        } else {
          await sql`
            UPDATE guests
            SET status = ${status}, responded_at = COALESCE(responded_at, NOW())
            WHERE id = ${cleanId}
          `;
        }
      }

      if (typeof is_public === "boolean") {
        await sql`UPDATE guests SET is_public = ${is_public} WHERE id = ${cleanId}`;
      }

      if (typeof checked_in === "boolean") {
        await sql`UPDATE guests SET checked_in = ${checked_in} WHERE id = ${cleanId}`;
      }

      const rows = await sql`
        SELECT id, token, name, status, message, expires_at, responded_at, is_public, checked_in, created_at
        FROM guests
        WHERE id = ${cleanId}
        LIMIT 1
      `;
      if (!rows[0]) {
        return res.status(404).json({ error: "Guest not found." });
      }
      return res.status(200).json({ guest: formatGuestRow(rows[0]) });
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
