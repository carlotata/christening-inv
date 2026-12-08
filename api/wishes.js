// Vercel Serverless Function — GET /api/wishes
// Returns shared public guestbook wishes from Supabase.

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(200).json({ wishes: [], configured: false });
  }

  try {
    const url = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/guests?message=neq.&status=in.(yes,no)&select=name,status,message,responded_at&order=responded_at.desc&limit=50`;
    const response = await fetch(url, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
    });

    if (!response.ok) {
      return res.status(200).json({ wishes: [], configured: true });
    }

    const rows = await response.json();
    const wishes = (Array.isArray(rows) ? rows : []).map((row) => ({
      name: row.name,
      attending: row.status === "no" ? "no" : "yes",
      message: row.message,
    }));

    return res.status(200).json({ wishes, configured: true });
  } catch {
    return res.status(200).json({ wishes: [], configured: true });
  }
};
