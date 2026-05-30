import React from "react";
import ImmersivePanel from "../components/ImmersivePanel.jsx";
import { THEME_IMAGES } from "../constants/themeImages.js";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function HomeTab({
  dailyStats,
  dailySnapshot,
  plansCount,
  ordersCount,
  kcalTarget,
  aiSummary,
  onOpenChat,
  onNavigateTab,
  onStartWorkout,
  pageTransition,
}) {
  const lastAiLine = aiSummary
    ? String(aiSummary).split("\n").find((l) => l.trim())?.slice(0, 160)
    : null;

  const recoveryPct = dailySnapshot?.recoveryPct;
  const sleepScore = dailySnapshot?.sleepScore;
  const streak = dailySnapshot?.streak;
  const ringValue = recoveryPct ?? sleepScore;
  const ringUnit = recoveryPct != null ? "%" : sleepScore != null ? "/100" : null;

  return (
    <div className={`home-immersive ${pageTransition ? "fade-out" : "fade-in"}`}>
      {/* ── HERO: Gym / TRX style ── */}
      <ImmersivePanel image={THEME_IMAGES.gymHero} minHeight="min(100vh, 820px)" className="home-hero-panel">
        <span className="immersive-eyebrow lime">Unleash your potential</span>
        <h1 className="immersive-title mega">
          YOUR DESTINATION FOR
          <br />
          <span className="lime">HEALTH & WELLNESS</span>
        </h1>
        <p className="immersive-subtitle wide">
          {getGreeting()} — track workouts, nail your nutrition, and book coaches from one powerful hub.
        </p>
        <div className="immersive-cta-row">
          <button
            type="button"
            className="btn-lime"
            onClick={() => (onStartWorkout ? onStartWorkout() : onNavigateTab?.("fitness"))}
          >
            Start workout
          </button>
          <button type="button" className="btn-ghost" onClick={onOpenChat}>
            Ask FitBuddy AI
          </button>
        </div>

        <div className="home-hero-stats">
          {dailyStats.slice(0, 4).map((stat) => (
            <div key={stat.id} className="glass-stat">
              <span className="glass-stat-emoji">{stat.emoji}</span>
              <span className="glass-stat-val">
                {stat.value}
                {stat.unit && <small>{stat.unit}</small>}
              </span>
              <span className="glass-stat-lbl">{stat.label}</span>
            </div>
          ))}
        </div>

        {(ringValue != null || streak != null) && (
          <div className="home-hero-badge glass-stat inline">
            <span className="glass-stat-val">
              {ringValue ?? streak}
              <small>{ringUnit || " days"}</small>
            </span>
            <span className="glass-stat-lbl">
              {recoveryPct != null ? "Recovery" : sleepScore != null ? "Sleep" : "Streak"}
            </span>
          </div>
        )}
      </ImmersivePanel>

      {/* ── SPLIT: Metrics on gym floor ── */}
      <ImmersivePanel
        image={THEME_IMAGES.gymDumbbells}
        minHeight="auto"
        className="home-split-panel"
        overlay="split"
      >
        <div className="home-split-grid">
          <div className="home-split-copy">
            <span className="immersive-eyebrow lime">Today at a glance</span>
            <h2 className="immersive-title section">PUSH YOUR LIMITS</h2>
            <p className="immersive-subtitle">
              Real-time stats from your workouts, activity, and recovery — updated as you log.
            </p>
          </div>
          <div className="home-metrics-grid immersive">
            {dailyStats.map((stat) => (
              <article key={stat.id} className="glass-stat metric-tile">
                <span className="glass-stat-emoji">{stat.emoji}</span>
                <span className="glass-stat-val">
                  {stat.value}
                  {stat.unit && <small>{stat.unit}</small>}
                </span>
                <span className="glass-stat-lbl">{stat.label}</span>
              </article>
            ))}
          </div>
        </div>
      </ImmersivePanel>

      {/* ── NUTRITION: Healthy food bg ── */}
      <ImmersivePanel image={THEME_IMAGES.dietHero} className="home-cta-panel" minHeight="min(70vh, 560px)">
        <span className="immersive-eyebrow lime">Nutrition</span>
        <h2 className="immersive-title section">
          FUEL YOUR BODY
          <br />
          <span className="lime">WITH PRECISION</span>
        </h2>
        <p className="immersive-subtitle wide">
          AI diet plans, macro tracking, and healthy meal orders — eat smart, train harder.
        </p>
        <div className="home-inline-stats">
          <span><strong>{plansCount}</strong> diet plans</span>
          <span><strong>{ordersCount}</strong> meal orders</span>
          <span className="lime"><strong>{kcalTarget}</strong> kcal target</span>
        </div>
        <button type="button" className="btn-lime" onClick={() => onNavigateTab?.("nutrition")}>
          Open nutrition hub
        </button>
      </ImmersivePanel>

      {/* ── YOGA & SERVICES ── */}
      <ImmersivePanel image={THEME_IMAGES.yogaHero} className="home-cta-panel" minHeight="min(70vh, 560px)">
        <span className="immersive-eyebrow lime">Services</span>
        <h2 className="immersive-title section">
          TRAINERS · PHYSIO
          <br />
          <span className="lime">& YOGA</span>
        </h2>
        <p className="immersive-subtitle wide">
          Book certified coaches, recovery sessions, and live yoga — online or in person.
        </p>
        <div className="immersive-cta-row">
          <button type="button" className="btn-lime" onClick={() => onNavigateTab?.("services")}>
            Explore services
          </button>
          <button type="button" className="btn-ghost" onClick={() => onNavigateTab?.("profile")}>
            View progress
          </button>
        </div>
      </ImmersivePanel>

      {/* ── FITBUDDY AI ── */}
      <ImmersivePanel image={THEME_IMAGES.gymWorkout} className="home-ai-panel" minHeight="min(55vh, 480px)" overlay="gradient">
        <div className="home-fitbuddy-glass">
          <span className="immersive-eyebrow lime">FitBuddy AI</span>
          <h2 className="immersive-title section">YOUR 24/7 COACH</h2>
          <p className="home-fitbuddy-quote">
            &ldquo;{lastAiLine || "Ask me about workouts, meal plans, recovery, or your next goal."}&rdquo;
          </p>
          <button type="button" className="btn-lime large" onClick={onOpenChat}>
            Open AI chat
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </ImmersivePanel>

      {/* ── Quick strip: diet prep image ── */}
      <ImmersivePanel image={THEME_IMAGES.dietPrep} minHeight="320px" className="home-quick-panel" overlay="dark">
        <span className="immersive-eyebrow">Quick jump</span>
        <div className="home-quick-chips">
          <button type="button" className="quick-chip" onClick={() => onNavigateTab?.("fitness")}>
            🏋️ Fitness
          </button>
          <button type="button" className="quick-chip" onClick={() => onNavigateTab?.("nutrition")}>
            🥗 Nutrition
          </button>
          <button type="button" className="quick-chip" onClick={() => onNavigateTab?.("services")}>
            🧘 Yoga & coaches
          </button>
          <button type="button" className="quick-chip" onClick={() => onNavigateTab?.("profile")}>
            👤 Profile
          </button>
        </div>
      </ImmersivePanel>
    </div>
  );
}
