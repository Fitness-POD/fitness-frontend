const DEMO_ID_PREFIX = "demo-trainer-";

export const DEMO_TRAINER_CATEGORIES = [
  {
    id: "strength",
    label: "Strength & Hypertrophy",
    description: "Build muscle, power & PRs",
    icon: "dumbbell",
    color: "linear-gradient(135deg, #ef4444, #f97316)",
  },
  {
    id: "fat_loss",
    label: "Fat Loss & Recomp",
    description: "Sustainable body transformation",
    icon: "zap",
    color: "linear-gradient(135deg, #22c55e, #06b6d4)",
  },
  {
    id: "athlete",
    label: "Athlete Performance",
    description: "Speed, agility & sport-specific",
    icon: "trophy",
    color: "linear-gradient(135deg, #6366f1, #a855f7)",
  },
  {
    id: "online",
    label: "Online Coaching",
    description: "Train anywhere with daily check-ins",
    icon: "sparkles",
    color: "linear-gradient(135deg, #ec4899, #f97316)",
  },
  {
    id: "women",
    label: "Women's Fitness",
    description: "PCOS, prenatal & strength for women",
    icon: "heart",
    color: "linear-gradient(135deg, #f472b6, #a855f7)",
  },
];

export const DEMO_BOOKING_MODELS = [
  { id: "per_session", label: "Pay per session" },
  { id: "monthly", label: "Monthly package" },
  { id: "quarterly", label: "3-month transformation" },
  { id: "annual", label: "Annual coaching" },
];

export const PUNE_MARKETPLACE_STATS = {
  city: "Pune",
  activeCoaches: 128,
  avgRating: 4.8,
  clientRetention: 89,
  transformations: 2400,
  avgResponseMins: 18,
  aiMatchAccuracy: 94,
};

const avatar = (name, bg = "f97316") =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${bg}&color=fff&size=256&bold=true`;

const cover = (seed) =>
  `https://images.unsplash.com/photo-${seed}?auto=format&fit=crop&w=800&q=80`;

const pricing = (plans) =>
  plans.map((p) => ({
    currency: "INR",
    durationMinutes: 60,
    ...p,
  }));

const availability = (slots) =>
  slots.map((s) => ({ capacity: 2, ...s }));

