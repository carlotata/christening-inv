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
    expiredMsg.textContent = `Dear ${guestName}, the RSVP window for this invitation closed${expDate ? ` on ${expDate}` : ""}. Please reach out to ${CONFIG.parentsNames} directly if you'd still like to connect.`;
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

function initEnvelopeIntro() {
  const overlay = document.getElementById("envelope-overlay");
  const trigger = document.getElementById("envelope-trigger");
  const seal = trigger?.querySelector(".wax-seal");
  if (!overlay || !trigger) return;

  document.body.classList.add("envelope-locked");
  let opened = false;

  const openInvitation = () => {
    if (opened) return;
    opened = true;

    tryPlayMusic();

    if (prefersReducedMotion()) {
      overlay.classList.add("is-hidden");
      document.body.classList.remove("envelope-locked");
      document.body.classList.add("blessing-instant", "blessing-start");
      revealHeroCrestImmediately();
      return;
    }

    spawnWaterRipples(overlay, seal);
    trigger.classList.add("is-opening");
    window.setTimeout(() => {
      overlay.classList.add("is-hidden");
      document.body.classList.remove("envelope-locked");
      document.body.classList.add("blessing-start");
    }, 680);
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
        <button type="button" class="btn btn-outline btn-sm add-ics-btn" data-event-id="${escapeHtml(evt.id)}">
          Add to Calendar
        </button>
        <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          Open Google Maps
        </a>
      </div>
    `;

    grid.appendChild(card);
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
   Godparents Grid
   ========================================================================== */
function renderGodparents() {
  const ninongsEl = document.getElementById("ninongs-list");
  const ninangsEl = document.getElementById("ninangs-list");
  if (ninongsEl) {
    ninongsEl.innerHTML = CONFIG.godparents.ninongs
      .map(
        (name, i) =>
          `<li class="reveal" data-stagger style="--i:${i}">${escapeHtml(name)}</li>`
      )
      .join("");
  }
  if (ninangsEl) {
    ninangsEl.innerHTML = CONFIG.godparents.ninangs
      .map(
        (name, i) =>
          `<li class="reveal" data-stagger style="--i:${i}">${escapeHtml(name)}</li>`
      )
      .join("");
  }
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
  const grid = document.getElementById("gallery-grid");
  if (!grid) return;

  grid.innerHTML = "";
  grid.classList.toggle("is-bento", CONFIG.gallery.some((g) => g.featured));
  CONFIG.gallery.forEach((item, index) => {
    const isVideo = item.type === "video" && item.video;
    if (isVideo) {
      const card = document.createElement("div");
      card.className = "gallery-item gallery-item-featured reveal";
      card.setAttribute("role", "button");
      card.tabIndex = 0;
      card.setAttribute("data-stagger", "");
      card.style.setProperty("--i", String(index));
      card.setAttribute("aria-label", `Play keepsake video: ${item.title}`);
      card.innerHTML = `
        <div class="gallery-art gallery-video-wrap">
          <video class="gallery-video" src="${escapeHtml(item.video)}" poster="${escapeHtml(item.poster || "")}" muted loop playsinline preload="metadata"></video>
          <button type="button" class="video-sound-btn" aria-pressed="false" aria-label="Turn sound on">
            <span class="video-sound-label">Tap for Sound</span>
          </button>
        </div>
        <div class="gallery-meta">
          <strong>${escapeHtml(item.title)}</strong>
          <span>${escapeHtml(item.caption)}</span>
        </div>
      `;
      const vid = card.querySelector("video");
      const soundBtn = card.querySelector(".video-sound-btn");
      soundBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        vid.muted = !vid.muted;
        if (!vid.muted) vid.play().catch(() => {});
        soundBtn.setAttribute("aria-pressed", String(!vid.muted));
        soundBtn.setAttribute("aria-label", vid.muted ? "Turn sound on" : "Mute sound");
        soundBtn.querySelector(".video-sound-label").textContent = vid.muted ? "Tap for Sound" : "Sound On";
      });
      card.addEventListener("click", () => openLightbox(index));
      card.addEventListener("keydown", (e) => {
        if (e.target !== card) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(index);
        }
      });
      if ("IntersectionObserver" in window && !prefersReducedMotion()) {
        new IntersectionObserver((entries) => {
          entries.forEach((en) => {
            const lb = document.getElementById("lightbox");
            if (en.isIntersecting && (!lb || lb.hidden)) {
              vid.play().catch(() => {});
            } else {
              vid.pause();
            }
          });
        }, { threshold: 0.25 }).observe(card);
      }
      grid.appendChild(card);
      return;
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gallery-item reveal";
    btn.setAttribute("data-stagger", "");
    btn.style.setProperty("--i", String(index));
    btn.setAttribute("aria-label", `View keepsake: ${item.title}`);
    const hasPhoto = Boolean(item.image && item.image.trim());
    const objPos = escapeHtml(item.objectPosition || "center 25%");
    const artHtml = hasPhoto
      ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" style="object-position:${objPos}" />`
      : getMotifSvg(item.motif, item.accent);
    btn.innerHTML = `
      <div class="gallery-art${hasPhoto ? " has-photo" : ""}" style="background:${item.bg}">
        ${artHtml}
      </div>
      <div class="gallery-meta">
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.caption)}</span>
      </div>
    `;
    if (hasPhoto) {
      const img = btn.querySelector("img");
      img?.addEventListener("error", () => {
        const art = btn.querySelector(".gallery-art");
        if (art) {
          art.classList.remove("has-photo");
          art.innerHTML = getMotifSvg(item.motif, item.accent);
        }
      });
    }
    btn.addEventListener("click", () => openLightbox(index));
    grid.appendChild(btn);
  });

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
    mediaEl.innerHTML = `<video src="${escapeHtml(item.video)}" poster="${escapeHtml(item.poster || "")}" controls playsinline autoplay></video>`;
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
  const status = attending === "yes" ? "Joyfully Accepts" : "Regretfully Declines";
  const lines = [
    `RSVP for ${CONFIG.babyShortName}'s Christening`,
    `Name: ${name}`,
    `Attending: ${status}`,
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
  const helperNote = form.querySelector(".rsvp-helper-note");
  if (helperNote) {
    helperNote.textContent =
      MAX_SUBMISSIONS > 0
        ? `Confirm RSVP sends your response directly to the parents' Gmail (up to ${MAX_SUBMISSIONS} tries per device).`
        : "Confirm RSVP sends your response directly to the parents' Gmail.";
  }

  const getLockState = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.submittedLock) || "null");
      if (!raw) return { count: 0, lastEntry: null };
      if (typeof raw.count === "number") return raw;
      return { count: 1, lastEntry: raw };
    } catch {
      return { count: 0, lastEntry: null };
    }
  };

  const updateRetryButton = (count) => {
    if (!anotherBtn) return;
    if (activeInviteToken && serverInviteResponded) {
      anotherBtn.textContent = "Edit RSVP";
      anotherBtn.hidden = false;
      return;
    }
    if (MAX_SUBMISSIONS <= 0) {
      anotherBtn.textContent = "Edit RSVP";
      anotherBtn.hidden = false;
      return;
    }
    const remaining = MAX_SUBMISSIONS - count;
    if (remaining > 0) {
      anotherBtn.textContent = `Edit RSVP (${remaining} ${remaining === 1 ? "try" : "tries"} left)`;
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
    const msgInput = document.getElementById("rsvp-message");
    if (msgInput) msgInput.value = guest.message || "";
    if (gmailBtn) gmailBtn.textContent = "Save RSVP Changes";
  };

  // If invite-only mode is enabled and visitor has no valid personal ?t= token, hide RSVP form
  if (CONFIG.requirePersonalInvite && !activeInviteToken) {
    if (thankyouHeading) thankyouHeading.textContent = "Personal Invitation Required";
    if (summaryEl) {
      summaryEl.textContent =
        "To prevent duplicate responses, RSVP is available exclusively through your personal invitation link. Please message the parents on Facebook if you need your link.";
    }
    if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
    if (anotherBtn) anotherBtn.hidden = true;
    form.hidden = true;
    thankyou.hidden = false;
    return;
  }

  // If server says this personal link already responded, show summary with Edit RSVP button
  if (serverInviteResponded) {
    if (thankyouHeading) thankyouHeading.textContent = "RSVP Submitted";
    if (summaryEl) {
      summaryEl.textContent =
        serverInviteResponded.status === "yes"
          ? `Thank you, ${serverInviteResponded.name}! Your RSVP has been confirmed.`
          : `Thank you for letting us know, ${serverInviteResponded.name}. Your response has been recorded.`;
    }
    if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
    if (anotherBtn) {
      anotherBtn.textContent = "Edit RSVP";
      anotherBtn.hidden = false;
    }
    form.hidden = true;
    thankyou.hidden = false;
  } else if (MAX_SUBMISSIONS > 0) {
    // Enforce per-device submission limit only when maxSubmissionsPerDevice > 0 and no server token state
    const initialState = getLockState();
    if (initialState.count > 0 && initialState.lastEntry) {
      const saved = initialState.lastEntry;
      const locked = initialState.count >= MAX_SUBMISSIONS;
      if (thankyouHeading) {
        thankyouHeading.textContent = locked ? "RSVP Locked" : "RSVP Already Submitted";
      }
      if (summaryEl) {
        summaryEl.textContent = locked
          ? `Thank you, ${saved.name}! You have reached the maximum of ${MAX_SUBMISSIONS} RSVP submissions on this device. Please message the parents on Facebook for any further changes.`
          : saved.attending === "yes"
            ? `Thank you, ${saved.name}! Your RSVP has been recorded.`
            : `Thank you for letting us know, ${saved.name}. Your response has been recorded.`;
      }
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
    const currentState = getLockState();
    if (!isEditingPersonal && MAX_SUBMISSIONS > 0 && currentState.count >= MAX_SUBMISSIONS) return;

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

    const nextCount = currentState.count + 1;
    saveToStorageList(STORAGE_KEYS.rsvps, entry);
    try {
      localStorage.setItem(
        STORAGE_KEYS.submittedLock,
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
    }

    if (thankyouHeading) {
      thankyouHeading.textContent =
        MAX_SUBMISSIONS > 0 && nextCount >= MAX_SUBMISSIONS
          ? "Thank You — RSVP Finalized"
          : "Thank You for Responding!";
    }

    if (summaryEl) {
      summaryEl.textContent =
        attending === "yes"
          ? `We have recorded your RSVP for ${name}. We look forward to celebrating with you!`
          : `Thank you for letting us know, ${name}. We will keep your warm thoughts in our prayers.`;
    }

    if (thankyouMessenger) thankyouMessenger.href = CONFIG.facebookUrl;
    updateRetryButton(nextCount);

    if (channel === "messenger") {
      const formatted = formatRSVPText(name, attending, message);
      const copied = await copyTextToClipboard(formatted);
      if (copyToast) {
        copyToast.textContent = copied
          ? "RSVP copied to clipboard! Tap Message on Facebook, paste, and send."
          : "Facebook opened — tap Message on the profile to send your RSVP.";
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
          if (sent && activeInviteToken) {
            serverInviteResponded = { name, status: attending, message };
            updateRetryButton(nextCount);
            await loadSharedWishes();
          }
        } else if (CONFIG.rsvpMode === "web3forms" && CONFIG.web3formsKey) {
          const res = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: CONFIG.web3formsKey,
              subject: `Christening RSVP for ${CONFIG.babyShortName} - ${name}`,
              from_name: name,
              name,
              attending: attending === "yes" ? "Joyfully Accepts" : "Regretfully Declines",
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
              _subject: `Christening RSVP for ${CONFIG.babyShortName} - ${name}`,
              name,
              attending: attending === "yes" ? "Joyfully Accepts" : "Regretfully Declines",
              guests: "1",
              message: message || "(No message)",
            }),
          });
          sent = res.ok;
        }

        if (sent && copyToast) {
          copyToast.textContent = isEditingPersonal
            ? "Your RSVP changes have been saved!"
            : "Your RSVP has been sent directly to the parents' Gmail!";
          copyToast.hidden = false;
        } else if (copyToast) {
          copyToast.textContent = "RSVP saved! You can also tap Message on Facebook below if needed.";
          copyToast.hidden = false;
        }
      } catch {
        if (copyToast) {
          copyToast.textContent = "RSVP saved! (Auto-email requires an internet connection.)";
          copyToast.hidden = false;
        }
      }
    }

    isSubmitting = false;
    if (gmailBtn) {
      gmailBtn.disabled = false;
      gmailBtn.textContent = activeInviteToken && serverInviteResponded
        ? "Save RSVP Changes"
        : "Confirm RSVP (Auto-Email)";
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
    const isEditingPersonal = Boolean(activeInviteToken && serverInviteResponded);
    if (!isEditingPersonal && MAX_SUBMISSIONS > 0 && getLockState().count >= MAX_SUBMISSIONS) return;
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
   GSAP ScrollTrigger Parallax (Native Scrolling)
   ========================================================================== */
function initSmoothScrollAndGSAP() {
  if (prefersReducedMotion()) return;

  const hasGsap = typeof window.gsap !== "undefined";
  const hasScrollTrigger = hasGsap && typeof window.ScrollTrigger !== "undefined";
  if (!hasScrollTrigger) return;

  window.gsap.registerPlugin(window.ScrollTrigger);

  const heroCrest = document.querySelector(".botanical-crest");
  const heroSection = document.getElementById("hero");
  if (heroCrest && heroSection) {
    window.gsap.to(heroCrest, {
      y: -26,
      ease: "none",
      scrollTrigger: {
        trigger: heroSection,
        start: "top top",
        end: "bottom top",
        scrub: true,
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
