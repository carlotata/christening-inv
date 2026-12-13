# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Invited Guests (family, friends, Ninongs, and Ninangs):** Receive a personal invitation link (`/?t=<token>&n=<Name>`) or printed/shared QR card via Facebook Messenger, Viber, or SMS, primarily opening on mobile in-app browsers to view ceremony details, get directions, RSVP within a capped edit window, and leave a blessing in the Guestbook.
- **Parents / Event Hosts (`Prince Rayvin & Floressa` for the current event, or future client parents):** Unlock the PIN-protected Host Dashboard (`/generator.html`) on phone or desktop to create personal single-guest invite links, export personalized PNG QR cards (individually or as a bulk ZIP), track Attending / Declined / Pending counts, moderate Guestbook wishes, and export the guest list to CSV.
- **Developer / Studio Operator:** Re-skins and deploys this repository as a reusable christening invitation product for new client bookings primarily by editing `config.js` and replacing media in `assets/`.

## Product Purpose

Deliver a personal, fraud-resistant online christening invitation and guest management system — currently live for the Christening of **Avira Venize Sayon** (`Sunday, December 20, 2026 · 8:00 AM` at **Our Lady of Consolation Parish, Bato, Samboan, Cebu**) — while serving as a zero-build reusable client template. Success means guests open their personal link effortlessly from chat apps, confirm attendance without duplicate or spoofed RSVPs, and hosts manage their entire guest list without spreadsheets or third-party SaaS fees.

## Positioning

Unlike generic public RSVP form links (which suffer from duplicate submissions, uninvited forwarding, and stale chat link previews) or heavy wedding/event SaaS platforms, each guest receives a server-verified personal token (`?t=`) backed by Neon Postgres with a locked guest name, a strict 2-try response cap (1 initial RSVP + 1 final edit), instant Gmail HTML notifications to the parents, and one-click downloadable personalized QR stationery cards — all running on plain static HTML/CSS/JS + Vercel CommonJS serverless functions with zero build step.

## Operating Context

- Links are shared primarily inside **Facebook Messenger** (and Viber/SMS) on mobile phones in the Philippines; `index.html` must remain indexable by Meta's Open Graph scraper (`og-cover.jpg`, clean root `/?t=...&n=...` URLs matching `og:url`), while `/generator.html` carries `noindex, nofollow`.
- Guests often view the invitation on mid-range mobile connections inside Messenger's WebView, requiring lightweight assets, `+faststart` H.264 `yuv420p` video, native scrolling, and clear one-tap handoffs to Google Maps and `.ics` calendar files.
- After the event date (`2026-12-20`), setting `DASHBOARD_DISABLED=true` in Vercel environment variables archives the Host Dashboard cleanly while preserving the keepsake invitation.

## Capabilities and Constraints

- **Stack & Architecture:** Plain HTML/CSS/JS (`index.html`, `generator.html`, `styles.css`, `script.js`, `config.js`) + Vercel CommonJS serverless endpoints (`api/_db.js`, `api/admin.js`, `api/invite.js`, `api/rsvp.js`, `api/wishes.js`) + Neon Postgres (`@neondatabase/serverless`) + Gmail SMTP (`nodemailer`). No React, Tailwind, Lenis, or build step.
- **Personal Invite Enforcement:** When `requirePersonalInvite: true`, only valid Neon-issued `?t=` tokens can submit RSVPs. Guest full names are pre-filled and locked against editing; duplicate exact guest names are rejected (`409`) in the Host Dashboard.
- **2-Try RSVP Lifecycle:** Guests have at most 2 submissions (`submission_count` tracked in Neon Postgres and mirrored locally): 1 initial RSVP and 1 final edit, with explicit remaining-try counters and a recorded message preview (`Saved to Guestbook` vs `No Message`). Resetting a guest to `Pending` in the dashboard resets `submission_count` to `0`.
- **Single Source of Truth for Wishes:** Neon `/api/wishes` drives the public Guestbook Wishes feed (with host show/hide moderation in `/generator.html` and inline typo editing for the authenticated guest).
- **Dashboard Scope:** Uses 7-day remembered PIN login (`ADMIN_PIN`) and Vanilla Calendar Pro v3 for future-only link expiration dates. Explicitly excludes Checked-In UI, Print QR Cards button, manual Lock Dashboard button, and 30-minute inactivity auto-lock.
- **Environment Secrets:** `DATABASE_URL`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `CLIENT_EMAIL`, `ADMIN_PIN`, and optional `DASHBOARD_DISABLED` live exclusively in Vercel environment variables (never commit `.env.local`).

## Brand Commitments

- **Current Event Identity:** Christening of **Avira Venize Sayon**, hosted by **Prince Rayvin & Floressa**, `#AviraVenizesBlessedDay`, `Sunday, December 20, 2026 · 8:00 AM`, **Our Lady of Consolation Parish** (`Bato, Samboan, Cebu`), Formal Attire (no color dress code restriction), 15 Ninongs and 7 Ninangs (paginated at 7 per page).
- **Pinned Structural Rules (`AGENTS.md`):** Crisp stationery radii (`--radius-card: 8px`, `--radius-control: 6px`), `resize: none` on textareas, simple inline `Guest List (N)` header count, and explicit `[hidden] { display: none; }` pairing on all flex/grid containers.

## Evidence on Hand

- **Real Client Media (`assets/`):**
  - 4 studio portraits of Avira Venize: `assets/avira-1-little-angel.jpg`, `assets/avira-2-lavender-princess.jpg`, `assets/avira-3-golden-sunshine.jpg`, `assets/avira-4-avira-venize.jpg`.
  - 12-second vertical keepsake clip + poster: `assets/avira-giggle.mp4` (`368×654`, 30 fps, H.264 + AAC) and `assets/avira-giggle-poster.jpg`.
  - Open Graph preview card: `assets/og-cover.jpg` (`1200×630`).
- **Verified Venue Coordinates:** Our Lady of Consolation Parish, Bato, Samboan, Cebu (`9.4638557, 123.3001781`) with direct Google Maps Place link and embedded map panel.
- **Explicit Absences:** No background music MP3 is currently configured (`musicUrl: ""` hides the toggle cleanly with zero 404s); no separate reception venue is listed for this event. Future work must not invent venues, godparents, testimonials, or unprovided media.

## Product Principles

1. **Personal Link Integrity Over Open Forms:** Every RSVP ties back to a real invited guest token with clear state feedback (locked name, recorded message confirmation, and transparent 2-try limit) so hosts can trust their headcount.
2. **Messenger-First Mobile Ergonomics:** Every interaction — from link preview cards and wax-seal opening to unmuting keepsake video, opening Google Maps, and submitting an RSVP — must work cleanly inside mobile chat browsers on the first tap.
3. **One-File Client Reusability:** Client-specific names, dates, venues, godparents, attire notes, and media paths belong in `config.js` and `assets/` so adapting the boilerplate for the next family stays fast and error-free.
4. **Zero-Ceremony Host Operations:** The Host Dashboard stays focused on fast invite creation, QR card sharing, status tracking, and wish moderation without unnecessary ceremony or clutter.

## Accessibility & Inclusion

- Meet WCAG AA text contrast (`≥ 4.5:1` for body copy, `≥ 3:1` for large display text), preserve keyboard operability (`:focus-visible` outlines on interactive controls, Escape/arrow keys on modals), and honor `prefers-reduced-motion: reduce` across envelope animations, ambient particles, and auto-playing media.
