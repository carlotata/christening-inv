/* ==========================================================================
   Baby Christening Invitation — Interactive Logic
   All client names, dates, venues, and theme settings live in config.js.
   ========================================================================== */

const CONFIG = window.CONFIG;

const STORAGE_KEYS = {
  rsvps: "christening_rsvps_v1",
  wishes: "christening_wishes_v1",
  myWish: "christening_my_wish_v1",
  submittedLock: "christening_rsvp_submitted_v1",
};

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ==========================================================================
   DOM Initialization
   ========================================================================== */
let activeInviteToken = "";
let serverInviteResponded = null;
let serverWishes = [];
let serverWishesConfigured = false;

document.addEventListener("DOMContentLoaded", async () => {
  document.body.classList.add("js-anim");
  hydrateConfigContent();
  const isExpired = await applyPersonalizedInvite();
  if (isExpired) return;
  initHeroCrestPaths();
  initEnvelopeIntro();
  initMusicPlayer();
  initFloatingPetals();
  initCountdown();
  renderEvents();
  renderGodparents();
  renderGallery();
  renderDressSwatches();
  initRSVPForm();
  initWishControls();
  renderWishes();
  loadSharedWishes();
  initScrollReveal();
  initInfiniteAnimObserver();
  initSmoothScrollAndGSAP();
});

function hydrateConfigContent() {
  if (CONFIG.theme) {
    document.documentElement.dataset.theme = CONFIG.theme;
  }
  document.title = `Christening of ${CONFIG.babyFullName}`;
  setText("env-baby-name", CONFIG.babyShortName);
  setText("env-event-date", CONFIG.envelopeDateDisplay);
  setText("hero-baby-name", CONFIG.babyFullName);
  setText("hero-date-line", CONFIG.eventDateDisplay);
  setText("hero-venue-line", CONFIG.heroVenueSummary);
  setText("welcome-message", CONFIG.welcomeMessage);
  setText("parents-signature", `With love, ${CONFIG.parentsNames}`);
  setText("scripture-text", CONFIG.scripture.text);
  setText("scripture-ref", CONFIG.scripture.reference);
  setText("dress-code-title", CONFIG.dressCode.title);
  setText("dress-code-desc", CONFIG.dressCode.description);
  setText("gift-title", CONFIG.giftNote.title);
  setText("gift-desc", CONFIG.giftNote.description);
  setText("rsvp-deadline-text", CONFIG.rsvpDeadlineText);
  setText("footer-hashtag", CONFIG.hashtag);
  setText("footer-note", `With gratitude, ${CONFIG.parentsNames} & Baby ${CONFIG.babyShortName}`);

  const expiredMessenger = document.getElementById("expired-messenger-link");
  const expiredEmail = document.getElementById("expired-email-link");
  const thankyouMessenger = document.getElementById("thankyou-messenger");
  if (expiredMessenger) expiredMessenger.href = CONFIG.facebookUrl;
  if (expiredEmail) expiredEmail.href = `mailto:${CONFIG.rsvpEmail}`;
  if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
}

/* ==========================================================================
   Personalized Unique Invite Links & Date Expiration
   Supports ?invite=<base64url JSON> or ?to=Name&seats=2&exp=YYYY-MM-DD
   ========================================================================== */
function decodeInviteToken(token) {
  try {
    const base64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

async function applyPersonalizedInvite() {
  const params = new URLSearchParams(window.location.search);

  // 1. Server-tracked single-use token (?t=...) backed by Supabase/Neon
  if (params.has("t")) {
    const token = (params.get("t") || "").trim();
    const instantName = (params.get("n") || "").trim();
    if (instantName) {
      applyGuestPersonalization(instantName);
    }
    if (token) {
      try {
        const res = await fetch(`/api/invite?token=${encodeURIComponent(token)}`);
        if (res.ok) {
          const info = await res.json();
          if (info.expired) {
            showExpiredScreen(info.guest?.name || "", info.guest?.expires_at || "");
            return true;
          }
          if (info.valid && info.guest) {
            activeInviteToken = token;
            applyGuestPersonalization(info.guest.name);
            if (info.responded) {
              serverInviteResponded = info.guest;
            }
            return false;
          }
        }
      } catch {
        // Fall through gracefully if offline
      }
    }
  }

  // 2. Legacy client-side encoded token (?invite=... or ?to=...)
  let data = null;
  if (params.has("invite")) {
    data = decodeInviteToken(params.get("invite") || "");
  } else if (params.has("to") || params.has("exp")) {
    data = {
      name: params.get("to") || "",
      exp: params.get("exp") || "",
    };
  }

  if (!data) return false;

  if (data.exp && /^\d{4}-\d{2}-\d{2}$/.test(data.exp)) {
    const expiryEnd = new Date(`${data.exp}T23:59:59`).getTime();
    if (!Number.isNaN(expiryEnd) && Date.now() > expiryEnd) {
      showExpiredScreen(data.name || "", data.exp);
      return true;
    }
  }

  applyGuestPersonalization(typeof data.name === "string" ? data.name.trim() : "");
  return false;
}

function showExpiredScreen(guestName, expDate) {
  const expiredOverlay = document.getElementById("expired-overlay");
  const envelopeOverlay = document.getElementById("envelope-overlay");
  const expiredMsg = document.getElementById("expired-message");
  if (envelopeOverlay) envelopeOverlay.classList.add("is-hidden");
  if (expiredOverlay) expiredOverlay.hidden = false;
  if (expiredMsg && guestName) {
    expiredMsg.textContent = `Dear ${guestName}, the response deadline for this invitation closed${expDate ? ` on ${expDate}` : ""}. Please reach out to ${CONFIG.parentsNames} directly if you'd still like to connect.`;
  }
  document.body.classList.add("envelope-locked");
}

function applyGuestPersonalization(guestName) {
  if (!guestName) return;
  const greetingEl = document.getElementById("env-guest-greeting");
  if (greetingEl) {
    greetingEl.textContent = `Especially for ${guestName}`;
    greetingEl.hidden = false;
  }

  const nameInput = document.getElementById("rsvp-name");
  if (nameInput) {
    nameInput.value = guestName;
    nameInput.readOnly = true;
    nameInput.tabIndex = -1;
    nameInput.classList.add("is-locked");
    nameInput.setAttribute("aria-readonly", "true");
  }
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

/* ==========================================================================
   Hero Crest Stroke Preparation & Envelope Intro
   ========================================================================== */
function initHeroCrestPaths() {
  const svg = document.querySelector(".crest-svg");
  if (!svg) return;

  const allPaths = Array.from(svg.querySelectorAll("path"));
  const crossPaths = allPaths.filter((p) => p.classList.contains("crest-cross"));
  const otherPaths = allPaths.filter((p) => !p.classList.contains("crest-cross"));
  const orderedPaths = [...crossPaths, ...otherPaths];

  orderedPaths.forEach((path, index) => {
    let len = 0;
    try {
      len = path.getTotalLength();
    } catch {
      len = 0;
    }
    if (!len) return;
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = prefersReducedMotion() ? "0" : `${len}`;
    path.style.transitionDelay = `${index * 60}ms`;
  });
}

function revealHeroCrestImmediately() {
  document.querySelectorAll(".crest-svg path").forEach((path) => {
    path.style.strokeDashoffset = "0";
  });
}

function spawnWaterRipples(overlay, sealEl) {
  if (!overlay || !sealEl || prefersReducedMotion()) return;
  const rect = sealEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < 3; i++) {
    const ring = document.createElement("div");
    ring.className = "ripple-ring";
    ring.style.left = `${cx}px`;
    ring.style.top = `${cy}px`;
    ring.style.animationDelay = `${i * 180}ms`;

    const cleanup = () => ring.remove();
    ring.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, 1800 + i * 180);

    overlay.appendChild(ring);
  }
}

function spawnWaxCrack(overlay, sealEl) {
  if (!overlay || !sealEl || prefersReducedMotion()) return;
  const rect = sealEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  ["is-left", "is-right"].forEach((side) => {
    const half = document.createElement("div");
    half.className = `wax-crack-half ${side}`;
    half.style.left = `${cx}px`;
    half.style.top = `${cy}px`;
    const cleanup = () => half.remove();
    half.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, 700);
    overlay.appendChild(half);
  });

  const shards = [
    { sx: -36, sy: -26, sr: "-55deg" },
    { sx: 38, sy: -22, sr: "65deg" },
    { sx: -48, sy: 10, sr: "-85deg" },
    { sx: 46, sy: 14, sr: "90deg" },
    { sx: -22, sy: 38, sr: "-40deg" },
    { sx: 24, sy: 40, sr: "48deg" },
  ];
  shards.forEach((s) => {
    const shard = document.createElement("span");
    shard.className = "wax-shard";
    shard.style.left = `${cx}px`;
    shard.style.top = `${cy}px`;
    shard.style.setProperty("--sx", `${s.sx}px`);
    shard.style.setProperty("--sy", `${s.sy}px`);
    shard.style.setProperty("--sr", s.sr);
    const cleanup = () => shard.remove();
    shard.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, 650);
    overlay.appendChild(shard);
  });
}

