# Project Status — Christening Invitation (`avira-venice`)

**Last Updated:** 2026-12-13  
**Live Invite:** https://avira-venice.vercel.app/  
**Host Dashboard:** https://avira-venice.vercel.app/generator.html  
**Repo:** `https://github.com/carlotata/christening-inv.git` (`main`)

## Recently Completed
- **Impeccable Polish & 17-Point Craft Pass (`?v=20261213d`):** Standardized all stray radii across `styles.css` and `generator.html` to `--radius-card` (`8px`) and `--radius-control` (`6px`); upgraded `100vh`/`105vh` to `100svh`/`105svh` and `overflow-x: clip`; replaced infinite button shimmer with a calm hover sheen; warmed and tinted shadows + added cotton-cardstock top highlights and multi-stop eased gradients; added `hanging-punctuation` + optical hanging open quotes and `slashed-zero tabular-nums` on invite URLs; raised `--text-muted` (`#686259`) and `--gold-deep` (`#7A5C22`) above WCAG AA `4.5:1`; removed duplicated CSS blocks and empty `<img src="">`; and synced all static HTML fallbacks in `index.html`.
- **Envelope Motion, Split Google Map, Godparent Pagination & 2-Try RSVP UX (`1faa45e`):** Paginated Ninongs & Ninangs at 7 names per page with equal-height desktop cards; added idle eager envelope rustle + seam glow, 3D hover flap/letter peek, and smooth overlapped hero entrance; added interactive right-side Google Maps panel beside the ceremony card; enforced a 2-try RSVP limit (server `submission_count` + client lock) with live character counter, recorded message preview box, and `"Last Try · 1 Left"` edit banner; and removed outer focus-outline glow on clicked form inputs.
- **Precious Moments Media Showcase (`ef1f2aa`):** Added Avira's 4 unique studio portraits (`avira-1-little-angel.jpg` .. `avira-4-avira-venize.jpg`) and web-optimized 12s vertical keepsake video (`avira-giggle.mp4` + `avira-giggle-poster.jpg`) to an editorial bento gallery with muted auto-play/pause on scroll, a one-tap `"Tap for Sound"` toggle, and a video-capable lightbox (`?v=20261213b`).
- **Real Client Details (`Avira Venize Sayon`):** Updated `config.js`, `index.html`, `script.js`, `styles.css`, and `generator.html` with baby name (`Avira Venize Sayon`), parents (`Prince Rayvin & Floressa`), 7 Ninangs + 15 Ninongs, Formal Attire (no color dress code), and single centered 8:00 AM venue (`Our Lady of Consolation Parish`, Bato, Samboan, Cebu) with direct Google Maps link.
- **Lightbox, Locked Inputs, RSVP Edit & Dashboard Polish:** Fixed responsive gallery lightbox + eliminated lingering focus box on close; locked read-only Full Name (`#rsvp-name`) and link modal URL (`#gen-result-url`) against clicks/focus; boosted `Pending` active pill contrast (`--gold-deep` + `#FFFFFF`); fixed RSVP edit flow (`PATCH /api/rsvp` updating both `status` and `message` + live Guestbook Wishes sync, showing **Edit RSVP** for returning guests); added duplicate-name prevention, **Edit Guest** modal, and `"No message"` display in Host Dashboard.
- **Clean Root Invite URLs (`2b2b495`):** Updated `generator.html` so generated links, QR codes, and copied messages use `https://avira-venice.vercel.app/?t=...&n=...` instead of `/index.html?t=...`.
- **Open Graph / Messenger Preview (`4876b69`):** Removed `noindex, nofollow` from `index.html` (kept on `generator.html`), added `og:image:type` and `og:image:alt`, and added luxury sealed-envelope `assets/og-cover.jpg`.
- **Host Dashboard & Backend:** Full Neon Postgres (`api/_db.js`, `api/admin.js`, `api/invite.js`, `api/rsvp.js`, `api/wishes.js`) + Gmail SMTP (`nodemailer`) RSVP emails, 7-day remembered PIN login, `DASHBOARD_DISABLED=true` archive gate, Vanilla Calendar Pro v3 future-only expiry picker (default `2026-12-20`), responsive QR modal with downloadable PNG invite cards & bulk ZIP export, and inline Guestbook wish editing for personally invited guests.

## Blockers / Broken Tests
- None. All local & live endpoints verified.
- *Note:* Facebook Messenger caches old link previews; a one-time **Scrape Again** in Meta Sharing Debugger is needed to refresh the cached card.

## Next 1–3 Steps
1. Paste `https://avira-venice.vercel.app/` into [Meta Sharing Debugger](https://developers.facebook.com/tools/debug/) and click **Scrape Again** to confirm `og-cover.jpg` appears in Messenger.
2. **Completed:** Client details, 4 studio portraits, 12s keepsake video, `PRODUCT.md`, and the Impeccable 17-point polish pass are all live.
3. After the christening (`2026-12-20`), set `DASHBOARD_DISABLED=true` in Vercel environment variables to archive the Host Dashboard.
