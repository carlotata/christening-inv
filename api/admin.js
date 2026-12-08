// Vercel Serverless Function — /api/admin (GET, POST, DELETE)
// PIN-protected Host Dashboard API for managing guests, links, and live RSVP status.
// Env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_PIN (default: "1234")

const crypto = require("crypto");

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

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({
      error: "Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel.",
    });
  }

  const base = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/guests`;
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  try {
    if (req.method === "GET") {
      const response = await fetch(`${base}?select=id,token,name,status,message,expires_at,responded_at,created_at&order=created_at.desc&limit=500`, {
        headers,
      });
      if (!response.ok) {
        return res.status(500).json({ error: "Failed to load guests." });
      }
      const guests = await response.json();
      const list = Array.isArray(guests) ? guests : [];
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

      const token = generateToken();
      const payload = {
        token,
        name: cleanName,
        status: "pending",
        message: "",
        expires_at: expires_at && /^\d{4}-\d{2}-\d{2}$/.test(expires_at) ? expires_at : null,
      };

      const response = await fetch(base, {
        method: "POST",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        return res.status(500).json({ error: "Failed to create guest invite." });
      }
      const created = await response.json();
      return res.status(201).json({ guest: Array.isArray(created) ? created[0] : created });
    }

    if (req.method === "DELETE") {
      const id = typeof req.query?.id === "string" ? req.query.id.trim() : "";
      if (!id) {
        return res.status(400).json({ error: "Missing guest id." });
      }
      const response = await fetch(`${base}?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers,
      });
      if (!response.ok) {
        return res.status(500).json({ error: "Failed to delete guest." });
      }
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch {
    return res.status(500).json({ error: "Unexpected server error." });
  }
};