function initEnvelopeIntro() {
  const overlay = document.getElementById("envelope-overlay");
  const trigger = document.getElementById("envelope-trigger");
  const seal = trigger?.querySelector(".wax-seal");
  if (!overlay || !trigger) return;

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  const scrollToTop = () => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
  };
  scrollToTop();

  document.body.classList.add("envelope-locked");
  let opened = false;

  const openInvitation = () => {
    if (opened) return;
    opened = true;

    scrollToTop();
    tryPlayMusic();

    if (prefersReducedMotion()) {
      overlay.classList.add("is-hidden");
      document.body.classList.remove("envelope-locked");
      scrollToTop();
      document.body.classList.add("blessing-instant", "blessing-start");
      revealHeroCrestImmediately();
      return;
    }

    spawnWaxCrack(overlay, seal);
    spawnWaterRipples(overlay, seal);
    trigger.classList.add("is-opening");
    window.setTimeout(() => {
      document.body.classList.add("blessing-start");
    }, 460);
    window.setTimeout(() => {
      overlay.classList.add("is-hidden");
      document.body.classList.remove("envelope-locked");
      scrollToTop();
    }, 540);
  };

  trigger.addEventListener("click", openInvitation);
}

let audioAvailable = true;

function initMusicPlayer() {
  const audio = document.getElementById("bg-music");
  const toggleBtn = document.getElementById("music-toggle");
  const label = document.getElementById("music-status-label");
  if (!audio || !toggleBtn || !label) return;

  const musicUrl = (CONFIG.musicUrl || "").trim();
  if (!musicUrl) {
    audioAvailable = false;
    toggleBtn.hidden = true;
    return;
  }

  audio.src = musicUrl;
  toggleBtn.hidden = false;

  const hideUnavailableMusic = () => {
    audioAvailable = false;
    toggleBtn.classList.remove("is-playing");
    toggleBtn.setAttribute("aria-pressed", "false");
    toggleBtn.hidden = true;
  };

  audio.addEventListener("error", hideUnavailableMusic);

  toggleBtn.addEventListener("click", () => {
    if (!audioAvailable) return;
    if (audio.paused) {
      tryPlayMusic();
    } else {
      audio.pause();
      toggleBtn.classList.remove("is-playing");
      toggleBtn.setAttribute("aria-pressed", "false");
      label.textContent = "Music Off";
    }
  });
}

function tryPlayMusic() {
  const audio = document.getElementById("bg-music");
  const toggleBtn = document.getElementById("music-toggle");
  const label = document.getElementById("music-status-label");
  if (!audio || !audioAvailable) return;

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.then === "function") {
    playPromise
      .then(() => {
        toggleBtn?.classList.add("is-playing");
        toggleBtn?.setAttribute("aria-pressed", "true");
        if (label) label.textContent = "Music On";
      })
      .catch(() => {
        // Fail silently if assets/music.mp3 is missing or autoplay is blocked
        toggleBtn?.classList.remove("is-playing");
        toggleBtn?.setAttribute("aria-pressed", "false");
        if (label) label.textContent = "Music Off";
      });
  }
}

/* ==========================================================================
   Floating Petal / Sparkle Particles
   ========================================================================== */
function initFloatingPetals() {
  const container = document.getElementById("petal-field");
  if (!container || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#E8EFE7", "#E9EFF4", "#F7EFE0", "#DFC99B"];
  const count = 14;

  for (let i = 0; i < count; i++) {
    const petal = document.createElement("span");
    petal.className = "petal";
    const size = 8 + (i % 4) * 3;
    petal.style.width = `${size}px`;
    petal.style.height = `${size * 1.25}px`;
    petal.style.left = `${(i * 7.3 + 4) % 96}%`;
    petal.style.backgroundColor = colors[i % colors.length];
    petal.style.animationDuration = `${13 + (i % 6) * 2.5}s`;
    petal.style.animationDelay = `${(i % 7) * 1.4}s`;
    petal.style.setProperty("--drift", `${i % 2 === 0 ? 35 : -35}px`);
    container.appendChild(petal);
  }
}

/* ==========================================================================
   Live Countdown (Rolling Digits)
   ========================================================================== */
function setCountdownUnitValue(container, nextValue, animate) {
  const currentSpan = container.querySelector(".cd-digit:not(.cd-digit-out)");
  const currentValue = currentSpan ? currentSpan.textContent : "";

  if (!animate || !currentSpan || prefersReducedMotion()) {
    container.innerHTML = `<span class="cd-digit">${escapeHtml(nextValue)}</span>`;
    return;
  }

  if (currentValue === nextValue) return;

  // Clean up any stale exiting spans if user switches tabs rapidly
  container.querySelectorAll(".cd-digit-out").forEach((el) => el.remove());

  currentSpan.classList.remove("cd-digit-in");
  currentSpan.classList.add("cd-digit-out");
  const removeOld = () => currentSpan.remove();
  currentSpan.addEventListener("animationend", removeOld, { once: true });
  window.setTimeout(removeOld, 420);

  const nextSpan = document.createElement("span");
  nextSpan.className = "cd-digit cd-digit-in";
  nextSpan.textContent = nextValue;
  nextSpan.addEventListener(
    "animationend",
    () => nextSpan.classList.remove("cd-digit-in"),
    { once: true }
  );
  container.appendChild(nextSpan);
}

function initCountdown() {
  const targetTime = new Date(CONFIG.eventDateISO).getTime();
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minsEl = document.getElementById("cd-minutes");
  const secsEl = document.getElementById("cd-seconds");
  const statusEl = document.getElementById("countdown-status");

  if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

  let isFirstRender = true;

  const update = () => {
    const now = Date.now();
    const diff = targetTime - now;
    const animate = !isFirstRender;

    if (diff <= 0) {
      setCountdownUnitValue(daysEl, "00", animate);
      setCountdownUnitValue(hoursEl, "00", animate);
      setCountdownUnitValue(minsEl, "00", animate);
      setCountdownUnitValue(secsEl, "00", animate);
      if (statusEl) statusEl.textContent = `Today is ${CONFIG.babyShortName}'s Christening Day!`;
      isFirstRender = false;
      return;
    }

    const days = String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, "0");
    const hours = String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, "0");
    const minutes = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, "0");
    const seconds = String(Math.floor((diff / 1000) % 60)).padStart(2, "0");

    setCountdownUnitValue(daysEl, days, animate);
    setCountdownUnitValue(hoursEl, hours, animate);
    setCountdownUnitValue(minsEl, minutes, animate);
    setCountdownUnitValue(secsEl, seconds, animate);
    isFirstRender = false;
  };

  update();
  window.setInterval(update, 1000);
}

/* ==========================================================================
   Events & .ics Calendar Generator
   ========================================================================== */
