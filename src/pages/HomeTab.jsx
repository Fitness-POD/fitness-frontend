import React, { useCallback, useEffect, useMemo, useState } from "react";
import ImmersivePanel from "../components/ImmersivePanel.jsx";
import { THEME_IMAGES } from "../constants/themeImages.js";
import { createApiClient } from "../api/client.js";
import { dietApi } from "../api/diet.js";
import { orderApi } from "../api/order.js";
import { servicesApi } from "../api/services.js";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function StatLine({ loading, label, value, unit, accent }) {
  if (loading) {
    return (
      <span className="home-inline-stat home-inline-stat--loading">
        <span className="home-stat-skeleton" />
        {label}
      </span>
    );
  }
  if (value == null || value === "") {
    return (
      <span className="home-inline-stat muted">
        <strong>—</strong> {label}
      </span>
    );
  }
  return (
    <span className={`home-inline-stat${accent ? " lime" : ""}`}>
      <strong>{value}{unit ? ` ${unit}` : ""}</strong> {label}
    </span>
  );
}

const FEATURE_NAV = [
  { id: "workout", label: "Workout", desc: "Start training", icon: "🏋️", variant: "primary" },
  { id: "activity", label: "Activity", desc: "Steps & rings", icon: "👣", variant: "primary" },
  { id: "tracker", label: "Tracker", desc: "Dashboard & insights", icon: "📊", variant: "primary" },
  { id: "nutrition", label: "Nutrition", desc: "Diet & meals", icon: "🥗", variant: "accent" },
  { id: "services", label: "Services", desc: "Trainers & yoga", icon: "🧘", variant: "accent" },
  { id: "ai", label: "FitBuddy AI", desc: "Ask your coach", icon: "✨", variant: "ghost" },
];

