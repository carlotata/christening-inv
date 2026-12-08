// Vercel Serverless Function — GET /api/invite?token=...
// Looks up a guest's server-tracked single-use invite token in Supabase.

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const token = typeof req.query?.token === "string" ? req.query.token.trim() : "";

  if (!token) {
    return res.status(400).json({ error: "Missing token." });
  }

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({ error: "Database not configured." });
  }

  try {
    const url = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/guests?token=eq.${encodeURIComponent(token)}&select=name,status,message,expires_at,responded_at&limit=1`;
    const response = await fetch(url, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });

    if (!response.ok) {
      return res.status(500).json({ error: "Database lookup failed." });
    }

    const rows = await response.json();
    const guest = Array.isArray(rows) ? rows[0] : null;
    if (!guest) {
      return res.status(404).json({ valid: false, error: "Invitation not found." });
    }

    const isExpired =
      Boolean(guest.expires_at) &&
      new Date(`${guest.expires_at}T23:59:59`).getTime() < Date.now();
    const isResponded = guest.status === "yes" || guest.status === "no";

    return res.status(200).json({
      valid: true,
      expired: isExpired && !isResponded,
      responded: isResponded,
      guest: {
        name: guest.name,
        status: guest.status,
        message: guest.message || "",
        expires_at: guest.expires_at || "",
      },
    });
  } catch {
    return res.status(500).json({ error: "Unexpected error." });
  }
};
