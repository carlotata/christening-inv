// Vercel Serverless Function — POST /api/rsvp
// Zero dependencies (uses native fetch to Resend REST API).
// Set these Environment Variables in Vercel:
//   RESEND_API_KEY  = re_...
//   CLIENT_EMAIL    = carlotaviso040@gmail.com (or client's Gmail)
//   RESEND_FROM     = "Christening RSVP <rsvp@yourdomain.com>" (optional; defaults to onboarding@resend.dev)

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildEmailHtml({ babyName, name, attending, guests, message }) {
  const isYes = attending === "yes";
  const badgeBg = isYes ? "#E8EFE7" : "#E9EFF4";
  const badgeColor = isYes ? "#4A614B" : "#435D73";
  const statusText = isYes ? "Joyfully Accepts" : "Regretfully Declines";
  const safeBaby = escapeHtml(babyName || "Baby's Christening");
  const safeName = escapeHtml(name);
  const safeGuests = escapeHtml(guests || "1");
  const safeMsg = escapeHtml(message || "");

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px 12px;background-color:#FBF7F0;font-family:Inter,Arial,sans-serif;color:#2D2A26;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background:#FFFFFF;border:1px solid #E5D7BF;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:28px 28px 18px;text-align:center;background:#FBF7F0;border-bottom:1px solid #EFE4D2;">
        <div style="font-size:20px;color:#C5A059;line-height:1;">&#10013;</div>
        <p style="margin:8px 0 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#8C6B2D;">New Christening RSVP</p>
        <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:600;color:#435D73;">${safeBaby}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <div style="text-align:center;margin-bottom:20px;">
          <span style="display:inline-block;padding:6px 16px;border-radius:999px;background:${badgeBg};color:${badgeColor};font-size:13px;font-weight:600;">
            ${statusText}
          </span>
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #F2EAE0;font-size:13px;color:#767067;width:36%;">Guest Name</td>
            <td style="padding:10px 0;border-bottom:1px solid #F2EAE0;font-size:15px;font-weight:600;color:#2D2A26;">${safeName}</td>
          </tr>
          <tr>
            <td style="padding:10px 0;border-bottom:1px solid #F2EAE0;font-size:13px;color:#767067;">Reserved Seat</td>
            <td style="padding:10px 0;border-bottom:1px solid #F2EAE0;font-size:15px;color:#2D2A26;">${safeGuests} Guest</td>
          </tr>
        </table>
        ${
          safeMsg
            ? `<div style="margin-top:20px;padding:16px 18px;background:#F4EDE1;border-radius:10px;">
                 <p style="margin:0 0 6px;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#8C6B2D;">Blessing / Message</p>
                 <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:16px;line-height:1.55;color:#2D2A26;">&ldquo;${safeMsg}&rdquo;</p>
               </div>`
            : ""
        }
      </td>
    </tr>
    <tr>
      <td style="padding:14px 28px 20px;text-align:center;font-size:12px;color:#767067;background:#FBF7F0;border-top:1px solid #EFE4D2;">
        Sent from your online christening invitation
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CLIENT_EMAIL;
  const fromEmail = process.env.RESEND_FROM || "Christening RSVP <onboarding@resend.dev>";

  if (!apiKey || !toEmail) {
    return res.status(500).json({ error: "Server email configuration is missing." });
  }

  const { babyName, name, attending, guests, message } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  if (!cleanName) {
    return res.status(400).json({ error: "Guest name is required." });
  }

  const statusLabel = attending === "no" ? "Declines" : "Attending";
  const subject = `Christening RSVP (${statusLabel}) — ${cleanName}`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        html: buildEmailHtml({
          babyName,
          name: cleanName,
          attending: attending === "no" ? "no" : "yes",
          guests: guests || "1",
          message: typeof message === "string" ? message.trim() : "",
        }),
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(response.status).json({ error: data.message || "Failed to send email." });
    }

    return res.status(200).json({ success: true, id: data.id });
  } catch {
    return res.status(500).json({ error: "Unexpected error sending email." });
  }
}