function renderEvents() {
  const grid = document.getElementById("events-grid");
  if (!grid) return;

  grid.innerHTML = "";
  grid.classList.toggle("is-single", CONFIG.events.length === 1);
  CONFIG.events.forEach((evt, index) => {
    const card = document.createElement("article");
    card.className = `event-card event-card-${evt.id} reveal`;
    card.setAttribute("data-stagger", "");
    card.style.setProperty("--i", String(index));

    const iconSvg =
      evt.id === "ceremony"
        ? `<svg viewBox="0 0 24 24" fill="none"><path d="M12 3v18M7 9h10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M5 21h14" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="none"><path d="M12 20c4.5-3.2 7-7 7-11a7 7 0 0 0-14 0c0 4 2.5 7.8 7 11Z" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="9" r="2.2" stroke="currentColor" stroke-width="1.5"/></svg>`;

    const mapsUrl =
      evt.mapsUrl ||
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${evt.venue} ${evt.address}`
      )}`;

    const embedUrl =
      evt.mapEmbedUrl ||
      `https://www.google.com/maps?q=${encodeURIComponent(
        evt.mapsQuery || `${evt.venue}, ${evt.address}`
      )}&z=16&output=embed`;

    card.innerHTML = `
      <div class="event-card-top">
        <div class="event-icon-wrap" aria-hidden="true">${iconSvg}</div>
        <span class="event-type">${escapeHtml(evt.type)}</span>
        <h3 class="event-venue">${escapeHtml(evt.venue)}</h3>
        <p class="event-time">${escapeHtml(evt.timeLabel)}</p>
        <p class="event-address">${escapeHtml(evt.address)}</p>
        <p class="event-notes">${escapeHtml(evt.notes)}</p>
      </div>
      <div class="event-actions">
        <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          Get Directions
        </a>
        <button type="button" class="btn btn-outline btn-sm add-ics-btn" data-event-id="${escapeHtml(evt.id)}">
          Add to Calendar
        </button>
      </div>
    `;

    grid.appendChild(card);

    if (CONFIG.events.length === 1) {
      const mapPanel = document.createElement("aside");
      mapPanel.className = "event-map-panel reveal";
      mapPanel.setAttribute("data-stagger", "");
      mapPanel.style.setProperty("--i", "1");
      mapPanel.setAttribute("aria-label", `Google Map of ${evt.venue}`);
      mapPanel.innerHTML = `
        <div class="event-map-frame">
          <iframe
            src="${escapeHtml(embedUrl)}"
            title="Map showing ${escapeHtml(evt.venue)}"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
          ></iframe>
        </div>
        <div class="event-map-bar">
          <span class="event-map-caption">${escapeHtml(evt.venue)} · ${escapeHtml(evt.address)}</span>
          <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="event-map-link">
            <span>Open in Maps</span>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M5 11L11 5M11 5H6.2M11 5V9.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </a>
        </div>
      `;
      grid.appendChild(mapPanel);
    }
  });

  grid.querySelectorAll(".add-ics-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const evt = CONFIG.events.find((item) => item.id === btn.dataset.eventId);
      if (evt) downloadICS(evt);
    });
  });
}

function downloadICS(evt) {
  const formatICSDate = (isoString) => {
    const d = new Date(isoString);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(
      d.getMinutes()
    )}${pad(d.getSeconds())}`;
  };

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Baby Christening Invitation//EN",
    "BEGIN:VEVENT",
    `UID:${evt.id}-${Date.now()}@christening.local`,
    `DTSTAMP:${formatICSDate(new Date().toISOString())}`,
    `DTSTART:${formatICSDate(evt.startISO)}`,
    `DTEND:${formatICSDate(evt.endISO)}`,
    `SUMMARY:${CONFIG.babyShortName}'s Christening - ${evt.type}`,
    `LOCATION:${evt.venue}, ${evt.address}`,
    `DESCRIPTION:${evt.notes} Hosted by ${CONFIG.parentsNames}.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const safeSlug = (CONFIG.babyShortName || "christening").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  link.download = `${safeSlug}-${evt.id}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/* ==========================================================================
   Godparents Grid (Paginated — 7 per page)
   ========================================================================== */
const GODPARENTS_PER_PAGE = 7;

function setupGodparentColumn({ items, listId, countId, pagerId, label }) {
  const listEl = document.getElementById(listId);
  const countEl = document.getElementById(countId);
  const pagerEl = document.getElementById(pagerId);
  if (!listEl) return;

  const list = Array.isArray(items) ? items : [];
  if (countEl) {
    countEl.textContent = `${list.length} ${label}`;
  }

  const totalPages = Math.max(1, Math.ceil(list.length / GODPARENTS_PER_PAGE));
  let currentPage = 1;
  let hasPagedOnce = false;

  const renderPage = () => {
    const start = (currentPage - 1) * GODPARENTS_PER_PAGE;
    const slice = list.slice(start, start + GODPARENTS_PER_PAGE);

    listEl.innerHTML = slice
      .map((name, i) => {
        const cls = hasPagedOnce ? ' class="gp-item-enter"' : "";
        return `<li${cls} style="--i:${i}">${escapeHtml(name)}</li>`;
      })
      .join("");

    if (!pagerEl) return;
    if (totalPages <= 1) {
      pagerEl.hidden = true;
      pagerEl.innerHTML = "";
      return;
    }

    pagerEl.hidden = false;
    pagerEl.innerHTML = `
      <button type="button" class="gp-page-btn" data-dir="-1" ${currentPage <= 1 ? "disabled" : ""} aria-label="Previous ${escapeHtml(label)} page">
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M9.75 3.75L5.5 8L9.75 12.25" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <span class="gp-page-status" aria-live="polite">${currentPage} / ${totalPages}</span>
      <button type="button" class="gp-page-btn" data-dir="1" ${currentPage >= totalPages ? "disabled" : ""} aria-label="Next ${escapeHtml(label)} page">
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M6.25 3.75L10.5 8L6.25 12.25" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
    `;

    pagerEl.querySelectorAll(".gp-page-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dir = Number(btn.dataset.dir) || 0;
        const next = currentPage + dir;
        if (next < 1 || next > totalPages) return;
        currentPage = next;
        hasPagedOnce = true;
        renderPage();
      });
    });
  };

  renderPage();
}

function renderGodparents() {
  setupGodparentColumn({
    items: CONFIG.godparents.ninongs,
    listId: "ninongs-list",
    countId: "ninongs-count",
    pagerId: "ninongs-pager",
    label: "Godfathers",
  });
  setupGodparentColumn({
    items: CONFIG.godparents.ninangs,
    listId: "ninangs-list",
    countId: "ninangs-count",
    pagerId: "ninangs-pager",
    label: "Godmothers",
  });
}

/* ==========================================================================
   Gallery & Lightbox
   ========================================================================== */
function getMotifSvg(motif, color) {
  const stroke = color || "#435D73";
  switch (motif) {
    case "dove":
      return `<svg viewBox="0 0 80 80" fill="none"><path d="M22 48c8-13 22-16 36-10-6 7-14 15-26 17-5 1-10-2-10-7Z" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/><path d="M32 39c-5-11-16-14-20-9 6 4 12 9 20 9Z" stroke="${stroke}" stroke-width="1.4"/><circle cx="51" cy="39" r="1.4" fill="${stroke}"/></svg>`;
    case "olive":
      return `<svg viewBox="0 0 80 80" fill="none"><path d="M18 58C32 45 46 32 62 20" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/><path d="M32 45c-4-9 1-16 8-14 0 7-3 12-8 14Z" stroke="${stroke}" stroke-width="1.4"/><path d="M44 35c-4-9 1-16 8-14 0 7-3 12-8 14Z" stroke="${stroke}" stroke-width="1.4"/><path d="M38 40c9-2 15 3 13 10-7-1-11-4-13-10Z" stroke="${stroke}" stroke-width="1.4"/></svg>`;
    case "sun":
      return `<svg viewBox="0 0 80 80" fill="none"><circle cx="40" cy="40" r="13" stroke="${stroke}" stroke-width="1.6"/><path d="M40 16v7M40 57v7M16 40h7M57 40h7M23 23l5 5M52 52l5 5M57 23l-5 5M28 52l-5 5" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    case "moon":
      return `<svg viewBox="0 0 80 80" fill="none"><path d="M48 22a19 19 0 1 0 12 31A15 15 0 0 1 48 22Z" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/><path d="M53 24v6M50 27h6" stroke="${stroke}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case "sparkle":
      return `<svg viewBox="0 0 80 80" fill="none"><path d="M40 16c2 14 6 18 20 20-14 2-18 6-20 20-2-14-6-18-20-20 14-2 18-6 20-20Z" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="24" cy="24" r="2" fill="${stroke}"/><circle cx="57" cy="55" r="2" fill="${stroke}"/></svg>`;
    case "cross":
    default:
      return `<svg viewBox="0 0 80 80" fill="none"><path d="M40 16v48M26 31h28" stroke="${stroke}" stroke-width="1.8" stroke-linecap="round"/><circle cx="40" cy="40" r="25" stroke="${stroke}" stroke-width="1" stroke-dasharray="3 4" opacity="0.55"/></svg>`;
  }
}

let activeLightboxIndex = 0;
let lastLightboxTrigger = null;

