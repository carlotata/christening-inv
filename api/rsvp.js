// Vercel Serverless Function — POST /api/rsvp
// Sends custom pastel HTML RSVP emails via Gmail + App Password (Nodemailer).
// Set these Environment Variables in Vercel:
//   GMAIL_USER          = avisojohn040@gmail.com
//   GMAIL_APP_PASSWORD  = 16-character Google App Password (no spaces needed)
//   CLIENT_EMAIL        = carlotaviso040@gmail.com (or any client's Gmail)

const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { getDb } = require("./_db");

// In-memory per-IP rate limiter (5 requests per 15 minutes per warm instance)
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 5;
const ipHits = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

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
  if (req.method !== "POST" && req.method !== "PATCH") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Same-origin check to block cross-site POST spam
  const origin = req.headers.origin || "";
  const host = req.headers.host || "";
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host && !originHost.startsWith("localhost:") && !originHost.startsWith("127.0.0.1:")) {
        return res.status(403).json({ error: "Forbidden origin." });
      }
    } catch {
      return res.status(403).json({ error: "Invalid origin." });
    }
  }

  // Per-IP rate limiting
  const clientIp =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  if (isRateLimited(clientIp)) {
    return res.status(429).json({ error: "Too many RSVP attempts. Please try again later." });
  }

  // Allow a personally invited guest (?t=token) to edit their RSVP (status and/or message) up to 2 total tries
  if (req.method === "PATCH") {
    const { token, attending, message } = req.body || {};
    const cleanToken = typeof token === "string" ? token.trim().slice(0, 40) : "";
    const cleanMessage = typeof message === "string" ? message.trim().slice(0, 500) : "";
    const hasAttending = attending === "yes" || attending === "no";
    if (!cleanToken) {
      return res.status(403).json({ error: "Personal invitation token required." });
    }
    try {
      const sql = await getDb();
      if (!sql) return res.status(503).json({ error: "Database not configured." });

      const existingRows = await sql`
        SELECT id, name, status, message, submission_count
        FROM guests
        WHERE token = ${cleanToken} AND status IN ('yes', 'no')
        LIMIT 1
      `;
      const existing = existingRows[0];
      if (!existing) {
        return res.status(404).json({ error: "Submitted RSVP not found for this link." });
      }
      const currentCount = Number(existing.submission_count) || 1;
      if (hasAttending && currentCount >= 2) {
        return res.status(429).json({
          error: "You have already used your final RSVP edit. Please message the parents on Facebook for any changes.",
          submission_count: currentCount,
        });
      }

      const rows = hasAttending
        ? await sql`
            UPDATE guests
            SET status = ${attending},
                message = ${cleanMessage},
                submission_count = ${currentCount + 1},
                responded_at = NOW()
            WHERE id = ${existing.id}
            RETURNING name, status, message, submission_count
          `
        : await sql`
            UPDATE guests
            SET message = ${cleanMessage}
            WHERE id = ${existing.id}
            RETURNING name, status, message, submission_count
          `;
      return res.status(200).json({
        success: true,
        wish: rows[0],
        submission_count: Number(rows[0]?.submission_count) || currentCount,
      });
    } catch {
      return res.status(500).json({ error: "Failed to update RSVP." });
    }
  }

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  const toEmail = process.env.CLIENT_EMAIL || gmailUser;

  if (!gmailUser || !gmailPass || !toEmail) {
    return res.status(500).json({ error: "Gmail environment variables are missing." });
  }

  const { babyName, name, attending, message, website, token } = req.body || {};

  // Honeypot trap: bots fill hidden fields; silently succeed without sending email
  if (typeof website === "string" && website.trim().length > 0) {
    return res.status(200).json({ success: true });
  }

  const cleanName = typeof name === "string" ? name.replace(/[\r\n]+/g, " ").trim().replace(/\s+/g, " ").slice(0, 80) : "";
  const nameParts = cleanName.split(" ").filter((p) => p.length >= 2);
  if (!cleanName || nameParts.length < 2) {
    return res.status(400).json({ error: "Please enter both your first and last name." });
  }

  const cleanBaby = typeof babyName === "string" ? babyName.replace(/[\r\n]+/g, " ").trim().slice(0, 80) : "";
  const cleanMessage = typeof message === "string" ? message.trim().slice(0, 500) : "";
  const cleanStatus = attending === "no" ? "no" : "yes";
  const cleanToken = typeof token === "string" ? token.trim().slice(0, 40) : "";

  // Persist to Neon Postgres if configured (enforces true single-use on tokenized invites)
  try {
    const sql = await getDb();
    if (sql) {
      if (!cleanToken) {
        return res.status(403).json({ error: "A personal invitation link is required to submit an RSVP." });
      }

      const rows = await sql`
        SELECT id, status, expires_at
        FROM guests
        WHERE token = ${cleanToken}
        LIMIT 1
      `;
      const existing = rows[0] || null;
      if (!existing) {
        return res.status(404).json({ error: "Invalid invitation link." });
      }
      if (existing.status === "yes" || existing.status === "no") {
        return res.status(409).json({ error: "This personal invitation has already been submitted." });
      }
      const expStr = existing.expires_at
        ? new Date(existing.expires_at).toISOString().slice(0, 10)
        : "";
      if (expStr && new Date(`${expStr}T23:59:59`).getTime() < Date.now()) {
        return res.status(410).json({ error: "This personal invitation has expired." });
      }

      await sql`
        UPDATE guests
        SET status = ${cleanStatus}, message = ${cleanMessage}, submission_count = 1, responded_at = NOW()
        WHERE id = ${existing.id}
      `;
    }
  } catch {
    // Do not block email confirmation if DB is temporarily unreachable
  }

  const statusLabel = cleanStatus === "no" ? "Declines" : "Attending";
  const subject = `Christening RSVP (${statusLabel}) — ${cleanName}`;

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const info = await transporter.sendMail({
      from: `"Christening RSVP" <${gmailUser}>`,
      to: toEmail,
      subject,
      html: buildEmailHtml({
        babyName: cleanBaby,
        name: cleanName,
        attending: cleanStatus,
        guests: "1",
        message: cleanMessage,
      }),
    });

    return res.status(200).json({ success: true, id: info.messageId });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to send email." });
  }
};
