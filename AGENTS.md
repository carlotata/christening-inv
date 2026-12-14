# Project Rules & Gotchas

- Stack is plain HTML/CSS/JS + Vercel CommonJS serverless (`module.exports`) + Neon Postgres (`@neondatabase/serverless`) + Gmail SMTP (`nodemailer`); no React, Tailwind, or build step.
- Never commit `.env.local` or secrets; configure `DATABASE_URL`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `CLIENT_EMAIL`, `ADMIN_PIN`, and optional `DASHBOARD_DISABLED` in Vercel env vars.
- Keep stationery radii crisp (`--radius-card: 8px`, `--radius-control: 6px`), `resize: none` on textareas, and simple inline `Guest List (N)` header count.
- Do not add Checked In, Print QR Cards, Lock Dashboard button, or 30-min inactivity auto-lock (use 7-day remembered PIN login).
- Use native scrolling (no Lenis) and Vanilla Calendar Pro v3 for future-only date picking; keep `noindex` on `generator.html` only (never `index.html`, or Facebook's OG scraper skips previews).
- Always pair `[hidden] { display: none; }` on flex/grid containers (e.g., `.rsvp-form[hidden]`) so `[hidden]` is never overridden.
- Treat Neon `/api/wishes` as the single source of truth for Guestbook Wishes and generate clean root invite URLs (`/?t=...&n=...`) matching `og:url`.
- Always bump `?v=...` cache-busting params on `styles.css`, `config.js`, and `script.js` in `index.html` and `generator.html` when deploying changes.
- Scope local submission locks per invite token and clear them when Neon reports `pending` (`submission_count = 0`) so Host Dashboard resets immediately reopen the guest form.
