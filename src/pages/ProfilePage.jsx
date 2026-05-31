import React from "react";

const FITNESS_IDENTITY_LABELS = {
  weight_loss: "Weight loss",
  athlete: "Athlete",
  muscle_building: "Muscle building",
};

const WORKOUT_MODE_LABELS = {
  quick: "Quick mode",
  guided: "Guided mode",
  beast: "Beast mode",
};

const fmt = (v) => (v == null || Number.isNaN(v) ? "—" : v);

const initialsFor = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "FV";

const tierLabelFor = (tier) => {
  const normalized = String(tier || "free").trim();
  if (!normalized) return "FitVerse member";
  return `${normalized.charAt(0).toUpperCase() + normalized.slice(1)} member`;
};

export default function ProfilePage({
  user,
  dailySnapshot,
  plansCount,
  ordersCount,
  kcalTarget,
  onNavigateTab,
  inModal = false,
}) {
  const progressItems = [
    { label: "Overall streak", value: fmt(dailySnapshot?.streak), unit: dailySnapshot?.streak != null ? "days" : "" },
    { label: "Workout today", value: fmt(dailySnapshot?.workoutMinutes), unit: dailySnapshot?.workoutMinutes != null ? "min" : "" },
    { label: "Recovery", value: fmt(dailySnapshot?.recoveryPct), unit: dailySnapshot?.recoveryPct != null ? "%" : "" },
    { label: "Sleep score", value: fmt(dailySnapshot?.sleepScore), unit: dailySnapshot?.sleepScore != null ? "/100" : "" },
  ];

  const overviewItems = [
    { label: "Diet plans", value: fmt(plansCount) },
    { label: "Meal orders", value: fmt(ordersCount) },
    { label: "Calorie target", value: fmt(kcalTarget), unit: kcalTarget != null ? "kcal" : "" },
  ];

  const chips = [
    tierLabelFor(user?.subscriptionTier),
    FITNESS_IDENTITY_LABELS[user?.fitnessIdentity],
    WORKOUT_MODE_LABELS[user?.workoutMode],
  ].filter(Boolean);

  return (
    <div className={`profile-page glass-panel fade-in${inModal ? " profile-page-modal" : ""}`}>
      <section className="profile-hero-card">
        <div className="profile-avatar">{initialsFor(user?.name)}</div>
        <div className="profile-hero-copy">
          <span className="profile-hero-eyebrow">Active profile</span>
          <h2>{user?.name || "FitVerse User"}</h2>
          <p>{user?.email || "Manage your training, nutrition, and membership details."}</p>
          <div className="profile-chip-row">
            {chips.map((chip) => (
              <span key={chip} className="profile-chip">
                {chip}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="profile-section">
        <h3>Performance snapshot</h3>
        <div className="profile-progress-grid">
          {progressItems.map((item) => (
            <div key={item.label} className="profile-stat-card">
              <span className="profile-stat-value">
                {item.value}
                {item.unit && <small> {item.unit}</small>}
              </span>
              <span className="profile-stat-label">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="profile-section">
        <h3>Account overview</h3>
        <div className="profile-summary-grid">
          {overviewItems.map((item) => (
            <div key={item.label} className="profile-summary-card">
              <span className="profile-summary-value">
                {item.value}
                {item.unit && <small> {item.unit}</small>}
              </span>
              <span className="profile-summary-label">{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="profile-section">
        <h3>Quick access</h3>
        <div className="profile-settings-list">
          <button type="button" className="profile-setting-row" onClick={() => onNavigateTab?.("nutrition")}>
            <span>
              <strong>Nutrition & diet</strong>
              <small>Update meal plans and macro tools</small>
            </span>
            <span className="profile-setting-arrow">→</span>
          </button>
          <button type="button" className="profile-setting-row" onClick={() => onNavigateTab?.("fitness")}>
            <span>
              <strong>Workout & tracker</strong>
              <small>Check workouts, activity, and recovery</small>
            </span>
            <span className="profile-setting-arrow">→</span>
          </button>
          <button type="button" className="profile-setting-row" onClick={() => onNavigateTab?.("services")}>
            <span>
              <strong>Services & bookings</strong>
              <small>View trainers, physio, and yoga sessions</small>
            </span>
            <span className="profile-setting-arrow">→</span>
          </button>
        </div>
      </section>
    </div>
  );
}