function renderGallery() {
  const stage = document.getElementById("pwd-stage");
  const viewport = document.getElementById("gallery-grid");
  const prevDeckBtn = document.getElementById("pwd-prev-btn");
  const nextDeckBtn = document.getElementById("pwd-next-btn");
  const replayBtn = document.getElementById("pwd-replay-btn");
  if (!viewport || !stage) return;

  const cryptoRand = () => {
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  };

  const rawItems = Array.isArray(CONFIG.gallery) ? [...CONFIG.gallery] : [];
  for (let i = rawItems.length - 1; i > 0; i--) {
    const j = Math.floor(cryptoRand() * (i + 1));
    [rawItems[i], rawItems[j]] = [rawItems[j], rawItems[i]];
  }
  const total = rawItems.length;
  if (!total) return;

  let startIndex = Math.floor(cryptoRand() * total);
  try {
    const lastLead = sessionStorage.getItem("pwd_last_lead_title");
    if (lastLead && total > 1 && rawItems[startIndex]?.title === lastLead) {
      startIndex = (startIndex + 1 + Math.floor(cryptoRand() * (total - 1))) % total;
    }
    sessionStorage.setItem("pwd_last_lead_title", rawItems[startIndex]?.title || "");
  } catch {
    // Ignore storage errors in private mode
  }

  CONFIG.gallery = rawItems;
  const items = rawItems;

  viewport.innerHTML = "";
  const cards = [];

  items.forEach((item, index) => {
    const isVideo = Boolean(item.type === "video" && item.video);
    const card = document.createElement("div");
    card.className = "pwd-card";
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    card.setAttribute("aria-label", `${isVideo ? "Play video" : "View photo"}: ${item.title}`);

    const objPos = escapeHtml(item.objectPosition || "center 25%");
    const mediaHtml = isVideo
      ? `<video class="gallery-video pwd-media" src="${escapeHtml(item.video)}" poster="${escapeHtml(item.poster || "")}" muted loop playsinline preload="metadata"></video>`
      : `<img class="pwd-media" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" style="object-position:${objPos}" />`;

    card.innerHTML = `
      <div class="pwd-card-inner">
        <div class="pwd-card-face pwd-card-front">
          <div class="pwd-photo-window">
            ${mediaHtml}
            <div class="pwd-grain" aria-hidden="true"></div>
          </div>
          <div class="pwd-chin">
            <span class="pwd-caption">${escapeHtml(item.title)}</span>
          </div>
        </div>
        <div class="pwd-card-face pwd-card-back" aria-hidden="true"></div>
      </div>
    `;

    if (!isVideo) {
      const img = card.querySelector("img");
      img?.addEventListener("error", () => {
        const win = card.querySelector(".pwd-photo-window");
        if (win) win.innerHTML = getMotifSvg(item.motif, item.accent);
      });
    }

    viewport.appendChild(card);
    cards.push({ el: card, index, isVideo, video: card.querySelector("video") });
  });

  // Polaroid Wind Deal state
  let targetIndex = startIndex;
  let frontIndex = targetIndex;
  let pointerX = 0;
  let pointerY = 0;
  let targetPX = 0;
  let targetPY = 0;
  let isStageVisible = false;
  let dealStartTime = null;
  let hasDealt = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartTarget = 0;
  let dragMoved = false;
  let pressedCardIndex = null;
  let lastFrameTime = performance.now();

  const easeOutQuint = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);

  const signedOffset = (idx, center) => {
    let d = (idx - center) % total;
    if (d > total / 2) d -= total;
    if (d < -total / 2) d += total;
    return d;
  };

  const triggerDeal = () => {
    hasDealt = true;
    if (prefersReducedMotion()) {
      dealStartTime = null;
      return;
    }
    dealStartTime = performance.now();
  };

  const stepDeck = (delta) => {
    targetIndex = Math.round(targetIndex) + delta;
  };

  cards.forEach((c) => {
    c.el.addEventListener("keydown", (e) => {
      if (e.target !== c.el) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(c.index);
      }
    });
  });

  prevDeckBtn?.addEventListener("click", () => stepDeck(-1));
  nextDeckBtn?.addEventListener("click", () => stepDeck(1));
  replayBtn?.addEventListener("click", triggerDeal);

  stage.addEventListener("keydown", (e) => {
    const lb = document.getElementById("lightbox");
    if (lb && !lb.hidden) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepDeck(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepDeck(1);
    }
  });

  stage.addEventListener("pointermove", (e) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetPX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    targetPY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 8) dragMoved = true;
    const spacing = rect.width < 680 ? 175 : 225;
    targetIndex = dragStartTarget - dx / spacing;
  });

  stage.addEventListener("pointerleave", () => {
    targetPX = 0;
    targetPY = 0;
  });

  viewport.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const cardEl = e.target.closest(".pwd-card");
    pressedCardIndex = cardEl ? cards.findIndex((c) => c.el === cardEl) : null;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartTarget = targetIndex;
    stage.classList.add("is-dragging");
  });

  const endDrag = () => {
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove("is-dragging");
    if (!dragMoved && pressedCardIndex !== null && pressedCardIndex >= 0) {
      const d = signedOffset(pressedCardIndex, frontIndex);
      if (Math.abs(d) < 0.55) {
        openLightbox(pressedCardIndex);
      } else {
        targetIndex = frontIndex + d;
      }
    } else {
      targetIndex = Math.round(targetIndex);
    }
    pressedCardIndex = null;
    dragMoved = false;
  };

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  let rafId = null;
  const startLoop = () => {
    if (rafId !== null) return;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };
  const stopLoop = () => {
    if (rafId === null) return;
    cancelAnimationFrame(rafId);
    rafId = null;
  };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          isStageVisible = en.isIntersecting;
          if (isStageVisible) {
            if (!hasDealt) triggerDeal();
            startLoop();
          } else {
            stopLoop();
            cards.forEach((c) => c.video?.pause());
          }
        });
      },
      { threshold: 0.05, rootMargin: "160px 0px" }
    ).observe(stage);
  } else {
    isStageVisible = true;
    triggerDeal();
    startLoop();
  }

  const tick = (now) => {
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    if (dealStartTime !== null && now - dealStartTime > total * 70 + 1000) {
      dealStartTime = null;
    }

    const lb = document.getElementById("lightbox");
    const lbOpen = Boolean(lb && !lb.hidden);
    if (
      dealStartTime === null &&
      isStageVisible &&
      !lbOpen &&
      !isDragging &&
      !prefersReducedMotion()
    ) {
      targetIndex += dt * 0.24;
    }

    if (!isDragging) {
      frontIndex += (targetIndex - frontIndex) * 0.12;
      if (Math.abs(targetIndex - frontIndex) < 0.001) frontIndex = targetIndex;
    } else {
      frontIndex += (targetIndex - frontIndex) * 0.35;
    }

    pointerX += (targetPX - pointerX) * 0.08;
    pointerY += (targetPY - pointerY) * 0.08;

    const width = stage.clientWidth || 1000;
    const isMobile = width < 680;
    const spacing = isMobile ? Math.min(182, width * 0.48) : Math.min(226, width * 0.22);

    cards.forEach((c, i) => {
      const d = signedOffset(c.index, frontIndex);
      const absD = Math.abs(d);
      const maxVisible = isMobile ? 1.85 : 2.75;

      let x = d * spacing;
      let y = d * d * (isMobile ? 20 : 24);
      let z = -absD * 58;
      let rotZ = d * (isMobile ? 7.5 : 6.2);
      let rotY = -d * 9 + (absD < 1.5 ? pointerX * 5.5 : 0);
      let rotX = absD < 1.5 ? -pointerY * 4 : 0;
      let scale = Math.max(0.8, 1 - absD * 0.065);
      let opacity = absD > maxVisible ? 0 : Math.min(1, (maxVisible - absD) * 1.6);

      if (dealStartTime !== null) {
        const elapsed = now - dealStartTime - i * 70;
        if (elapsed < 0) {
          opacity = 0;
        } else {
          const p = Math.min(1, elapsed / 920);
          const e = easeOutQuint(p);
          const inv = 1 - e;
          x += -520 * inv;
          y += -240 * inv + Math.sin(p * Math.PI) * -35;
          z += -220 * inv;
          rotY += 170 * inv;
          rotZ += -30 * inv;
          scale *= 0.85 + 0.15 * e;
          opacity *= Math.min(1, p * 2.8);
        }
      }

      c.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      c.el.style.opacity = opacity.toFixed(3);
      c.el.style.zIndex = String(30 - Math.round(absD * 5));
      c.el.style.pointerEvents = opacity > 0.25 ? "auto" : "none";
      c.el.classList.toggle("is-front", absD < 0.45);

      if (c.video) {
        const inStageWindow = isStageVisible && !lbOpen && absD <= maxVisible && !prefersReducedMotion();
        if (inStageWindow) {
          c.video.muted = true;
          if (c.video.paused) {
            c.video.play().catch(() => {});
          }
        } else if (!c.video.paused) {
          c.video.pause();
        }
      }
    });

    if (isStageVisible) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  startLoop();

  const lightbox = document.getElementById("lightbox");
  const backdrop = document.getElementById("lightbox-backdrop");
  const closeBtn = document.getElementById("lightbox-close");
  const prevBtn = document.getElementById("lightbox-prev");
  const nextBtn = document.getElementById("lightbox-next");

  closeBtn?.addEventListener("click", closeLightbox);
  backdrop?.addEventListener("click", closeLightbox);
  prevBtn?.addEventListener("click", () => shiftLightbox(-1));
  nextBtn?.addEventListener("click", () => shiftLightbox(1));

  document.addEventListener("keydown", (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") shiftLightbox(-1);
    if (e.key === "ArrowRight") shiftLightbox(1);
  });
}

