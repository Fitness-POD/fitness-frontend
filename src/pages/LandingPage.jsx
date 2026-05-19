import { useEffect, useState } from "react";
import FitVerseLogo from "../components/FitVerseLogo.jsx";
import "./LandingPage.css";

/* =========================================================
   FitVerse AI — Premium AI Fitness Ecosystem Landing Page
   9 Frames: Navbar · Hero · Command Center · Services ·
   Trainers · AI Coach · Testimonials · Blogs · Mobile · Footer
   ========================================================= */

/* Cinematic image library — Unsplash + portrait avatars */
const IMG = {
  hero:           "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&w=1920&q=80",
  heroFallback:   "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=80",
  commandBg:      "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1920&q=70",
  servicesBg:     "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1920&q=60",
  aiCoachBg:      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1920&q=60",
  testimonialBg:  "https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1920&q=60",
  mobileBg:       "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1920&q=70",
  footerBg:       "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1920&q=60",

  serviceTrainer: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80",
  servicePhysio:  "https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&w=1200&q=80",
  serviceYoga:    "https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=1200&q=80",

  trainer1:       "https://randomuser.me/api/portraits/men/32.jpg",
  trainer2:       "https://randomuser.me/api/portraits/women/44.jpg",
  trainer3:       "https://randomuser.me/api/portraits/men/68.jpg",
  trainer4:       "https://randomuser.me/api/portraits/women/65.jpg",

  test1:          "https://randomuser.me/api/portraits/men/23.jpg",
  test2:          "https://randomuser.me/api/portraits/women/68.jpg",
  test3:          "https://randomuser.me/api/portraits/men/52.jpg",

  blog1:          "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1200&q=80",
  blog2:          "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
  blog3:          "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80",
};

const NAV_LINKS = [
  { id: "home", label: "Home" },
  { id: "fitness", label: "Fitness" },
  { id: "nutrition", label: "Nutrition" },
  { id: "services", label: "Services" },
  { id: "ai-coach", label: "AI Coach" },
  { id: "trainers", label: "Trainers" },
  { id: "pricing", label: "Pricing" },
];

const HERO_STATS = [
  { label: "Calories", value: "540", unit: "kcal", pct: 72, hue: "#FF6B6B" },
  { label: "Protein", value: "120", unit: "g", pct: 84, hue: "#7CFF6B" },
  { label: "Sleep", value: "82", unit: "/100", pct: 82, hue: "#4DA6FF" },
  { label: "Hydration", value: "3.2", unit: "L", pct: 64, hue: "#00F2FE" },
  { label: "Heart", value: "62", unit: "bpm", pct: 55, hue: "#F093FB" },
  { label: "Recovery", value: "91", unit: "%", pct: 91, hue: "#7CFF6B" },
];

const DAILY_STRIP = [
  { icon: "🔥", value: "8", label: "Day Streak", accent: "linear-gradient(135deg,#ff6b6b,#ff8e53)" },
  { icon: "💪", value: "540", label: "kcal Burned", accent: "linear-gradient(135deg,#f5576c,#f093fb)" },
  { icon: "🥩", value: "120g", label: "Protein", accent: "linear-gradient(135deg,#fa709a,#fee140)" },
  { icon: "💧", value: "3.2L", label: "Water", accent: "linear-gradient(135deg,#4facfe,#00f2fe)" },
  { icon: "😴", value: "82", label: "Sleep Score", accent: "linear-gradient(135deg,#5ee7df,#b490ca)" },
  { icon: "❤️", value: "91%", label: "Recovery", accent: "linear-gradient(135deg,#43e97b,#38f9d7)" },
];

