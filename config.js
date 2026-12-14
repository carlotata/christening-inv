/* ==========================================================================
   Christening Invitation Boilerplate — Client Configuration
   Edit ONLY this file (and drop photos/music in assets/) for each new client.
   ========================================================================== */

window.CONFIG = {
  // Optional background music path (e.g., "assets/music.mp3"); leave "" to hide music toggle with zero 404s
  musicUrl: "",

  // Theme preset: "sage-gold" (neutral) | "blush-cream" (girl) | "baby-blue" (boy)
  theme: "sage-gold",

  // RSVP delivery mode:
  // "resend"         -> Sends custom pastel HTML email via /api/rsvp (Vercel + Resend env vars)
  // "web3forms"      -> Emails rsvpEmail automatically via web3forms.com (works on localhost & live)
  // "formsubmit"     -> Emails rsvpEmail automatically via formsubmit.co (live domain only)
  // "facebook-gmail" -> Copies RSVP & opens Facebook profile, plus pre-filled Gmail mailto
  rsvpMode: "resend",
  // Set to true so only guests with a valid personal ?t= link can submit an RSVP
  requirePersonalInvite: true,
  // Set to 0 for unlimited testing; set to 2 before launching to guests (1 initial RSVP + 1 final edit)
  maxSubmissionsPerDevice: 2,
  web3formsKey: "61d17261-10c9-4873-8fb4-d13315465891",

  babyFullName: "Avira Venize Sayon",
  babyShortName: "Avira Venize",
  parentsNames: "Prince Rayvin & Floressa",
  rsvpEmail: "carlotaviso040@gmail.com",
  facebookUrl: "https://www.facebook.com/tooth.less.380743",
  rsvpDeadlineISO: "2026-12-20",
  rsvpDeadlineText: "Please let us know on or before December 20, 2026",
  hashtag: "#AviraVenizesBlessedDay",

  // Local date/time for live countdown (YYYY-MM-DDTHH:MM:SS)
  eventDateISO: "2026-12-20T08:00:00",
  eventDateDisplay: "Sunday, December 20, 2026 · 8:00 AM",
  envelopeDateDisplay: "December 20, 2026",
  heroVenueSummary: "Our Lady of Consolation Parish · Bato, Samboan",

  welcomeMessage:
    "With grateful hearts, we joyfully invite you to witness and bless the baptism of our precious daughter, Avira Venize. Your love, prayers, and presence as we dedicate her life to faith, grace, and kindness mean the world to our family.",
  scripture: {
    text: '"Every good and perfect gift is from above, coming down from the Father of the heavenly lights."',
    reference: "James 1:17",
  },

  events: [
    {
      id: "ceremony",
      type: "Sacred Ceremony",
      venue: "Our Lady of Consolation Parish",
      timeLabel: "8:00 AM",
      startISO: "2026-12-20T08:00:00",
      endISO: "2026-12-20T09:30:00",
      address: "Bato, Samboan, Cebu",
      notes: "Please arrive 15 minutes early for the candle and blessing assembly.",
      mapsQuery: "Our Lady of Consolation Parish Bato Samboan Cebu",
      mapEmbedUrl:
        "https://www.google.com/maps?q=Our+Lady+of+Consolation+Parish,+Bato,+Samboan,+Cebu&ll=9.4638557,123.3001781&z=16&output=embed",
      mapsUrl:
        "https://www.google.com/maps/place/Our+Lady+of+Consolation+Parish+-+Bato,+Samboan/@9.4638644,123.2975988,981m/data=!3m1!1e3!4m10!1m2!2m1!1sbato+samboan+google+map+church!3m6!1s0x33ab771eec4b03af:0x7753039ffd6a7564!8m2!3d9.4638557!4d123.3001781!15sCh5iYXRvIHNhbWJvYW4gZ29vZ2xlIG1hcCBjaHVyY2giA4gBAZIBD2NhdGhvbGljX2NodXJjaOABAA!16s%2Fg%2F11c37hs306?entry=ttu&g_ep=EgoyMDI2MTIwOS4wIKXMDSoASAFQAw%3D%3D",
    },
  ],

  godparents: {
    ninongs: [
      "James Arias",
      "Rey “Bugoy” Arboladora",
      "Vince Tura",
      "Dan Pepito",
      "Yasil",
      "Jhun Ryan",
      "Joseph “Tatang” Aguilar",
      "Kent Lirazan",
      "Lou Rafael Tano",
      "Carl “Pogi” Aviso",
      "Mark Garette Gadayan",
      "Wilbert Miramon",
      "Sean Andrade",
      "James Ernest Miral",
    ],
    ninangs: [
      "Mesil Marcellones",
      "Julie Ann Managaytay",
      "Elmera Delos Reyes",
      "Lhotte Binondo",
      "Cherry Acabal",
      "Shayne Mae Estorco",
      "Wensly Desales",
      "Shaina Serencio",
    ],
  },

  dressCode: {
    title: "Formal Attire",
    description:
      "We kindly encourage guests to wear formal attire in any color of their choice — no specific color dress code is required.",
    swatches: [],
  },

  giftNote: {
    title: "Your Presence is Our Greatest Blessing",
    description:
      "Having you gather to pray over Avira Venize is the dearest gift we could ask for. Should you wish to honor her with a token, keepsake children's books, heirloom mementos, or a contribution toward her future education fund are warmly appreciated.",
  },

  // Polaroid Wind Deal keepsake deck (supports photos & type: "video")
  gallery: [
    {
      title: "Little Angel",
      caption: "Peaceful slumber in her cozy bear knit",
      image: "assets/avira-1-little-angel.jpg",
      objectPosition: "center 28%",
      bg: "#F3F0E8",
      accent: "#8C6B2D",
      motif: "dove",
    },
    {
      type: "video",
      title: "Sweetest Giggles",
      caption: "Avira's happy coos and bright little smiles",
      video: "assets/avira-giggle.mp4",
      poster: "assets/avira-giggle-poster.jpg",
      image: "",
      bg: "#1E1C1A",
      accent: "#8C6B2D",
      motif: "sparkle",
    },
    {
      title: "Lavender Princess",
      caption: "Soft smiles with her favorite bunny",
      image: "assets/avira-2-lavender-princess.jpg",
      objectPosition: "center 20%",
      bg: "#F3F0E8",
      accent: "#435D73",
      motif: "olive",
    },
    {
      title: "Cozy in Pink",
      caption: "Tiny lavender blooms and bright eyes",
      image: "assets/avira-5-pink-onesie.jpg",
      objectPosition: "center 25%",
      bg: "#F3F0E8",
      accent: "#8C6B2D",
      motif: "sparkle",
    },
    {
      title: "Golden Sunshine",
      caption: "Brightening every corner of our home",
      image: "assets/avira-3-golden-sunshine.jpg",
      objectPosition: "center 20%",
      bg: "#F3F0E8",
      accent: "#8C6B2D",
      motif: "sun",
    },
    {
      title: "Little Bear Cub",
      caption: "Snuggled up in her fluffy white hood",
      image: "assets/avira-6-bear-hoodie.jpg",
      objectPosition: "center 28%",
      bg: "#F3F0E8",
      accent: "#435D73",
      motif: "dove",
    },
    {
      type: "video",
      title: "Happy Moments",
      caption: "Playful giggles and curious little hands",
      video: "assets/avira-happy-clip.mp4",
      poster: "assets/avira-happy-clip-poster.jpg",
      image: "",
      bg: "#1E1C1A",
      accent: "#4A614B",
      motif: "sparkle",
    },
    {
      title: "Curious Eyes",
      caption: "Exploring the world during tummy time",
      image: "assets/avira-7-tummy-time.jpg",
      objectPosition: "center 30%",
      bg: "#F3F0E8",
      accent: "#4A614B",
      motif: "olive",
    },
    {
      title: "Our Precious Avira",
      caption: "Wrapped in lavender, pearls, and love",
      image: "assets/avira-4-avira-venize.jpg",
      objectPosition: "center 22%",
      bg: "#F3F0E8",
      accent: "#4A614B",
      motif: "cross",
    },
    {
      title: "Sweet Dreams",
      caption: "Dreaming softly with tiny hands raised",
      image: "assets/avira-8-sweet-dreams.jpg",
      objectPosition: "center 32%",
      bg: "#F3F0E8",
      accent: "#8C6B2D",
      motif: "moon",
    },
  ],

  initialWishes: [],
};