function openLightbox(index) {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;
  document.querySelectorAll(".gallery-video").forEach((v) => v.pause());
  lastLightboxTrigger = document.activeElement;
  activeLightboxIndex = index;
  updateLightboxContent();
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
  if (prefersReducedMotion()) {
    lightbox.classList.add("is-open");
  } else {
    requestAnimationFrame(() => {
      lightbox.classList.add("is-open");
    });
  }
}

function closeLightbox() {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox || lightbox.hidden) return;

  if (document.activeElement && lightbox.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  const finishClose = () => {
    const lv = lightbox.querySelector("#lightbox-media video");
    if (lv) {
      lv.pause();
      lv.removeAttribute("src");
      lv.load();
    }
    lightbox.classList.remove("is-open");
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastLightboxTrigger && typeof lastLightboxTrigger.blur === "function") {
      lastLightboxTrigger.blur();
    }
    lastLightboxTrigger = null;
    document.querySelectorAll(".gallery-video").forEach((v) => {
      const r = v.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight && !prefersReducedMotion()) {
        v.play().catch(() => {});
      }
    });
  };

  if (prefersReducedMotion()) {
    finishClose();
    return;
  }

  lightbox.classList.remove("is-open");
  let closed = false;
  const onceFinish = () => {
    if (closed) return;
    closed = true;
    finishClose();
  };
  const dialog = lightbox.querySelector(".lightbox-dialog");
  dialog?.addEventListener("transitionend", onceFinish, { once: true });
  window.setTimeout(onceFinish, 220);
}

function shiftLightbox(delta) {
  const total = CONFIG.gallery.length;
  activeLightboxIndex = (activeLightboxIndex + delta + total) % total;
  updateLightboxContent();
}

function updateLightboxContent() {
  const item = CONFIG.gallery[activeLightboxIndex];
  const mediaEl = document.getElementById("lightbox-media");
  if (!item || !mediaEl) return;

  mediaEl.querySelector("video")?.pause();
  const isVideo = Boolean(item.type === "video" && item.video);
  mediaEl.classList.toggle("is-video", isVideo);

  if (isVideo) {
    mediaEl.style.background = "#1E1C1A";
    mediaEl.innerHTML = `<video src="${escapeHtml(item.video)}" poster="${escapeHtml(item.poster || "")}" muted loop playsinline autoplay></video>`;
  } else {
    mediaEl.style.background = item.bg;
    if (item.image && item.image.trim()) {
      const objPos = escapeHtml(item.objectPosition || "center 25%");
      mediaEl.innerHTML = `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" style="object-position:${objPos}" />`;
      mediaEl.querySelector("img")?.addEventListener("error", () => {
        mediaEl.innerHTML = getMotifSvg(item.motif, item.accent);
      });
    } else {
      mediaEl.innerHTML = getMotifSvg(item.motif, item.accent);
    }
  }
  setText("lightbox-title", item.title);
  setText("lightbox-desc", item.caption);
}

/* ==========================================================================
   Dress Code Swatches
   ========================================================================== */
function renderDressSwatches() {
  const row = document.getElementById("swatch-row");
  if (!row) return;

  const swatches = CONFIG.dressCode.swatches || [];
  if (!swatches.length) {
    row.innerHTML = "";
    row.hidden = true;
    return;
  }

  row.hidden = false;
  row.innerHTML = swatches
    .map(
      (swatch, i) => `
      <div class="swatch-item reveal" data-stagger style="--i:${i}">
        <span class="swatch-dot" style="background-color: ${swatch.hex};"></span>
        <span class="swatch-name">${escapeHtml(swatch.name)}</span>
      </div>
    `
    )
    .join("");
}

/* ==========================================================================
   RSVP Form & Guestbook Wishes (localStorage + mailto fallback)
   ========================================================================== */
function releaseBlessingDove(shell) {
  if (!shell || prefersReducedMotion()) return;

  const dove = document.createElement("div");
  dove.className = "rsvp-dove";
  dove.setAttribute("aria-hidden", "true");
  dove.innerHTML = `<svg viewBox="0 0 80 80" fill="none"><path d="M22 48c8-13 22-16 36-10-6 7-14 15-26 17-5 1-10-2-10-7Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 39c-5-11-16-14-20-9 6 4 12 9 20 9Z" stroke="currentColor" stroke-width="1.6"/><circle cx="51" cy="39" r="1.5" fill="currentColor"/></svg>`;
  const removeDove = () => dove.remove();
  dove.addEventListener("animationend", removeDove, { once: true });
  window.setTimeout(removeDove, 2350);
  shell.appendChild(dove);

  const sparkleCount = 10;
  for (let i = 0; i < sparkleCount; i++) {
    const dot = document.createElement("span");
    dot.className = "rsvp-sparkle";
    dot.setAttribute("aria-hidden", "true");
    const angle = (Math.PI * 2 * i) / sparkleCount + (i % 2 === 0 ? 0.15 : -0.15);
    const radius = 48 + (i % 3) * 26;
    dot.style.setProperty("--tx", `${Math.round(Math.cos(angle) * radius)}px`);
    dot.style.setProperty("--ty", `${Math.round(Math.sin(angle) * radius - 16)}px`);
    dot.style.animationDelay = `${(i % 4) * 55}ms`;

    const removeDot = () => dot.remove();
    dot.addEventListener("animationend", removeDot, { once: true });
    window.setTimeout(removeDot, 1150);
    shell.appendChild(dot);
  }
}

function formatRSVPText(name, attending, message) {
  const status = attending === "yes" ? "Yes, I'll Be There" : "Sorry, I Can't Make It";
  const lines = [
    `Christening of ${CONFIG.babyShortName}`,
    `Name: ${name}`,
    `Response: ${status}`,
  ];
  if (message) lines.push(`Message: ${message}`);
  return lines.join("\n");
}