const DEMO_TRAINERS = [
  {
    _id: `${DEMO_ID_PREFIX}mayur-kamble`,
    name: "Mayur Kamble",
    headline: "Elite strength coach · Koregaon Park & Kalyani Nagar",
    city: "Pune",
    localities: ["Koregaon Park", "Kalyani Nagar", "Camp"],
    categories: ["strength", "athlete"],
    categoryLabels: ["Strength", "Athlete Performance", "Powerlifting"],
    rating: 4.9,
    reviewCount: 186,
    yearsOfExperience: 9,
    clientsCoached: 420,
    minPrice: 1499,
    isFeatured: true,
    isOnline: true,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 97,
    retentionRate: 92,
    avgTransformWeeks: 10,
    responseTimeMins: 12,
    successRate: 94,
    languages: ["English", "Hindi", "Marathi"],
    avatarUrl: avatar("Mayur Kamble", "ea580c"),
    coverImageUrl: cover("1534438327276-14e5300c3a48"),
    bio: "Mayur Kamble is one of Pune's most sought-after strength coaches, known for building competition-ready physiques and injury-free progressions. Former state-level powerlifter with 420+ client transformations across Koregaon Park, Kalyani Nagar, and Camp. FitVerse AI syncs your workout logs with Mayur's programming — he adjusts volume and recovery in real time based on your Command Center data.",
    pricing: pricing([
      { model: "per_session", price: 1499, description: "Single 60-min strength session", sessionsIncluded: 1 },
      { model: "monthly", price: 8999, description: "8 sessions + weekly check-in", sessionsIncluded: 8 },
      { model: "quarterly", price: 24999, description: "Full 12-week hypertrophy block", sessionsIncluded: 24 },
    ]),
    certifications: [
      { name: "NSCA Certified Strength & Conditioning Specialist", issuingBody: "NSCA", year: 2019 },
      { name: "Precision Nutrition Level 1", issuingBody: "Precision Nutrition", year: 2021 },
      { name: "Sports Injury Prevention", issuingBody: "ISSA", year: 2020 },
    ],
    availability: availability([
      { dayOfWeek: 1, startTime: "06:00", endTime: "10:00" },
      { dayOfWeek: 1, startTime: "17:00", endTime: "21:00" },
      { dayOfWeek: 3, startTime: "06:00", endTime: "10:00" },
      { dayOfWeek: 5, startTime: "17:00", endTime: "21:00" },
      { dayOfWeek: 6, startTime: "07:00", endTime: "12:00" },
    ]),
    transformationGallery: [
      {
        clientName: "Rahul S.",
        durationWeeks: 12,
        headline: "−14 kg fat · +6 kg lean mass",
        description: "Desk job to stage-ready physique in 12 weeks with AI-adjusted deload weeks.",
      },
      {
        clientName: "Neha M.",
        durationWeeks: 16,
        headline: "First powerlifting meet · 180 kg deadlift",
        description: "Zero lifting background to competitive total in 4 months.",
      },
    ],
  },
  {
    _id: `${DEMO_ID_PREFIX}priya-deshmukh`,
    name: "Priya Deshmukh",
    headline: "Fat loss specialist · Baner & Balewadi",
    city: "Pune",
    localities: ["Baner", "Balewadi", "Sus Road"],
    categories: ["fat_loss", "women"],
    categoryLabels: ["Fat Loss", "Metabolic Reset", "Women's Fitness"],
    rating: 4.8,
    reviewCount: 142,
    yearsOfExperience: 7,
    clientsCoached: 310,
    minPrice: 999,
    isFeatured: true,
    isOnline: true,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 95,
    retentionRate: 90,
    avgTransformWeeks: 8,
    responseTimeMins: 15,
    successRate: 91,
    languages: ["English", "Hindi", "Marathi"],
    avatarUrl: avatar("Priya Deshmukh", "db2777"),
    coverImageUrl: cover("1571019614242-c6c2dee763be"),
    bio: "Priya combines habit science with macro-aligned meal planning inside FitVerse. Her clients in Baner and Balewadi average 6–8 kg fat loss in the first 10 weeks without crash diets. She integrates Swiggy diet-order suggestions and daily activity rings from your Command Center.",
    pricing: pricing([
      { model: "per_session", price: 999, description: "Assessment + workout session", sessionsIncluded: 1 },
      { model: "monthly", price: 6499, description: "12 sessions + diet sync", sessionsIncluded: 12 },
      { model: "quarterly", price: 17999, description: "90-day recomposition program", sessionsIncluded: 28 },
    ]),
    certifications: [
      { name: "ACE Certified Personal Trainer", issuingBody: "ACE", year: 2018 },
      { name: "Nutrition Coach Certification", issuingBody: "NASM", year: 2020 },
    ],
    availability: availability([
      { dayOfWeek: 2, startTime: "07:00", endTime: "11:00" },
      { dayOfWeek: 4, startTime: "07:00", endTime: "11:00" },
      { dayOfWeek: 6, startTime: "08:00", endTime: "13:00" },
    ]),
    transformationGallery: [
      {
        clientName: "Ankita P.",
        durationWeeks: 10,
        headline: "−8.5 kg · PCOS-friendly plan",
        description: "Sustainable fat loss with zero yo-yo rebound over 6 months post-program.",
      },
    ],
  },
  {
    _id: `${DEMO_ID_PREFIX}rohan-patil`,
    name: "Rohan Patil",
    headline: "Sports performance · Hinjawadi IT corridor",
    city: "Pune",
    localities: ["Hinjawadi", "Wakad", "Pimple Saudagar"],
    categories: ["athlete", "strength"],
    categoryLabels: ["Athlete Performance", "Agility", "Corporate Wellness"],
    rating: 4.7,
    reviewCount: 98,
    yearsOfExperience: 6,
    clientsCoached: 185,
    minPrice: 1299,
    isFeatured: true,
    isOnline: true,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 93,
    retentionRate: 87,
    avgTransformWeeks: 6,
    responseTimeMins: 20,
    successRate: 88,
    languages: ["English", "Hindi"],
    avatarUrl: avatar("Rohan Patil", "2563eb"),
    coverImageUrl: cover("1517836357463-d25dfeac3438"),
    bio: "Rohan trains IT professionals and weekend athletes across Hinjawadi with sport-specific conditioning. FitVerse recovery scores auto-adjust sprint volume — perfect for cricket, football, and marathon prep without overtraining.",
    pricing: pricing([
      { model: "per_session", price: 1299, description: "Performance assessment session", sessionsIncluded: 1 },
      { model: "monthly", price: 7999, description: "10 sessions + mobility plan", sessionsIncluded: 10 },
    ]),
    certifications: [
      { name: "CSCS", issuingBody: "NSCA", year: 2020 },
      { name: "FMS Level 2", issuingBody: "Functional Movement Systems", year: 2021 },
    ],
    availability: availability([
      { dayOfWeek: 1, startTime: "18:00", endTime: "21:00" },
      { dayOfWeek: 3, startTime: "18:00", endTime: "21:00" },
      { dayOfWeek: 5, startTime: "06:30", endTime: "09:00" },
    ]),
    transformationGallery: [],
  },
  {
    _id: `${DEMO_ID_PREFIX}ananya-sharma`,
    name: "Ananya Sharma",
    headline: "Women's strength · Aundh & Pashan",
    city: "Pune",
    localities: ["Aundh", "Pashan", "Bavdhan"],
    categories: ["women", "strength"],
    categoryLabels: ["Women's Fitness", "Prenatal", "Strength"],
    rating: 4.9,
    reviewCount: 76,
    yearsOfExperience: 5,
    clientsCoached: 140,
    minPrice: 1199,
    isFeatured: false,
    isOnline: true,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 96,
    retentionRate: 93,
    avgTransformWeeks: 12,
    responseTimeMins: 10,
    successRate: 92,
    languages: ["English", "Hindi"],
    avatarUrl: avatar("Ananya Sharma", "9333ea"),
    coverImageUrl: cover("1518611012116-696072aa579a"),
    bio: "Ananya specializes in strength training for women — from beginners to postpartum return-to-training. Her programs integrate FitVerse habit streaks and mood tracking for holistic adherence.",
    pricing: pricing([
      { model: "per_session", price: 1199, description: "Women's strength intro", sessionsIncluded: 1 },
      { model: "monthly", price: 7499, description: "8 sessions + form video review", sessionsIncluded: 8 },
    ]),
    certifications: [
      { name: "Pre/Postnatal Exercise Specialist", issuingBody: "ACE", year: 2022 },
    ],
    availability: availability([
      { dayOfWeek: 2, startTime: "09:00", endTime: "13:00" },
      { dayOfWeek: 4, startTime: "09:00", endTime: "13:00" },
    ]),
    transformationGallery: [],
  },
  {
    _id: `${DEMO_ID_PREFIX}vikram-joshi`,
    name: "Vikram Joshi",
    headline: "100% online · Pan-Pune transformations",
    city: "Pune",
    localities: ["Online — all Pune zones"],
    categories: ["online", "fat_loss"],
    categoryLabels: ["Online Coaching", "Accountability", "Fat Loss"],
    rating: 4.6,
    reviewCount: 210,
    yearsOfExperience: 8,
    clientsCoached: 520,
    minPrice: 4999,
    isFeatured: false,
    isOnline: true,
    isInPerson: false,
    verifiedByFitVerse: true,
    aiMatchScore: 91,
    retentionRate: 85,
    avgTransformWeeks: 14,
    responseTimeMins: 8,
    successRate: 86,
    languages: ["English", "Hindi", "Marathi"],
    avatarUrl: avatar("Vikram Joshi", "0891b2"),
    coverImageUrl: cover("1540497077202-b7dd8f4f5f56"),
    bio: "Vikram runs Pune's highest-volume online coaching practice on FitVerse. Daily WhatsApp check-ins, AI workout adjustments, and weekly video form reviews — no gym commute required.",
    pricing: pricing([
      { model: "monthly", price: 4999, description: "Full online coaching + app sync", sessionsIncluded: 4 },
      { model: "quarterly", price: 12999, description: "12-week remote transformation", sessionsIncluded: 12 },
    ]),
    certifications: [
      { name: "Online Coaching Specialist", issuingBody: "NASM", year: 2019 },
    ],
    availability: availability([
      { dayOfWeek: 1, startTime: "08:00", endTime: "22:00" },
      { dayOfWeek: 3, startTime: "08:00", endTime: "22:00" },
      { dayOfWeek: 5, startTime: "08:00", endTime: "22:00" },
    ]),
    transformationGallery: [],
  },
  {
    _id: `${DEMO_ID_PREFIX}sneha-kulkarni`,
    name: "Sneha Kulkarni",
    headline: "Yoga-strength hybrid · Kothrud & Karve Nagar",
    city: "Pune",
    localities: ["Kothrud", "Karve Nagar", "Erandwane"],
    categories: ["women", "online"],
    categoryLabels: ["Mobility", "Yoga-Strength", "Flexibility"],
    rating: 4.8,
    reviewCount: 64,
    yearsOfExperience: 6,
    clientsCoached: 95,
    minPrice: 899,
    isFeatured: false,
    isOnline: true,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 92,
    retentionRate: 88,
    avgTransformWeeks: 8,
    responseTimeMins: 14,
    successRate: 89,
    languages: ["English", "Marathi", "Hindi"],
    avatarUrl: avatar("Sneha Kulkarni", "059669"),
    coverImageUrl: cover("1506126613408-eca07ce6878b"),
    bio: "Sneha bridges yoga mobility and functional strength for desk workers in Kothrud. Ideal for posture correction and low-back pain prevention — synced with FitVerse activity snapshots.",
    pricing: pricing([
      { model: "per_session", price: 899, description: "Mobility + strength flow", sessionsIncluded: 1 },
      { model: "monthly", price: 5999, description: "10 hybrid sessions", sessionsIncluded: 10 },
    ]),
    certifications: [
      { name: "RYT-500 Yoga Instructor", issuingBody: "Yoga Alliance", year: 2017 },
      { name: "Corrective Exercise Specialist", issuingBody: "NASM", year: 2020 },
    ],
    availability: availability([
      { dayOfWeek: 0, startTime: "07:00", endTime: "10:00" },
      { dayOfWeek: 3, startTime: "17:00", endTime: "20:00" },
    ]),
    transformationGallery: [],
  },
  {
    _id: `${DEMO_ID_PREFIX}aditya-mehra`,
    name: "Aditya Mehra",
    headline: "CrossFit & functional · Viman Nagar",
    city: "Pune",
    localities: ["Viman Nagar", "Kharadi", "Hadapsar"],
    categories: ["strength", "athlete"],
    categoryLabels: ["CrossFit", "Functional Fitness", "HIIT"],
    rating: 4.7,
    reviewCount: 112,
    yearsOfExperience: 7,
    clientsCoached: 230,
    minPrice: 1299,
    isFeatured: false,
    isOnline: false,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 90,
    retentionRate: 84,
    avgTransformWeeks: 7,
    responseTimeMins: 22,
    successRate: 87,
    languages: ["English", "Hindi"],
    avatarUrl: avatar("Aditya Mehra", "dc2626"),
    coverImageUrl: cover("1518611012116-696072aa579a"),
    bio: "Aditya runs high-energy group and 1:1 functional sessions near Phoenix Marketcity. FitVerse PR tracking and heart-rate zones keep WOD intensity in the sweet spot.",
    pricing: pricing([
      { model: "per_session", price: 1299, description: "Functional fitness session", sessionsIncluded: 1 },
      { model: "monthly", price: 8499, description: "12 WOD + strength sessions", sessionsIncluded: 12 },
    ]),
    certifications: [
      { name: "CrossFit Level 2 Trainer", issuingBody: "CrossFit Inc.", year: 2021 },
    ],
    availability: availability([
      { dayOfWeek: 2, startTime: "06:00", endTime: "09:00" },
      { dayOfWeek: 4, startTime: "06:00", endTime: "09:00" },
      { dayOfWeek: 6, startTime: "08:00", endTime: "11:00" },
    ]),
    transformationGallery: [],
  },
  {
    _id: `${DEMO_ID_PREFIX}kiran-more`,
    name: "Dr. Kiran More",
    headline: "Sports nutrition + training · Magarpatta",
    city: "Pune",
    localities: ["Magarpatta", "Hadapsar", "Fursungi"],
    categories: ["athlete", "fat_loss"],
    categoryLabels: ["Sports Nutrition", "Body Recomp", "Lab-Guided Plans"],
    rating: 4.9,
    reviewCount: 54,
    yearsOfExperience: 11,
    clientsCoached: 160,
    minPrice: 1999,
    isFeatured: false,
    isOnline: true,
    isInPerson: true,
    verifiedByFitVerse: true,
    aiMatchScore: 94,
    retentionRate: 91,
    avgTransformWeeks: 11,
    responseTimeMins: 16,
    successRate: 93,
    languages: ["English", "Hindi", "Marathi"],
    avatarUrl: avatar("Kiran More", "7c3aed"),
    coverImageUrl: cover("1490645936777-14a8f4a7369b"),
    bio: "Dr. Kiran combines clinical nutrition with periodized training for executives in Magarpatta. FitVerse macro tools and diet-plan AI feed directly into his weekly programming adjustments.",
    pricing: pricing([
      { model: "per_session", price: 1999, description: "Nutrition consult + training plan", sessionsIncluded: 1 },
      { model: "monthly", price: 11999, description: "4 consults + 8 training sessions", sessionsIncluded: 12 },
      { model: "quarterly", price: 32999, description: "Executive wellness program", sessionsIncluded: 36 },
    ]),
    certifications: [
      { name: "PhD Sports Nutrition", issuingBody: "SPPU", year: 2015 },
      { name: "ISSN Sports Nutrition Specialist", issuingBody: "ISSN", year: 2018 },
    ],
    availability: availability([
      { dayOfWeek: 1, startTime: "10:00", endTime: "14:00" },
      { dayOfWeek: 4, startTime: "10:00", endTime: "14:00" },
    ]),
    transformationGallery: [],
  },
];

