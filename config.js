/* ==========================================================================
   Christening Invitation Boilerplate — Client Configuration
   Edit ONLY this file (and drop photos/music in assets/) for each new client.
   ========================================================================== */

window.CONFIG = {
  // Theme preset: "sage-gold" (neutral) | "blush-cream" (girl) | "baby-blue" (boy)
  theme: "sage-gold",

  // RSVP delivery mode:
  // "resend"         -> Sends custom pastel HTML email via /api/rsvp (Vercel + Resend env vars)
  // "web3forms"      -> Emails rsvpEmail automatically via web3forms.com (works on localhost & live)
  // "formsubmit"     -> Emails rsvpEmail automatically via formsubmit.co (live domain only)
  // "facebook-gmail" -> Copies RSVP & opens Facebook profile, plus pre-filled Gmail mailto
  rsvpMode: "resend",
  // Set to 0 for unlimited testing; set to 3 before launching to guests
  maxSubmissionsPerDevice: 0,
  web3formsKey: "61d17261-10c9-4873-8fb4-d13315465891",

  babyFullName: "Sofia Isabelle Reyes",
  babyShortName: "Sofia Isabelle",
  parentsNames: "Marco & Elena Reyes",
  rsvpEmail: "carlotaviso040@gmail.com",
  facebookUrl: "https://www.facebook.com/tooth.less.380743",
  rsvpDeadlineISO: "2027-01-31",
  rsvpDeadlineText: "Kindly respond on or before January 31, 2027",
  hashtag: "#SofiasBlessedDay",

  // Local date/time for live countdown (YYYY-MM-DDTHH:MM:SS)
  eventDateISO: "2027-02-14T10:00:00",
  eventDateDisplay: "Sunday, February 14, 2027 · 10:00 AM",
  envelopeDateDisplay: "February 14, 2027",
  heroVenueSummary: "St. Therese Parish & The Garden Pavilion",

  welcomeMessage:
    "With grateful hearts, we joyfully invite you to witness and bless the baptism of our precious daughter, Sofia Isabelle. Your love, prayers, and presence as we dedicate her life to faith, grace, and kindness mean the world to our family.",
  scripture: {
    text: '"The Lord bless you and keep you; the Lord make his face shine upon you and be gracious to you."',
    reference: "Numbers 6:24–25",
  },

  events: [
    {
      id: "ceremony",
      type: "Sacred Ceremony",
      venue: "St. Therese Parish",
      timeLabel: "10:00 AM – 11:15 AM",
      startISO: "2027-02-14T10:00:00",
      endISO: "2027-02-14T11:15:00",
      address: "128 Sanctuary Ave., Villamor Park, Metro Manila",
      notes: "Please arrive 15 minutes early for the candle and blessing assembly.",
      mapsQuery: "St. Therese Parish Villamor",
    },
    {
      id: "reception",
      type: "Luncheon Reception",
      venue: "The Garden Pavilion",
      timeLabel: "12:00 NN – 3:30 PM",
      startISO: "2027-02-14T12:00:00",
      endISO: "2027-02-14T15:30:00",
      address: "45 Olive Grove Lane, Botanical Courtyard",
      notes: "Followed by warm fellowship, family portraits, and cake cutting.",
      mapsQuery: "Garden Pavilion Botanical Courtyard",
    },
  ],

  godparents: {
    ninongs: [
      "Mr. Gabriel Santos",
      "Mr. Rafael Mendoza",
      "Dr. Mateo Villanueva",
      "Engr. Lucas Tan",
      "Mr. Nathan Cruz",
      "Mr. Daniel Bautista",
    ],
    ninangs: [
      "Ms. Clarissa Navarro",
      "Mrs. Camille Lim",
      "Atty. Bianca Aquino",
      "Ms. Patricia Soriano",
      "Mrs. Andrea Lim-Go",
      "Ms. Hannah Del Rosario",
    ],
  },

  dressCode: {
    title: "Garden Semi-Formal / Sunday Best",
    description:
      "We kindly encourage guests to dress in soft pastel hues, light linens, or breathable Sunday attire suited for a morning church service and garden luncheon.",
    swatches: [
      { name: "Cream", hex: "#FBF7F0" },
      { name: "Sage", hex: "#8FA38F" },
      { name: "Dusty Blue", hex: "#7C96AB" },
      { name: "Champagne", hex: "#C5A059" },
    ],
  },

  giftNote: {
    title: "Your Presence is Our Greatest Blessing",
    description:
      "Having you gather to pray over Sofia Isabelle is the dearest gift we could ask for. Should you wish to honor her with a token, keepsake children's books, heirloom mementos, or a contribution toward her future education fund are warmly appreciated.",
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

  initialWishes: [
    {
      name: "Ninang Clarissa",
      attending: "yes",
      message: "May God's gentle grace guide Sofia Isabelle every step of her life. Counting down the days!",
    },
    {
      name: "Lolo & Lola Reyes",
      attending: "yes",
      message: "Our hearts are overflowing with joy for our darling granddaughter's dedication.",
    },
  ],
};