async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function initRSVPForm() {
  const shell = document.querySelector(".rsvp-shell");
  const form = document.getElementById("rsvp-form");
  const thankyou = document.getElementById("rsvp-thankyou");
  const thankyouHeading = document.getElementById("thankyou-heading");
  const nameInput = document.getElementById("rsvp-name");
  const nameError = document.getElementById("rsvp-name-error");
  const summaryEl = document.getElementById("thankyou-summary");
  const copyToast = document.getElementById("copy-toast");
  const anotherBtn = document.getElementById("rsvp-another-btn");
  const thankyouMessenger = document.getElementById("thankyou-messenger");
  const messengerBtn = document.getElementById("rsvp-messenger-btn");
  const gmailBtn = document.getElementById("rsvp-gmail-btn");

  if (!form || !thankyou || !nameInput) return;

  const MAX_SUBMISSIONS = Number(CONFIG.maxSubmissionsPerDevice) || 0;
  const msgInputEl = document.getElementById("rsvp-message");
  const msgCountEl = document.getElementById("rsvp-msg-count");
  const thankyouMsgLine = document.getElementById("thankyou-message-line");
  const thankyouTryCounter = document.getElementById("thankyou-try-counter");
  const helperNote = form.querySelector(".rsvp-helper-note");

  const syncCharCount = () => {
    if (!msgCountEl || !msgInputEl) return;
    msgCountEl.textContent = `${msgInputEl.value.length} / 500`;
  };
  msgInputEl?.addEventListener("input", syncCharCount);
  syncCharCount();

  const setDefaultHelperNote = () => {
    if (!helperNote) return;
    helperNote.classList.remove("is-last-try");
    helperNote.textContent =
      MAX_SUBMISSIONS === 2
        ? "Sends directly to the parents · You can edit once after sending."
        : MAX_SUBMISSIONS > 0
          ? `Sends directly to the parents (up to ${MAX_SUBMISSIONS} tries).`
          : "Sends directly to the parents.";
  };
  setDefaultHelperNote();

  const lockKey = activeInviteToken
    ? `${STORAGE_KEYS.submittedLock}_${activeInviteToken}`
    : STORAGE_KEYS.submittedLock;

  if (activeInviteToken && !serverInviteResponded) {
    try {
      localStorage.removeItem(lockKey);
    } catch {}
  }

  const getLockState = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(lockKey) || "null");
      if (!raw) return { count: 0, lastEntry: null };
      if (typeof raw.count === "number") return raw;
      return { count: 1, lastEntry: raw };
    } catch {
      return { count: 0, lastEntry: null };
    }
  };

  const getUsedTries = () => {
    if (activeInviteToken) {
      return serverInviteResponded ? Number(serverInviteResponded.submission_count) || 1 : 0;
    }
    return getLockState().count || 0;
  };

  const renderRecordedMessageLine = (messageText, remainingTries) => {
    if (!thankyouMsgLine) return;
    const clean = (messageText || "").trim();
    thankyouMsgLine.hidden = false;
    if (clean) {
      thankyouMsgLine.classList.remove("is-empty");
      thankyouMsgLine.innerHTML = `Your message: <span class="thankyou-inline-quote">“${escapeHtml(clean)}”</span>`;
    } else {
      thankyouMsgLine.classList.add("is-empty");
      thankyouMsgLine.textContent =
        MAX_SUBMISSIONS <= 0 || remainingTries > 0
          ? "No message added yet."
          : "No message added.";
    }
  };

  window.__syncRecordedMessageBox = (nextMsg) => {
    const used = getUsedTries();
    const remaining = MAX_SUBMISSIONS > 0 ? Math.max(0, MAX_SUBMISSIONS - used) : 1;
    renderRecordedMessageLine(nextMsg, remaining);
  };

  const updateRetryButton = (usedCount) => {
    const remaining = MAX_SUBMISSIONS > 0 ? Math.max(0, MAX_SUBMISSIONS - usedCount) : 99;

    if (thankyouTryCounter) {
      if (MAX_SUBMISSIONS <= 0) {
        thankyouTryCounter.hidden = true;
      } else {
        thankyouTryCounter.hidden = false;
        thankyouTryCounter.classList.toggle("is-last-try", remaining === 1);
        thankyouTryCounter.textContent =
          remaining <= 0
            ? "Final response saved — message us on Facebook if your plans change."
            : remaining === 1
              ? "1 edit left"
              : `${remaining} edits left`;
      }
    }

    if (helperNote) {
      if (MAX_SUBMISSIONS > 0 && remaining === 1 && usedCount >= 1) {
        helperNote.classList.add("is-last-try");
        helperNote.textContent = "Final edit (1 left) — please double-check your answer and message before saving.";
      } else {
        setDefaultHelperNote();
      }
    }

    if (!anotherBtn) return;
    if (MAX_SUBMISSIONS <= 0 || remaining > 0) {
      anotherBtn.textContent = "Change My Response";
      anotherBtn.hidden = false;
    } else {
      anotherBtn.hidden = true;
    }
  };

  const prefillEditForm = (guest) => {
    if (!guest) return;
    const status = guest.status || guest.attending || "yes";
    const radio = form.querySelector(`input[name="attending"][value="${status === "no" ? "no" : "yes"}"]`);
    if (radio) radio.checked = true;
    if (msgInputEl) {
      msgInputEl.value = guest.message || "";
      syncCharCount();
    }
    const used = getUsedTries();
    if (gmailBtn) {
      gmailBtn.textContent = "Save Changes";
    }
    updateRetryButton(used);
  };

  // If invite-only mode is enabled and visitor has no valid personal ?t= token, hide form
  if (CONFIG.requirePersonalInvite && !activeInviteToken) {
    if (thankyouHeading) thankyouHeading.textContent = "Personal Invite Link Needed";
    if (summaryEl) {
      summaryEl.textContent =
        "To let us know if you can make it, please open the personal invitation link sent to you, or message the parents on Facebook.";
    }
    if (thankyouMsgLine) thankyouMsgLine.hidden = true;
    if (thankyouTryCounter) thankyouTryCounter.hidden = true;
    if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
    if (anotherBtn) anotherBtn.hidden = true;
    form.hidden = true;
    thankyou.hidden = false;
    return;
  }

  // If server says this personal link already responded, show summary + plain-text message & tries
  if (serverInviteResponded) {
    const used = getUsedTries();
    const locked = MAX_SUBMISSIONS > 0 && used >= MAX_SUBMISSIONS;
    const remaining = MAX_SUBMISSIONS > 0 ? Math.max(0, MAX_SUBMISSIONS - used) : 1;
    const isYes = serverInviteResponded.status === "yes";
    if (thankyouHeading) {
      thankyouHeading.textContent = locked
        ? "Response Saved!"
        : isYes
          ? "You're All Set!"
          : "Thank You for Letting Us Know!";
    }
    if (summaryEl) {
      summaryEl.textContent = isYes
        ? `Thank you, ${serverInviteResponded.name}! We have you down as: Yes, I'll Be There.`
        : `Thank you, ${serverInviteResponded.name}. We have you down as: Sorry, I Can't Make It.`;
    }
    renderRecordedMessageLine(serverInviteResponded.message || "", remaining);
    if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
    updateRetryButton(used);
    form.hidden = true;
    thankyou.hidden = false;
  } else if (!activeInviteToken && MAX_SUBMISSIONS > 0) {
    // Enforce per-device submission limit only when maxSubmissionsPerDevice > 0 and no server token state
    const initialState = getLockState();
    if (initialState.count > 0 && initialState.lastEntry) {
      const saved = initialState.lastEntry;
      const locked = initialState.count >= MAX_SUBMISSIONS;
      const remaining = Math.max(0, MAX_SUBMISSIONS - initialState.count);
      const isYes = saved.attending === "yes";
      if (thankyouHeading) {
        thankyouHeading.textContent = locked
          ? "Response Saved!"
          : isYes
            ? "You're All Set!"
            : "Thank You for Letting Us Know!";
      }
      if (summaryEl) {
        summaryEl.textContent = isYes
          ? `Thank you, ${saved.name}! We have you down as: Yes, I'll Be There.`
          : `Thank you, ${saved.name}. We have you down as: Sorry, I Can't Make It.`;
      }
      renderRecordedMessageLine(saved.message || "", remaining);
      if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
      updateRetryButton(initialState.count);
      form.hidden = true;
      thankyou.hidden = false;
    }
  }

  let isSubmitting = false;

  const swapPanels = (fromEl, toEl, onShown) => {
    if (prefersReducedMotion()) {
      fromEl.hidden = true;
      toEl.hidden = false;
      onShown?.();
      return;
    }

    fromEl.classList.add("is-exiting");
    window.setTimeout(() => {
      fromEl.hidden = true;
      fromEl.classList.remove("is-exiting");
      toEl.classList.add("is-entering");
      toEl.hidden = false;
      requestAnimationFrame(() => {
        toEl.classList.remove("is-entering");
        onShown?.();
      });
    }, 150);
  };

  const handleRSVP = async (channel) => {
    if (isSubmitting) return;

    const isEditingPersonal = Boolean(activeInviteToken && serverInviteResponded);
    const usedBefore = getUsedTries();
    if (MAX_SUBMISSIONS > 0 && usedBefore >= MAX_SUBMISSIONS) return;

    const name = nameInput.value.trim().replace(/\s+/g, " ");
    const nameParts = name.split(" ").filter((p) => p.length >= 2);
    if (!name || nameParts.length < 2) {
      nameInput.setAttribute("aria-invalid", "true");
      if (nameError) {
        nameError.textContent = "Please enter both your first and last name (e.g., Clara Mendoza).";
      }
      nameInput.focus();
      return;
    }
    nameInput.setAttribute("aria-invalid", "false");
    if (nameError) nameError.textContent = "";

    isSubmitting = true;
    if (gmailBtn) {
      gmailBtn.disabled = true;
      if (channel === "gmail") {
        gmailBtn.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span> Sending...`;
      }
    }
    if (messengerBtn) messengerBtn.disabled = true;

    const guests = "1";
    const attending =
      form.querySelector('input[name="attending"]:checked')?.value || "yes";
    const message = document.getElementById("rsvp-message")?.value.trim() || "";

    const entry = {
      name,
      guests,
      attending,
      message,
      createdAt: new Date().toISOString(),
    };

    const nextCount = usedBefore + 1;
    saveToStorageList(STORAGE_KEYS.rsvps, entry);
    try {
      localStorage.setItem(
        lockKey,
        JSON.stringify({ count: nextCount, lastEntry: entry })
      );
    } catch {
      // Ignore storage errors
    }

    if (message) {
      try {
        localStorage.setItem(
          STORAGE_KEYS.myWish,
          JSON.stringify({ name, attending, message })
        );
      } catch {
        // Ignore storage errors
      }
      renderWishes();
    } else {
      try {
        localStorage.removeItem(STORAGE_KEYS.myWish);
      } catch {}
      renderWishes();
    }

    if (thankyouHeading) {
      thankyouHeading.textContent =
        MAX_SUBMISSIONS > 0 && nextCount >= MAX_SUBMISSIONS
          ? "Response Saved!"
          : attending === "yes"
            ? "You're All Set!"
            : "Thank You for Letting Us Know!";
    }

    if (summaryEl) {
      summaryEl.textContent =
        attending === "yes"
          ? `Thank you, ${name}! We have you down as: Yes, I'll Be There.`
          : `Thank you, ${name}. We have you down as: Sorry, I Can't Make It.`;
    }

    const remainingAfter = MAX_SUBMISSIONS > 0 ? Math.max(0, MAX_SUBMISSIONS - nextCount) : 1;
    renderRecordedMessageLine(message, remainingAfter);
    if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
    updateRetryButton(nextCount);

    if (channel === "messenger") {
      const formatted = formatRSVPText(name, attending, message);
      const copied = await copyTextToClipboard(formatted);
      if (copyToast) {
        copyToast.textContent = copied
          ? "Response copied! Paste and send it in the Facebook chat."
          : "Facebook opened — tap Message on the profile to let us know.";
        copyToast.hidden = false;
      }
      window.open(CONFIG.facebookUrl, "_blank", "noopener,noreferrer");
    } else if (channel === "gmail") {
      try {
        let sent = false;
        if (CONFIG.rsvpMode === "resend") {
          const website = document.getElementById("rsvp-website")?.value || "";
          const res = await fetch("/api/rsvp", {
            method: isEditingPersonal ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(
              isEditingPersonal
                ? {
                    token: activeInviteToken,
                    attending,
                    message,
                  }
                : {
                    babyName: CONFIG.babyFullName,
                    name,
                    attending,
                    guests: "1",
                    message,
                    website,
                    token: activeInviteToken || undefined,
                  }
            ),
          });
          const data = await res.json().catch(() => ({}));
          sent = Boolean(res.ok && data.success);
          if (res.status === 429 && data.submission_count) {
            serverInviteResponded = {
              name,
              status: attending,
              message,
              submission_count: Number(data.submission_count) || MAX_SUBMISSIONS,
            };
            updateRetryButton(serverInviteResponded.submission_count);
          } else if (sent && activeInviteToken) {
            const syncedCount = Number(data.submission_count) || nextCount;
            serverInviteResponded = {
              name,
              status: attending,
              message,
              submission_count: syncedCount,
            };
            const rem = MAX_SUBMISSIONS > 0 ? Math.max(0, MAX_SUBMISSIONS - syncedCount) : 1;
            renderRecordedMessageLine(message, rem);
            updateRetryButton(syncedCount);
            await loadSharedWishes();
          }
        } else if (CONFIG.rsvpMode === "web3forms" && CONFIG.web3formsKey) {
          const res = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: CONFIG.web3formsKey,
              subject: `Christening Response for ${CONFIG.babyShortName} - ${name}`,
              from_name: name,
              name,
              attending: attending === "yes" ? "Yes, I'll Be There" : "Sorry, I Can't Make It",
              guests: "1",
              message: message || "(No message)",
            }),
          });
          const data = await res.json().catch(() => ({}));
          sent = Boolean(res.ok && data.success);
        } else {
          const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(CONFIG.rsvpEmail)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              _subject: `Christening Response for ${CONFIG.babyShortName} - ${name}`,
              name,
              attending: attending === "yes" ? "Yes, I'll Be There" : "Sorry, I Can't Make It",
              guests: "1",
              message: message || "(No message)",
            }),
          });
          sent = res.ok;
        }

        if (sent && copyToast) {
          copyToast.textContent = isEditingPersonal
            ? "Your changes have been saved!"
            : "Sent directly to the parents!";
          copyToast.hidden = false;
        } else if (copyToast) {
          copyToast.textContent = "Saved! You can also message us on Facebook below if needed.";
          copyToast.hidden = false;
        }
      } catch {
        if (copyToast) {
          copyToast.textContent = "Saved locally — please check your internet connection.";
          copyToast.hidden = false;
        }
      }
    }

    isSubmitting = false;
    if (gmailBtn) {
      gmailBtn.disabled = false;
      gmailBtn.textContent = activeInviteToken && serverInviteResponded
        ? "Save Changes"
        : "Send My Response";
    }
    if (messengerBtn) messengerBtn.disabled = false;

    swapPanels(form, thankyou, () => {
      if (attending === "yes") {
        releaseBlessingDove(shell);
      }
    });
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    handleRSVP("gmail");
  });

  gmailBtn?.addEventListener("click", () => handleRSVP("gmail"));
  messengerBtn?.addEventListener("click", () => handleRSVP("messenger"));

  anotherBtn?.addEventListener("click", () => {
    const used = getUsedTries();
    if (MAX_SUBMISSIONS > 0 && used >= MAX_SUBMISSIONS) return;
    const isEditingPersonal = Boolean(activeInviteToken && serverInviteResponded);
    if (copyToast) copyToast.hidden = true;
    if (isEditingPersonal) {
      prefillEditForm(serverInviteResponded);
    } else if (getLockState().lastEntry) {
      prefillEditForm(getLockState().lastEntry);
    }
    swapPanels(thankyou, form, () => {
      if (nameInput.readOnly) {
        document.getElementById("rsvp-message")?.focus();
      } else {
        nameInput.focus();
      }
    });
  });
}