export default function HomeTab({
  token,
  aiSummary,
  onOpenChat,
  onNavigateTab,
  onStartWorkout,
  onOpenTracker,
  onOpenFitnessTab,
  pageTransition,
}) {
  const [nutrition, setNutrition] = useState({ loading: true, plansCount: null, ordersCount: null, kcalTarget: null });
  const [services, setServices] = useState({ loading: true, bookingsCount: null, activeBookings: null });

  const apis = useMemo(() => {
    if (!token) return null;
    const client = createApiClient(() => token);
    return {
      diet: dietApi(client),
      order: orderApi(client),
      services: servicesApi(client),
    };
  }, [token]);

  const refresh = useCallback(async () => {
    if (!apis) return;
    setNutrition((s) => ({ ...s, loading: true }));
    setServices((s) => ({ ...s, loading: true }));

    try {
      const [plansData, ordersData, trainerBookings, physioBookings] = await Promise.all([
        apis.diet.myPlans().catch(() => ({ plans: [] })),
        apis.order.myOrders().catch(() => ({ orders: [] })),
        apis.services.myBookings().catch(() => ({ bookings: [] })),
        apis.services.myPhysioBookings().catch(() => ({ bookings: [] })),
      ]);

      const plans = plansData?.plans || [];
      const orders = ordersData?.orders || [];
      const allBookings = [
        ...(trainerBookings?.bookings || []),
        ...(physioBookings?.bookings || []),
      ];
      const activeBookings = allBookings.filter(
        (b) => b.status && !["cancelled", "completed"].includes(b.status)
      ).length;

      setNutrition({
        loading: false,
        plansCount: plans.length,
        ordersCount: orders.length,
        kcalTarget: plans[0]?.targetCalories ?? null,
      });
      setServices({
        loading: false,
        bookingsCount: allBookings.length,
        activeBookings,
      });
    } catch {
      setNutrition({ loading: false, plansCount: null, ordersCount: null, kcalTarget: null });
      setServices({ loading: false, bookingsCount: null, activeBookings: null });
    }
  }, [apis]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const lastAiLine = aiSummary
    ? String(aiSummary).split("\n").find((l) => l.trim())?.slice(0, 160)
    : null;

  const openTracker = () => {
    if (onOpenTracker) onOpenTracker();
    else if (onOpenFitnessTab) onOpenFitnessTab("tracker");
    else onNavigateTab?.("fitness");
  };

  const handleFeatureNav = (id) => {
    switch (id) {
      case "tracker":
        openTracker();
        break;
      case "workout":
        if (onStartWorkout) onStartWorkout();
        else if (onOpenFitnessTab) onOpenFitnessTab("workout");
        else onNavigateTab?.("fitness");
        break;
      case "activity":
        if (onOpenFitnessTab) onOpenFitnessTab("activity");
        else onNavigateTab?.("fitness");
        break;
      case "nutrition":
        onNavigateTab?.("nutrition");
        break;
      case "services":
        onNavigateTab?.("services");
        break;
      case "ai":
        onOpenChat?.();
        break;
      default:
        break;
    }
  };

  return (
    <div className={`home-immersive ${pageTransition ? "fade-out" : "fade-in"}`}>
      {/* ── HERO ── */}
      <ImmersivePanel image={THEME_IMAGES.gymHero} minHeight="min(100vh, 820px)" className="home-hero-panel">
        <span className="immersive-eyebrow lime">Unleash your potential</span>
        <h1 className="immersive-title mega">
          YOUR DESTINATION FOR
          <br />
          <span className="lime">HEALTH & WELLNESS</span>
        </h1>
        <p className="immersive-subtitle wide">
          {getGreeting()} — pick a section below and jump straight in.
        </p>

        <p className="home-feature-nav-label">Where do you want to go?</p>
        <div className="home-feature-nav" role="navigation" aria-label="Main features">
          {FEATURE_NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`home-feature-card home-feature-card--${item.variant}`}
              onClick={() => handleFeatureNav(item.id)}
            >
              <span className="home-feature-icon" aria-hidden="true">{item.icon}</span>
              <span className="home-feature-label">{item.label}</span>
              <span className="home-feature-desc">{item.desc}</span>
            </button>
          ))}
        </div>
      </ImmersivePanel>

      {/* ── TRACKER PROMO ── */}
      <ImmersivePanel
        image={THEME_IMAGES.gymDumbbells}
        minHeight="min(55vh, 480px)"
        className="home-tracker-panel"
        overlay="split"
      >
        <span className="immersive-eyebrow lime">Tracker</span>
        <h2 className="immersive-title section">
          YOUR DATA.
          <br />
          <span className="lime">ONE DASHBOARD.</span>
        </h2>
        <p className="immersive-subtitle wide">
          See readiness, workout momentum, meal progress, and recovery — pulled straight from your logs, not guesswork.
        </p>
        <button type="button" className="btn-lime btn-lime-xl" onClick={openTracker}>
          Go to tracker dashboard
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </ImmersivePanel>

      {/* ── NUTRITION ── */}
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
          <StatLine loading={nutrition.loading} label="diet plans saved" value={nutrition.plansCount} />
          <StatLine loading={nutrition.loading} label="meal orders" value={nutrition.ordersCount} />
          <StatLine
            loading={nutrition.loading}
            label="kcal target"
            value={nutrition.kcalTarget}
            accent
          />
        </div>
        <button type="button" className="btn-lime btn-lime-xl" onClick={() => onNavigateTab?.("nutrition")}>
          Open nutrition hub
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </ImmersivePanel>

      {/* ── SERVICES ── */}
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
        <div className="home-inline-stats">
          <StatLine loading={services.loading} label="total bookings" value={services.bookingsCount} />
          <StatLine loading={services.loading} label="active bookings" value={services.activeBookings} accent />
        </div>
        <button type="button" className="btn-lime btn-lime-xl" onClick={() => onNavigateTab?.("services")}>
          Explore services
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </ImmersivePanel>

      {/* ── FITBUDDY AI ── */}
      <ImmersivePanel image={THEME_IMAGES.gymWorkout} className="home-ai-panel" minHeight="min(55vh, 480px)" overlay="gradient">
        <div className="home-fitbuddy-glass">
          <span className="immersive-eyebrow lime">FitBuddy AI</span>
          <h2 className="immersive-title section">YOUR 24/7 COACH</h2>
          <p className="home-fitbuddy-quote">
            &ldquo;{lastAiLine || "Ask me about workouts, meal plans, recovery, or your next goal."}&rdquo;
          </p>
          <button type="button" className="btn-lime btn-lime-xl" onClick={onOpenChat}>
            Open AI chat
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </ImmersivePanel>
    </div>
  );
}