const DEMO_REVIEWS = {
  [`${DEMO_ID_PREFIX}mayur-kamble`]: [
    {
      _id: "rev-mk-1",
      clientName: "Rahul S.",
      rating: 5,
      title: "Best coach in Koregaon Park",
      comment: "Mayur's programming synced perfectly with my FitVerse logs. Hit a 180 kg deadlift in 4 months — never thought possible at 38.",
      transformation: "−14 kg fat, +6 kg muscle in 12 weeks",
      isVerified: true,
      createdAt: "2026-03-15T10:00:00.000Z",
    },
    {
      _id: "rev-mk-2",
      clientName: "Siddharth K.",
      rating: 5,
      title: "AI + human coaching is the future",
      comment: "When FitVerse flagged overtraining, Mayur adjusted my week before I even felt it. Retention speaks for itself.",
      isVerified: true,
      createdAt: "2026-02-02T10:00:00.000Z",
    },
    {
      _id: "rev-mk-3",
      clientName: "Neha M.",
      rating: 5,
      title: "From zero to powerlifting platform",
      comment: "Structured, patient, and data-driven. The quarterly plan was worth every rupee.",
      transformation: "First meet · 180 kg deadlift",
      isVerified: true,
      createdAt: "2026-01-10T10:00:00.000Z",
    },
  ],
  [`${DEMO_ID_PREFIX}priya-deshmukh`]: [
    {
      _id: "rev-pd-1",
      clientName: "Ankita P.",
      rating: 5,
      title: "Finally a plan that stuck",
      comment: "PCOS-friendly macros integrated with Swiggy suggestions — lost 8.5 kg without feeling deprived.",
      isVerified: true,
      createdAt: "2026-04-01T10:00:00.000Z",
    },
  ],
  [`${DEMO_ID_PREFIX}rohan-patil`]: [
    {
      _id: "rev-rp-1",
      clientName: "Vivek T.",
      rating: 5,
      title: "Perfect for Hinjawadi schedules",
      comment: "Early morning slots before WFH. Recovery-aware sprint work improved my 10K by 4 minutes.",
      isVerified: true,
      createdAt: "2026-03-20T10:00:00.000Z",
    },
  ],
};