function buildMailtoUrl(name, attending, guests, message) {
  const subject = `Christening RSVP for ${CONFIG.babyShortName}${name ? ` - ${name}` : ""}`;
  const body = [
    `Name: ${name || "[Your Name]"}`,
    `Attending: ${attending === "yes" ? "Joyfully Accepts" : "Regretfully Declines"}`,
    `Number of Guests: ${guests}`,
    `Message for ${CONFIG.babyShortName}: ${message || "[Optional blessing]"}`,
  ].join("\n");

  return `mailto:${CONFIG.rsvpEmail}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}

async function loadSharedWishes() {
  try {
    const res = await fetch(`/api/wishes?t=${Date.now()}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.configured) {
      serverWishesConfigured = true;
      serverWishes = Array.isArray(data.wishes) ? data.wishes : [];
      try {
        localStorage.removeItem(STORAGE_KEYS.myWish);
      } catch {}
      renderWishes();
    } else if (Array.isArray(data.wishes) && data.wishes.length) {
      serverWishes = data.wishes;
      renderWishes();
    }
  } catch {
    // Offline or unconfigured: keep local + initial wishes
  }
}

function getStoredWishes() {
  if (serverWishesConfigured) {
    return [...serverWishes, ...CONFIG.initialWishes];
  }
  const combined = [...serverWishes, ...CONFIG.initialWishes];
  const seen = new Set();
  let mine = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.myWish);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.name && parsed.message) {
        mine = { ...parsed, isOwn: true };
      }
    }
  } catch {
    // Ignore storage errors
  }

  const ordered = mine ? [mine, ...combined] : combined;
  return ordered.filter((w) => {
    const key = `${(w.name || "").trim().toLowerCase()}|${(w.message || "").trim().toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function saveToStorageList(key, item) {
  try {
    const existing = JSON.parse(localStorage.getItem(key) || "[]");
    const list = Array.isArray(existing) ? existing : [];
    list.unshift(item);
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}

let activeWishFilter = "all";
let visibleWishLimit = 6;

function initWishControls() {
  const filterBtns = document.querySelectorAll(".wish-filter");
  const loadMoreBtn = document.getElementById("wishes-load-more");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWishFilter = btn.dataset.wishFilter || "all";
      visibleWishLimit = 6;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderWishes();
    });
  });

  loadMoreBtn?.addEventListener("click", () => {
    visibleWishLimit += 6;
    renderWishes();
  });
}

function renderWishes() {
  const listEl = document.getElementById("wishes-list");
  const loadMoreBtn = document.getElementById("wishes-load-more");
  if (!listEl) return;

  const allWishes = getStoredWishes();
  const filtered =
    activeWishFilter === "all"
      ? allWishes
      : allWishes.filter((w) => (w.attending === "no" ? "no" : "yes") === activeWishFilter);

  const visible = filtered.slice(0, visibleWishLimit);

  if (!visible.length) {
    listEl.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-secondary);">No wishes in this category yet.</p>`;
  } else {
    listEl.innerHTML = visible
      .map((wish, i) => {
        const canEdit =
          Boolean(activeInviteToken && serverInviteResponded) &&
          (wish.name || "").trim().toLowerCase() === (serverInviteResponded.name || "").trim().toLowerCase();
        return `
      <article class="wish-card reveal" data-stagger style="--i:${i}">
        <p class="wish-quote">“${escapeHtml(wish.message)}”</p>
        <div class="wish-author">
          <strong>${escapeHtml(wish.name)}</strong>
          <div class="wish-meta-actions">
            <span class="wish-tag">${wish.attending === "no" ? "Sending Love" : "Attending"}</span>
            ${canEdit ? `<button type="button" class="wish-remove-btn wish-edit-btn" aria-label="Edit your wish">Edit</button>` : ""}
          </div>
        </div>
      </article>
    `;
      })
      .join("");

    listEl.querySelector(".wish-edit-btn")?.addEventListener("click", (e) => {
      const card = e.currentTarget.closest(".wish-card");
      const quoteEl = card?.querySelector(".wish-quote");
      if (!card || !quoteEl) return;
      const currentText = (serverInviteResponded?.message || quoteEl.textContent || "").replace(/^[“"]|[”"]$/g, "");
      card.innerHTML = `
        <div class="form-field" style="gap:0.65rem;">
          <textarea class="wish-edit-input" rows="3" maxlength="500">${escapeHtml(currentText)}</textarea>
          <div style="display:flex;gap:0.5rem;justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm wish-cancel-edit">Cancel</button>
            <button type="button" class="btn btn-primary btn-sm wish-save-edit">Save</button>
          </div>
        </div>
      `;
      card.querySelector(".wish-cancel-edit")?.addEventListener("click", () => renderWishes());
      card.querySelector(".wish-save-edit")?.addEventListener("click", async (ev) => {
        const saveBtn = ev.currentTarget;
        const nextMsg = card.querySelector(".wish-edit-input")?.value.trim() || "";
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
        try {
          const res = await fetch("/api/rsvp", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: activeInviteToken, message: nextMsg }),
          });
          if (res.ok) {
            if (serverInviteResponded) serverInviteResponded.message = nextMsg;
            if (typeof window.__syncRecordedMessageBox === "function") {
              window.__syncRecordedMessageBox(nextMsg);
            }
            try {
              if (nextMsg) {
                localStorage.setItem(
                  STORAGE_KEYS.myWish,
                  JSON.stringify({
                    name: serverInviteResponded?.name || "",
                    attending: serverInviteResponded?.status || "yes",
                    message: nextMsg,
                  })
                );
              } else {
                localStorage.removeItem(STORAGE_KEYS.myWish);
              }
            } catch {}
            await loadSharedWishes();
            renderWishes();
          }
        } finally {
          saveBtn.disabled = false;
        }
      });
    });
  }

  if (loadMoreBtn) {
    const remaining = filtered.length - visible.length;
    loadMoreBtn.hidden = remaining <= 0;
    if (remaining > 0) {
      loadMoreBtn.textContent = `Load More Wishes (${remaining} more)`;
    }
  }

  observeReveals(listEl);
}