const SERVICES = [
  {
    id: "trainers",
    eyebrow: "01 / Coaching",
    title: "Personal Trainers",
    desc: "Certified elite coaches. Monthly plans, transformation programs, live 1-on-1 video consultations.",
    bullets: ["Certified Trainers", "Monthly Coaching", "Transformation Plans", "Video Calls"],
    price: "From ₹1,499 / mo",
    cta: "Book Session",
    gradient: "linear-gradient(135deg,#a855f7 0%,#4DA6FF 50%,#7CFF6B 100%)",
    cover: IMG.serviceTrainer,
    icon: (
      <svg viewBox="0 0 48 48" fill="none">
        <path d="M14 12v24M10 14v20M34 12v24M38 14v20M10 24h28" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "physio",
    eyebrow: "02 / Recovery",
    title: "Physiotherapy",
    desc: "Rehab, injury recovery, posture correction, and home-visit physio sessions tailored to you.",
    bullets: ["Rehab Sessions", "Injury Recovery", "Posture Correction", "Home Visits"],
    price: "From ₹899 / session",
    cta: "Book Physio",
    gradient: "linear-gradient(135deg,#4DA6FF 0%,#00F2FE 50%,#7CFF6B 100%)",
    cover: IMG.servicePhysio,
    icon: (
      <svg viewBox="0 0 48 48" fill="none">
        <path d="M24 8v32M16 16l16 16M32 16L16 32" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="24" cy="24" r="14" stroke="currentColor" strokeWidth="2.4" />
      </svg>
    ),
  },
  {
    id: "yoga",
    eyebrow: "03 / Wellness",
    title: "Yoga & Meditation",
    desc: "Live yoga, guided meditation, stress relief, sleep programs — find your inner balance.",
    bullets: ["Live Yoga", "Guided Meditation", "Stress Relief", "Sleep Programs"],
    price: "From ₹499 / class",
    cta: "Start Now",
    gradient: "linear-gradient(135deg,#7CFF6B 0%,#5ee7df 50%,#b490ca 100%)",
    cover: IMG.serviceYoga,
    icon: (
      <svg viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="14" r="5" stroke="currentColor" strokeWidth="2.4" />
        <path d="M24 19v14M10 28c4-4 10-4 14 0s10 4 14 0M14 40h20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
];

const TRAINERS = [
  { name: "Arjun Mehta", specialty: "Strength & Hypertrophy", rating: 4.9, years: 8, hue: "#7CFF6B", img: IMG.trainer1 },
  { name: "Sara Kapoor", specialty: "HIIT & Fat Loss", rating: 4.8, years: 6, hue: "#4DA6FF", img: IMG.trainer2 },
  { name: "Dr. Rohan Iyer", specialty: "Physio & Mobility", rating: 5.0, years: 12, hue: "#A855F7", img: IMG.trainer3 },
  { name: "Maya Singh", specialty: "Yoga & Mindfulness", rating: 4.9, years: 10, hue: "#F093FB", img: IMG.trainer4 },
];

const AI_CHAT = [
  { role: "user", text: "What should I train today?" },
  {
    role: "ai",
    text: "Based on your 91% recovery and 82 sleep score, today is ideal for push training and mobility work. I've prepared a 48-min session.",
  },
  { role: "user", text: "Add a recovery meal." },
  {
    role: "ai",
    text: "Logging 480 kcal — grilled paneer bowl with quinoa. Protein 38g, Carbs 52g, Fat 14g. Synced to your tracker.",
  },
];

const TESTIMONIALS = [
  {
    name: "Karan V.",
    role: "Lost 18 kg in 6 months",
    quote: "FitVerse felt like a personal lab. The AI coach adapted weekly — I never plateaued.",
    metric: "−18 kg",
    sub: "Fat loss",
    hue: "#7CFF6B",
    img: IMG.test1,
  },
  {
    name: "Anjali R.",
    role: "Gained 7 kg lean mass",
    quote: "Macros, training, recovery — all in one place. I finally stopped second-guessing my plan.",
    metric: "+7 kg",
    sub: "Muscle",
    hue: "#4DA6FF",
    img: IMG.test2,
  },
  {
    name: "Vikram S.",
    role: "Back-pain free in 12 weeks",
    quote: "The physio booking + AI mobility plan fixed my chronic back pain. Life-changing.",
    metric: "0/10",
    sub: "Pain score",
    hue: "#A855F7",
    img: IMG.test3,
  },
];

const BLOGS = [
  {
    tag: "Nutrition",
    title: "The AI-Driven Macro Method That Beats Manual Tracking",
    read: "6 min read",
    hue: "#7CFF6B",
    cover: IMG.blog1,
  },
  {
    tag: "Science",
    title: "Why Your Recovery Score Predicts Performance Better Than HRV Alone",
    read: "8 min read",
    hue: "#4DA6FF",
    cover: IMG.blog2,
  },
  {
    tag: "Wellness",
    title: "Sleep, Stress & Cortisol: The Hidden Triangle of Fat Loss",
    read: "5 min read",
    hue: "#A855F7",
    cover: IMG.blog3,
  },
];

export default function LandingPage({ onLogin, onSignup }) {
  const [scrolled, setScrolled] = useState(false);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [chatVisible, setChatVisible] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const id = setInterval(
      () => setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length),
      5500
    );
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (chatVisible >= AI_CHAT.length) return;
    const id = setTimeout(() => setChatVisible((v) => v + 1), 1100);
    return () => clearTimeout(id);
  }, [chatVisible]);

  const smoothScrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="fv-root">
      {/* Ambient background glow orbs */}
      <div className="fv-bg">
        <div className="fv-orb fv-orb-1" />
        <div className="fv-orb fv-orb-2" />
        <div className="fv-orb fv-orb-3" />
        <div className="fv-grid" />
      </div>

      {/* Cinematic hero backdrop photo */}
      <div
        className="fv-hero-photo"
        style={{ backgroundImage: `url(${IMG.hero})` }}
        aria-hidden="true"
      />
      <div className="fv-hero-photo-overlay" aria-hidden="true" />

      {/* ============ FRAME 1 — NAVBAR ============ */}
      <header className={`fv-nav ${scrolled ? "is-scrolled" : ""}`}>
        <div className="fv-nav-inner">
          <FitVerseLogo onNavigate={() => smoothScrollTo("home")} />

          <nav className="fv-nav-links">
            {NAV_LINKS.map((l) => (
              <button
                key={l.id}
                className="fv-nav-link"
                onClick={() => smoothScrollTo(l.id)}
              >
                {l.label}
              </button>
            ))}
          </nav>

          <div className="fv-nav-cta">
            <button className="fv-btn-ghost" onClick={onLogin}>Login</button>
            <button className="fv-btn-primary" onClick={onSignup}>
              Start Free
              <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        </div>
      </header>

      {/* ============ HERO ============ */}
      <section id="home" className="fv-hero">
        <div className="fv-hero-inner">
          <div className="fv-hero-left">
            <div className="fv-hero-brand">
              <FitVerseLogo variant="full" onNavigate={() => smoothScrollTo("home")} />
            </div>
            <div className="fv-eyebrow">
              <span className="fv-eyebrow-dot" />
              AI Fitness Ecosystem · v2.0
            </div>
            <h1 className="fv-hero-title">
              Fuel Your Body.
              <br />
              <span className="fv-gradient-text">Crush Your Goals.</span>
            </h1>
            <p className="fv-hero-sub">
              One AI-powered platform for fitness, nutrition, recovery, coaching, and wellness — engineered for athletes and dreamers alike.
            </p>

            <div className="fv-hero-ctas">
              <button className="fv-btn-primary fv-btn-lg" onClick={onSignup}>
                Start Your Journey
                <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <button className="fv-btn-secondary fv-btn-lg" onClick={() => smoothScrollTo("ai-coach")}>
                <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" /><path d="M10 9l5 3-5 3V9z" fill="currentColor" /></svg>
                Explore AI Coach
              </button>
            </div>

            <div className="fv-hero-meta">
              <div className="fv-meta-item">
                <div className="fv-meta-avatars">
                  <span style={{ background: "linear-gradient(135deg,#A855F7,#4DA6FF)" }} />
                  <span style={{ background: "linear-gradient(135deg,#4DA6FF,#7CFF6B)" }} />
                  <span style={{ background: "linear-gradient(135deg,#7CFF6B,#FEE140)" }} />
                  <span style={{ background: "linear-gradient(135deg,#F093FB,#F5576C)" }} />
                </div>
                <div>
                  <strong>50,000+</strong>
                  <span>active members</span>
                </div>
              </div>
              <div className="fv-meta-divider" />
              <div className="fv-meta-item">
                <div className="fv-stars">★★★★★</div>
                <div>
                  <strong>4.9 / 5</strong>
                  <span>average rating</span>
                </div>
              </div>
            </div>
          </div>

          {/* Floating 3D dashboard visual */}
          <div className="fv-hero-right">
            <div className="fv-dash" aria-hidden="true">
              <div className="fv-dash-header">
                <div className="fv-dash-dots">
                  <span /><span /><span />
                </div>
                <span className="fv-dash-title">Live Analytics</span>
                <span className="fv-dash-pulse">● Live</span>
              </div>

              <div className="fv-dash-rings">
                <div className="fv-ring fv-ring-1">
                  <svg viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" stroke="rgba(255,255,255,0.06)" strokeWidth="10" fill="none" />
                    <circle cx="60" cy="60" r="50" stroke="url(#ringGrad1)" strokeWidth="10" fill="none"
                      strokeDasharray="314" strokeDashoffset="90" strokeLinecap="round" transform="rotate(-90 60 60)" />
                    <defs>
                      <linearGradient id="ringGrad1" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#7CFF6B" />
                        <stop offset="100%" stopColor="#4DA6FF" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="fv-ring-label">
                    <strong>72%</strong>
                    <span>Daily Goal</span>
                  </div>
                </div>
              </div>

              <div className="fv-dash-grid">
                {HERO_STATS.map((s, i) => (
                  <div key={s.label} className="fv-dash-stat" style={{ "--delay": `${i * 0.08}s`, "--hue": s.hue }}>
                    <div className="fv-dash-stat-top">
                      <span className="fv-dash-stat-label">{s.label}</span>
                      <span className="fv-dash-stat-pct">{s.pct}%</span>
                    </div>
                    <div className="fv-dash-stat-val">
                      {s.value}<small>{s.unit}</small>
                    </div>
                    <div className="fv-dash-bar">
                      <div className="fv-dash-bar-fill" style={{ width: `${s.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="fv-dash-footer">
                <span className="fv-flame">🔥</span>
                <span>8-day streak · best week of the month</span>
              </div>
            </div>

            <div className="fv-floating-chip fv-chip-1">
              <span className="fv-chip-icon">❤️</span>
              <div><strong>62 bpm</strong><span>Resting HR</span></div>
            </div>
            <div className="fv-floating-chip fv-chip-2">
              <span className="fv-chip-icon">💧</span>
              <div><strong>3.2 L</strong><span>Hydration</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FRAME 2 — DAILY FITNESS COMMAND CENTER ============ */}
      <section id="fitness" className="fv-section fv-with-photo">
        <div className="fv-section-photo" style={{ backgroundImage: `url(${IMG.commandBg})` }} aria-hidden="true" />
        <div className="fv-section-head">
          <span className="fv-section-eyebrow">Command Center</span>
          <h2 className="fv-section-title">Your AI Fitness Hub</h2>
          <p className="fv-section-sub">Track every aspect of your performance — workouts, nutrition, recovery, and habits in one cinematic dashboard.</p>
        </div>

        {/* Daily Stats Strip */}
        <div className="fv-strip">
          {DAILY_STRIP.map((s, i) => (
            <div key={s.label} className="fv-strip-card" style={{ "--accent": s.accent, "--delay": `${i * 0.05}s` }}>
              <span className="fv-strip-icon">{s.icon}</span>
              <div>
                <strong>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Dashboard cards grid */}
        <div className="fv-hub-grid">
          {/* Workout tracker */}
          <div className="fv-hub-card fv-hub-workout">
            <div className="fv-hub-head">
              <div>
                <span className="fv-hub-tag">Workout Tracker</span>
                <h3>Push Day · Chest & Triceps</h3>
              </div>
              <button className="fv-hub-action">+ Log Set</button>
            </div>
            <div className="fv-workout-rows">
              {[
                { name: "Bench Press", sets: "4×8", weight: "80 kg", pr: true },
                { name: "Incline DB Press", sets: "3×10", weight: "32 kg" },
                { name: "Cable Fly", sets: "3×12", weight: "22 kg" },
                { name: "Tricep Pushdown", sets: "4×12", weight: "30 kg" },
              ].map((w) => (
                <div key={w.name} className="fv-workout-row">
                  <span className="fv-workout-dumbbell">
                    <svg viewBox="0 0 24 24" fill="none"><path d="M4 9v6M8 7v10M16 7v10M20 9v6M8 12h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  </span>
                  <span className="fv-workout-name">{w.name}</span>
                  <span className="fv-workout-sets">{w.sets}</span>
                  <span className="fv-workout-weight">{w.weight}</span>
                  {w.pr && <span className="fv-workout-pr">PR</span>}
                </div>
              ))}
            </div>
            <div className="fv-weekly-chart">
              {[40, 65, 55, 78, 70, 92, 88].map((h, i) => (
                <div key={i} className="fv-bar" style={{ height: `${h}%`, "--i": i }}>
                  <span />
                </div>
              ))}
              <div className="fv-chart-labels">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
              </div>
            </div>
          </div>

          {/* Activity / smartwatch */}
          <div className="fv-hub-card fv-hub-activity">
            <div className="fv-hub-head">
              <div>
                <span className="fv-hub-tag">Daily Activity</span>
                <h3>Smartwatch Sync</h3>
              </div>
              <span className="fv-watch-pulse">● Synced</span>
            </div>
            <div className="fv-activity-stack">
              <div className="fv-activity-row">
                <span className="fv-activity-ico" style={{ "--c": "#7CFF6B" }}>👟</span>
                <div className="fv-activity-meta">
                  <strong>9,842 <small>steps</small></strong>
                  <div className="fv-mini-bar"><div style={{ width: "82%", background: "linear-gradient(90deg,#7CFF6B,#4DA6FF)" }} /></div>
                </div>
              </div>
              <div className="fv-activity-row">
                <span className="fv-activity-ico" style={{ "--c": "#FF6B6B" }}>🔥</span>
                <div className="fv-activity-meta">
                  <strong>540 <small>kcal</small></strong>
                  <div className="fv-mini-bar"><div style={{ width: "72%", background: "linear-gradient(90deg,#FF6B6B,#F5576C)" }} /></div>
                </div>
              </div>
              <div className="fv-activity-row">
                <span className="fv-activity-ico" style={{ "--c": "#4DA6FF" }}>🚶</span>
                <div className="fv-activity-meta">
                  <strong>6.8 <small>km</small></strong>
                  <div className="fv-mini-bar"><div style={{ width: "68%", background: "linear-gradient(90deg,#4DA6FF,#00F2FE)" }} /></div>
                </div>
              </div>
              <div className="fv-activity-row">
                <span className="fv-activity-ico" style={{ "--c": "#F093FB" }}>❤️</span>
                <div className="fv-activity-meta">
                  <strong>62 <small>bpm rest</small></strong>
                  <div className="fv-mini-bar"><div style={{ width: "55%", background: "linear-gradient(90deg,#F093FB,#A855F7)" }} /></div>
                </div>
              </div>
              <div className="fv-activity-row">
                <span className="fv-activity-ico" style={{ "--c": "#5EE7DF" }}>😴</span>
                <div className="fv-activity-meta">
                  <strong>7h 24m <small>· 82 score</small></strong>
                  <div className="fv-mini-bar"><div style={{ width: "82%", background: "linear-gradient(90deg,#5EE7DF,#B490CA)" }} /></div>
                </div>
              </div>
            </div>
          </div>

          {/* Habit tracker / gamified */}
          <div className="fv-hub-card fv-hub-habits">
            <div className="fv-hub-head">
              <div>
                <span className="fv-hub-tag">Habit Tracker</span>
                <h3>Daily Missions</h3>
              </div>
              <span className="fv-xp-pill">⚡ 2,480 XP</span>
            </div>
            <div className="fv-level">
              <div className="fv-level-meta">
                <span>Level 14 · Warrior</span>
                <span>72% to L15</span>
              </div>
              <div className="fv-level-bar"><div style={{ width: "72%" }} /></div>
            </div>
            <div className="fv-missions">
              {[
                { icon: "💧", text: "Drink 3L water", done: true, xp: 30 },
                { icon: "🏋️", text: "Complete push day", done: true, xp: 80 },
                { icon: "🥗", text: "Hit 120g protein", done: false, xp: 50 },
                { icon: "🧘", text: "10 min meditation", done: false, xp: 25 },
              ].map((m) => (
                <div key={m.text} className={`fv-mission ${m.done ? "is-done" : ""}`}>
                  <span className="fv-mission-ico">{m.icon}</span>
                  <span className="fv-mission-text">{m.text}</span>
                  <span className="fv-mission-xp">+{m.xp}</span>
                  <span className="fv-mission-check">
                    {m.done ? (
                      <svg viewBox="0 0 24 24" fill="none"><path d="M5 12l5 5L20 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    ) : null}
                  </span>
                </div>
              ))}
            </div>
            <div className="fv-badges">
              <div className="fv-badge fv-badge-1">🏆<span>Streak King</span></div>
              <div className="fv-badge fv-badge-2">⚡<span>Power Hour</span></div>
              <div className="fv-badge fv-badge-3">🔥<span>30-Day Beast</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FRAME 3 — SERVICES MARKETPLACE ============ */}
      <section id="services" className="fv-section fv-with-photo">
        <div className="fv-section-photo fv-section-photo-right" style={{ backgroundImage: `url(${IMG.servicesBg})` }} aria-hidden="true" />
        <div className="fv-section-head">
          <span className="fv-section-eyebrow">Marketplace</span>
          <h2 className="fv-section-title">Fitness & Wellness Services</h2>
          <p className="fv-section-sub">Book elite trainers, certified physios, and serene yoga programs — all vetted, all premium.</p>
        </div>

        <div className="fv-services-grid">
          {SERVICES.map((s) => (
            <div key={s.id} className="fv-service-card" style={{ "--svc-grad": s.gradient }}>
              <div className="fv-service-cover" style={{ backgroundImage: `url(${s.cover})` }}>
                <div className="fv-service-cover-shade" />
                <div className="fv-service-icon">{s.icon}</div>
              </div>
              <div className="fv-service-glow" />
              <span className="fv-service-eyebrow">{s.eyebrow}</span>
              <h3 className="fv-service-title">{s.title}</h3>
              <p className="fv-service-desc">{s.desc}</p>
              <ul className="fv-service-bullets">
                {s.bullets.map((b) => (
                  <li key={b}><span className="fv-bullet-dot" />{b}</li>
                ))}
              </ul>
              <div className="fv-service-foot">
                <span className="fv-service-price">{s.price}</span>
                <button className="fv-service-cta" onClick={onSignup}>
                  {s.cta}
                  <svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ FRAME 4 — TRAINERS ============ */}
      <section id="trainers" className="fv-section">
        <div className="fv-section-head">
          <span className="fv-section-eyebrow">Elite Coaches</span>
          <h2 className="fv-section-title">Meet Your Trainers</h2>
          <p className="fv-section-sub">Hand-picked, certified, and battle-tested. Find the coach who matches your goals.</p>
        </div>

        <div className="fv-trainers-grid">
          {TRAINERS.map((t) => (
            <div key={t.name} className="fv-trainer-card" style={{ "--t-hue": t.hue }}>
              <div className="fv-trainer-frame">
                <div className="fv-trainer-avatar">
                  <img src={t.img} alt={t.name} loading="lazy" />
                  <span className="fv-trainer-initials">
                    {t.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                  </span>
                </div>
                <div className="fv-trainer-ring" />
              </div>
              <h4 className="fv-trainer-name">{t.name}</h4>
              <p className="fv-trainer-specialty">{t.specialty}</p>
              <div className="fv-trainer-stats">
                <div>
                  <span>★ {t.rating}</span>
                  <small>Rating</small>
                </div>
                <div className="fv-trainer-divider" />
                <div>
                  <span>{t.years}y</span>
                  <small>Experience</small>
                </div>
              </div>
              <div className="fv-trainer-socials">
                <span>IG</span><span>YT</span><span>X</span>
              </div>
              <button className="fv-trainer-cta" onClick={onSignup}>Hire Now</button>
            </div>
          ))}
        </div>
      </section>

      {/* ============ FRAME 5 — AI COACH ============ */}
      <section id="ai-coach" className="fv-section fv-with-photo">
        <div className="fv-section-photo fv-section-photo-left" style={{ backgroundImage: `url(${IMG.aiCoachBg})` }} aria-hidden="true" />
        <div className="fv-ai-wrap">
          <div className="fv-ai-left">
            <span className="fv-section-eyebrow">AI Intelligence</span>
            <h2 className="fv-section-title fv-left">Meet Your <span className="fv-gradient-text">AI Fitness Coach</span></h2>
            <p className="fv-section-sub fv-left">An always-on, data-driven coach that learns your body, your goals, and your routine — then engineers the perfect plan, daily.</p>

            <ul className="fv-ai-features">
              <li><span className="fv-ai-check">✓</span> Personalized training & nutrition plans</li>
              <li><span className="fv-ai-check">✓</span> Real-time recovery & sleep recommendations</li>
              <li><span className="fv-ai-check">✓</span> Voice assistant & smart insights</li>
              <li><span className="fv-ai-check">✓</span> Adaptive plans that evolve with you</li>
            </ul>
            <button className="fv-btn-primary fv-btn-lg" onClick={onSignup}>
              Activate AI Coach
              <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          <div className="fv-ai-right">
            <div className="fv-ai-halo">
              <div className="fv-ai-halo-ring fv-ai-halo-1" />
              <div className="fv-ai-halo-ring fv-ai-halo-2" />
              <div className="fv-ai-halo-ring fv-ai-halo-3" />
              <div className="fv-ai-core">
                <svg viewBox="0 0 64 64" fill="none">
                  <defs>
                    <linearGradient id="aiCore" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#A855F7" />
                      <stop offset="50%" stopColor="#4DA6FF" />
                      <stop offset="100%" stopColor="#7CFF6B" />
                    </linearGradient>
                  </defs>
                  <circle cx="32" cy="32" r="18" fill="url(#aiCore)" opacity="0.85" />
                  <circle cx="32" cy="32" r="10" fill="#0B0F14" />
                  <circle cx="32" cy="32" r="6" fill="url(#aiCore)" />
                </svg>
              </div>
            </div>

            <div className="fv-ai-chat">
              <div className="fv-ai-chat-head">
                <div className="fv-ai-chat-avatar">
                  <svg viewBox="0 0 24 24" fill="none"><path d="M12 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="currentColor" /></svg>
                </div>
                <div>
                  <strong>FitVerse AI</strong>
                  <span><span className="fv-online-dot" /> Online · Listening</span>
                </div>
              </div>
              <div className="fv-ai-chat-body">
                {AI_CHAT.slice(0, chatVisible).map((m, i) => (
                  <div key={i} className={`fv-ai-msg fv-ai-${m.role}`}>
                    {m.role === "ai" && (
                      <span className="fv-ai-bubble-tag">
                        <svg viewBox="0 0 24 24" fill="none"><path d="M12 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="currentColor" /></svg>
                      </span>
                    )}
                    <p>{m.text}</p>
                  </div>
                ))}
                {chatVisible < AI_CHAT.length && (
                  <div className="fv-ai-msg fv-ai-ai">
                    <span className="fv-ai-bubble-tag">
                      <svg viewBox="0 0 24 24" fill="none"><path d="M12 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="currentColor" /></svg>
                    </span>
                    <p className="fv-ai-typing"><span /><span /><span /></p>
                  </div>
                )}
              </div>
              <div className="fv-ai-chat-input">
                <span className="fv-ai-mic">
                  <svg viewBox="0 0 24 24" fill="none"><rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0014 0M12 18v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                </span>
                <span className="fv-ai-input-placeholder">Ask anything about your fitness...</span>
                <span className="fv-ai-send">
                  <svg viewBox="0 0 24 24" fill="none"><path d="M3 12l18-8-8 18-2-8-8-2z" fill="currentColor" /></svg>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FRAME 6 — TESTIMONIALS ============ */}
      <section className="fv-section fv-section-dark fv-with-photo">
        <div className="fv-section-photo fv-section-photo-cover" style={{ backgroundImage: `url(${IMG.testimonialBg})` }} aria-hidden="true" />
        <div className="fv-section-head">
          <span className="fv-section-eyebrow">Transformations</span>
          <h2 className="fv-section-title">Real People. Real Results.</h2>
          <p className="fv-section-sub">Stories from members who rebuilt their bodies, minds, and lives with FitVerse AI.</p>
        </div>

        <div className="fv-test-carousel">
          {TESTIMONIALS.map((t, i) => (
            <div
              key={t.name}
              className={`fv-test-card ${i === testimonialIdx ? "is-active" : ""}`}
              style={{ "--t-hue": t.hue }}
            >
              <div className="fv-test-metric">
                <strong>{t.metric}</strong>
                <span>{t.sub}</span>
              </div>
              <div className="fv-test-body">
                <div className="fv-test-stars">★★★★★</div>
                <p className="fv-test-quote">“{t.quote}”</p>
                <div className="fv-test-author">
                  <div className="fv-test-avatar">
                    <img src={t.img} alt={t.name} loading="lazy" />
                  </div>
                  <div>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="fv-test-dots">
          {TESTIMONIALS.map((_, i) => (
            <button
              key={i}
              className={`fv-test-dot ${i === testimonialIdx ? "is-active" : ""}`}
              onClick={() => setTestimonialIdx(i)}
              aria-label={`Go to testimonial ${i + 1}`}
            />
          ))}
        </div>
      </section>

      {/* ============ FRAME 7 — BLOGS ============ */}
      <section className="fv-section">
        <div className="fv-section-head">
          <span className="fv-section-eyebrow">Insights</span>
          <h2 className="fv-section-title">Science & Stories</h2>
          <p className="fv-section-sub">AI-curated reads on nutrition, training science, recovery, and wellness — written by experts.</p>
        </div>

        <div className="fv-blog-grid">
          {BLOGS.map((b) => (
            <article key={b.title} className="fv-blog-card" style={{ "--b-hue": b.hue }}>
              <div className="fv-blog-cover" style={{ backgroundImage: `url(${b.cover})` }}>
                <div className="fv-blog-cover-shade" />
                <div className="fv-blog-cover-glow" />
                <span className="fv-blog-tag">{b.tag}</span>
              </div>
              <div className="fv-blog-body">
                <h4>{b.title}</h4>
                <div className="fv-blog-meta">
                  <span>{b.read}</span>
                  <span className="fv-blog-arrow">
                    Read
                    <svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ============ FRAME 8 — MOBILE APP SHOWCASE ============ */}
      <section className="fv-section fv-section-app fv-with-photo">
        <div className="fv-section-photo fv-section-photo-right" style={{ backgroundImage: `url(${IMG.mobileBg})` }} aria-hidden="true" />
        <div className="fv-app-wrap">
          <div className="fv-app-left">
            <span className="fv-section-eyebrow">Mobile + Wearable</span>
            <h2 className="fv-section-title fv-left">Your Coach. <span className="fv-gradient-text">In Your Pocket.</span></h2>
            <p className="fv-section-sub fv-left">Full ecosystem on iOS, Android, and smartwatch. Train, log, track, and recover — anywhere.</p>

            <ul className="fv-app-features">
              <li><span>📊</span>Workout Dashboard & live metrics</li>
              <li><span>🤖</span>AI Coach in your pocket</li>
              <li><span>⌚</span>Smartwatch & wearable sync</li>
              <li><span>🥗</span>Nutrition insights on the go</li>
            </ul>

            <div className="fv-app-stores">
              <button className="fv-store-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M17.05 12.04c0-2.3 1.88-3.4 1.96-3.45-1.07-1.56-2.74-1.77-3.33-1.8-1.42-.14-2.77.83-3.49.83-.72 0-1.83-.81-3.01-.79-1.55.02-2.98.9-3.78 2.28-1.61 2.79-.41 6.92 1.16 9.18.77 1.11 1.69 2.35 2.88 2.3 1.16-.05 1.6-.75 3.01-.75 1.41 0 1.8.75 3.02.72 1.25-.02 2.04-1.12 2.81-2.24.88-1.28 1.25-2.52 1.27-2.59-.03-.01-2.44-.94-2.46-3.7zM14.79 5.21c.64-.78 1.07-1.86.95-2.93-.92.04-2.04.61-2.7 1.38-.59.69-1.11 1.79-.97 2.84 1.03.08 2.08-.52 2.72-1.29z"/></svg>
                <div>
                  <small>Download on the</small>
                  <strong>App Store</strong>
                </div>
              </button>
              <button className="fv-store-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22"><path d="M3.6 2.4l11.7 9.6L3.6 21.6c-.4-.3-.6-.7-.6-1.2V3.6c0-.5.2-.9.6-1.2zm13.4 11l3.2 1.8c.8.4.8 1.4 0 1.8l-3.2 1.8-3.7-3 3.7-3 .1-1.4-3.8-2.8 3.7 3z"/></svg>
                <div>
                  <small>Get it on</small>
                  <strong>Google Play</strong>
                </div>
              </button>
            </div>
          </div>

          <div className="fv-app-right">
            <div className="fv-phone fv-phone-back">
              <div className="fv-phone-screen">
                <div className="fv-phone-bar"><span /><span /></div>
                <div className="fv-phone-card">
                  <strong>Today</strong>
                  <div className="fv-phone-ring" />
                  <span>72% goal</span>
                </div>
                <div className="fv-phone-rows">
                  <div><span style={{background:"linear-gradient(90deg,#7CFF6B,#4DA6FF)", width:"82%"}} /></div>
                  <div><span style={{background:"linear-gradient(90deg,#F093FB,#A855F7)", width:"64%"}} /></div>
                  <div><span style={{background:"linear-gradient(90deg,#FEE140,#FA709A)", width:"48%"}} /></div>
                </div>
              </div>
            </div>
            <div className="fv-phone fv-phone-front">
              <div className="fv-phone-notch" />
              <div className="fv-phone-screen fv-phone-screen-2">
                <div className="fv-phone-hero">
                  <span className="fv-phone-eyebrow">AI Coach</span>
                  <strong>Push Day Ready</strong>
                  <p>Your recovery score is 91%. Train hard.</p>
                </div>
                <div className="fv-phone-chips">
                  <span>540 kcal</span>
                  <span>120g P</span>
                  <span>91% rec</span>
                </div>
                <div className="fv-phone-cta">Start Workout →</div>
              </div>
            </div>
            <div className="fv-watch">
              <div className="fv-watch-face">
                <div className="fv-watch-ring" />
                <strong>9842</strong>
                <span>steps</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FRAME 9 — FOOTER ============ */}
      <footer className="fv-footer">
        <div className="fv-footer-inner">
          <div className="fv-footer-brand">
            <FitVerseLogo onNavigate={() => smoothScrollTo("home")} />
            <p>Engineering the future of fitness — one personalized plan at a time.</p>
          </div>

          <div className="fv-footer-cols">
            <div className="fv-footer-col">
              <h5>Product</h5>
              <button onClick={() => smoothScrollTo("fitness")}>Fitness Hub</button>
              <button onClick={() => smoothScrollTo("ai-coach")}>AI Coach</button>
              <button onClick={() => smoothScrollTo("services")}>Marketplace</button>
              <button onClick={() => smoothScrollTo("trainers")}>Trainers</button>
            </div>
            <div className="fv-footer-col">
              <h5>Company</h5>
              <button>About</button>
              <button>Careers</button>
              <button>Press</button>
              <button>Contact</button>
            </div>
            <div className="fv-footer-col">
              <h5>Legal</h5>
              <button>Privacy</button>
              <button>Terms</button>
              <button>Cookies</button>
              <button>Security</button>
            </div>
          </div>

          <div className="fv-footer-newsletter">
            <h5>Stay in the loop</h5>
            <p>Weekly insights on training, nutrition & recovery.</p>
            <form className="fv-newsletter-form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="your@email.com" required />
              <button type="submit" className="fv-btn-primary">Subscribe</button>
            </form>
            <div className="fv-socials">
              <span>IG</span><span>X</span><span>YT</span><span>TT</span><span>in</span>
            </div>
          </div>
        </div>

        <div className="fv-footer-bottom">
          <span>© {new Date().getFullYear()} FitVerse AI — All rights reserved.</span>
          <span className="fv-footer-tagline">
            <span className="fv-footer-pulse" />
            Powered by AI Fitness Intelligence
          </span>
        </div>
      </footer>
    </div>
  );
}