export const isDemoTrainerId = (id) => String(id || "").startsWith(DEMO_ID_PREFIX);

export const getDemoTrainerById = (id) =>
  DEMO_TRAINERS.find((t) => t._id === id) || null;

export const getDemoTrainerReviews = (id) => DEMO_REVIEWS[id] || [];

export const mergeTrainersWithDemo = (apiTrainers = []) => {
  const apiIds = new Set((apiTrainers || []).map((t) => t._id));
  const demos = DEMO_TRAINERS.filter((t) => !apiIds.has(t._id));
  return [...demos, ...(apiTrainers || [])];
};

const sortTrainers = (list, sort) => {
  const copy = [...list];
  switch (sort) {
    case "price_low":
      return copy.sort((a, b) => (a.minPrice || 0) - (b.minPrice || 0));
    case "price_high":
      return copy.sort((a, b) => (b.minPrice || 0) - (a.minPrice || 0));
    case "experience":
      return copy.sort((a, b) => (b.yearsOfExperience || 0) - (a.yearsOfExperience || 0));
    case "rating":
    default:
      return copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  }
};

export const filterDemoTrainers = (trainers, filters = {}) => {
  const q = String(filters.search || "").toLowerCase().trim();
  let list = trainers.filter((t) => {
    if (filters.category && !(t.categories || []).includes(filters.category)) return false;
    if (filters.bookingModel && !(t.pricing || []).some((p) => p.model === filters.bookingModel)) {
      return false;
    }
    if (filters.mode === "online" && !t.isOnline) return false;
    if (filters.mode === "in_person" && !t.isInPerson) return false;
    if (!q) return true;
    const haystack = [
      t.name,
      t.headline,
      t.city,
      ...(t.localities || []),
      ...(t.categoryLabels || []),
      ...(t.languages || []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
  return sortTrainers(list, filters.sort);
};