/* ==========================================================================
   Scroll Reveal & Offscreen Infinite Animation Pausing
   ========================================================================== */
let revealObserver = null;

function initScrollReveal() {
  if (
    prefersReducedMotion() ||
    typeof IntersectionObserver === "undefined"
  ) {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
  );

  observeReveals(document);
}

function observeReveals(root = document) {
  const targets = root.querySelectorAll(".reveal:not(.is-visible)");
  if (!targets.length) return;

  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  if (!revealObserver) return;

  targets.forEach((el) => revealObserver.observe(el));
}

function initInfiniteAnimObserver() {
  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;

  const targets = document.querySelectorAll(".hero-section, .welcome-card");
  if (!targets.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-offscreen", !entry.isIntersecting);
      });
    },
    { threshold: 0.02 }
  );

  targets.forEach((el) => observer.observe(el));
}

/* ==========================================================================
   GSAP ScrollTrigger Choreography & Parallax (Native Scrolling)
   ========================================================================== */
function initSmoothScrollAndGSAP() {
  if (prefersReducedMotion()) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);

  const isTouchOrMobile = window.matchMedia("(max-width: 859px), (pointer: coarse)").matches;

  // 1. Top reading-progress hairline
  const progressBar = document.getElementById("scroll-progress");
  if (progressBar) {
    gsap.to(progressBar, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {
        trigger: document.body,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.15,
      },
    });
  }

  // 2. Layered hero scroll parallax (desktop only — keeps mobile native scroll 60fps)
  const heroCrest = document.querySelector(".botanical-crest");
  const heroContent = document.querySelector(".hero-content");
  const heroSection = document.getElementById("hero");
  if (!isTouchOrMobile && heroSection && heroCrest) {
    gsap.to(heroCrest, {
      y: -34,
      ease: "none",
      scrollTrigger: {
        trigger: heroSection,
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
  }
  if (!isTouchOrMobile && heroSection && heroContent) {
    gsap.to(heroContent, {
      y: -18,
      ease: "none",
      scrollTrigger: {
        trigger: heroSection,
        start: "top top",
        end: "bottom top",
        scrub: true,
      },
    });
  }

  // 3. Parents' Note stationery arrival (GPU-composited transform + opacity only)
  const welcomeCard = document.querySelector(".welcome-card");
  if (welcomeCard) {
    gsap.fromTo(
      welcomeCard,
      { y: 18, opacity: 0.01 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: welcomeCard,
          start: "top 88%",
          once: true,
        },
        onStart: () => welcomeCard.classList.add("is-visible"),
      }
    );
  }

  // 4. Countdown tiles crisp stagger
  const countdownUnits = document.querySelectorAll(".countdown-unit");
  if (countdownUnits.length) {
    gsap.fromTo(
      countdownUnits,
      { y: 14, scale: 0.96, opacity: 0.01 },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        duration: 0.55,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".countdown-grid",
          start: "top 88%",
          once: true,
        },
      }
    );
  }

  // 5. Ceremony & Map asymmetric spatial arrival
  const isDesktop = window.matchMedia("(min-width: 860px)").matches;
  const eventCard = document.querySelector(".event-card");
  const mapPanel = document.querySelector(".event-map-panel");
  if (eventCard) {
    gsap.fromTo(
      eventCard,
      { x: isDesktop ? -18 : 0, y: isDesktop ? 0 : 18, opacity: 0.01 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        duration: 0.65,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: eventCard,
          start: "top 86%",
          once: true,
        },
      }
    );
  }
  if (mapPanel) {
    gsap.fromTo(
      mapPanel,
      { x: isDesktop ? 18 : 0, y: isDesktop ? 0 : 18, opacity: 0.01 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        duration: 0.65,
        delay: isDesktop ? 0.08 : 0,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: mapPanel,
          start: "top 86%",
          once: true,
        },
      }
    );
  }

  // 6. Godparents, Attire/Gifts & RSVP editorial batch reveals
  const batchTargets = document.querySelectorAll(
    ".section-header, .godparents-group, .guide-panel, .rsvp-shell"
  );
  if (batchTargets.length) {
    ScrollTrigger.batch(batchTargets, {
      start: "top 88%",
      once: true,
      onEnter: (els) => {
        gsap.fromTo(
          els,
          { y: 18, opacity: 0.01 },
          {
            y: 0,
            opacity: 1,
            duration: 0.62,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform,opacity",
            onStart: () => els.forEach((el) => el.classList.add("is-visible")),
          }
        );
      },
    });
  }
}

/* ==========================================================================
   Utilities
   ========================================================================== */
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
