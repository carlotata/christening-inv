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
  // Set to 0 for unlimited testing; set to 3 before launching to guests
  maxSubmissionsPerDevice: 3,
  web3formsKey: "61d17261-10c9-4873-8fb4-d13315465891",

  babyFullName: "Avira Venize Sayon",
  babyShortName: "Avira Venize",
  parentsNames: "Prince Rayvin & Floressa",
  rsvpEmail: "carlotaviso040@gmail.com",
  facebookUrl: "https://www.facebook.com/tooth.less.380743",
  rsvpDeadlineISO: "2026-12-20",
  rsvpDeadlineText: "Kindly respond on or before December 20, 2026",
  hashtag: "#AviraVenizesBlessedDay",

  // Local date/time for live countdown (YYYY-MM-DDTHH:MM:SS)
  eventDateISO: "2026-12-20T08:00:00",
  eventDateDisplay: "Sunday, December 20, 2026 · 8:00 AM",
  envelopeDateDisplay: "December 20, 2026",
  heroVenueSummary: "Our Lady of Consolation Parish · Bato, Samboan",

  welcomeMessage:
    "With grateful hearts, we joyfully invite you to witness and bless the baptism of our precious daughter, Avira Venize. Your love, prayers, and presence as we dedicate her life to faith, grace, and kindness mean the world to our family.",
  scripture: {
    text: '"The Lord bless you and keep you; the Lord make his face shine upon you and be gracious to you."',
    reference: "Numbers 6:24–25",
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
      "Shaina Serencio",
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

  // Set `image: "assets/photo1.jpg"` to use real baby photos; leave empty "" for pastel keepsake art
  gallery: [
    {
      title: "First Breath",
      caption: "Welcoming our little miracle into the world",
      image: "",
      bg: "linear-gradient(135deg, #F4EDE1 0%, #E9EFF4 100%)",
      accent: "#435D73",
      motif: "dove",
    },
    {
      title: "Tiny Hands",
      caption: "Holding onto love from day one",
      image: "",
      bg: "linear-gradient(135deg, #E8EFE7 0%, #FBF7F0 100%)",
      accent: "#4A614B",
      motif: "olive",
    },
    {
      title: "Morning Sunbeams",
      caption: "Quiet lullabies and golden afternoons",
      image: "",
      bg: "linear-gradient(135deg, #F7EFE0 0%, #F4EDE1 100%)",
      accent: "#8C6B2D",
      motif: "sun",
    },
    {
      title: "Sweet Slumber",
      caption: "Dreaming softly wrapped in grace",
      image: "",
      bg: "linear-gradient(135deg, #E9EFF4 0%, #E8EFE7 100%)",
      accent: "#435D73",
      motif: "moon",
    },
    {
      title: "First Giggle",
      caption: "Brightening every corner of our home",
      image: "",
      bg: "linear-gradient(135deg, #FBF7F0 0%, #F7EFE0 100%)",
      accent: "#8C6B2D",
      motif: "sparkle",
    },
    {
      title: "Baptism Gown",
      caption: "Heirloom lace ready for her blessed day",
      image: "",
      bg: "linear-gradient(135deg, #E8EFE7 0%, #E9EFF4 100%)",
      accent: "#4A614B",
      motif: "cross",
    },
  ],

  initialWishes: [],
};
