import React from "react";

export default function ProfilePage({
  dailySnapshot,
  plansCount,
  ordersCount,
  kcalTarget,
  onLogout,
  onNavigateTab,
}) {
  const fmt = (v) => (v == null || Number.isNaN(v) ? "—" : v);

  const progressItems = [
    { label: "Overall streak", value: fmt(dailySnapshot?.streak), unit: dailySnapshot?.streak != null ? "days" : "" },
    { label: "Workout today", value: fmt(dailySnapshot?.workoutMinutes), unit: dailySnapshot?.workoutMinutes != null ? "min" : "" },
    { label: "Recovery", value: fmt(dailySnapshot?.recoveryPct), unit: dailySnapshot?.recoveryPct != null ? "%" : "" },
    { label: "Sleep score", value: fmt(dailySnapshot?.sleepScore), unit: dailySnapshot?.sleepScore != null ? "/100" : "" },
  ];

  return (
    <div className="profile-page glass-panel fade-in">
      <section className="profile-section">
        <h3>Progress</h3>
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
        <div className="profile-meta-row">
          <span>{plansCount} diet plans saved</span>
          <span>{ordersCount} meal orders</span>
          <span>{kcalTarget} kcal target</span>
        </div>
      </section>

      <section className="profile-section">
        <h3>Subscriptions</h3>
        <div className="profile-card muted">
          <p>No active premium subscriptions yet.</p>
          <button type="button" className="profile-link-btn" onClick={() => onNavigateTab?.("services")}>
            Explore trainers & yoga →
          </button>
        </div>
      </section>

      <section className="profile-section">
        <h3>Settings</h3>
        <div className="profile-settings-list">
          <button type="button" className="profile-setting-row" onClick={() => onNavigateTab?.("nutrition")}>
            <span>Nutrition & diet</span>
            <span className="profile-setting-arrow">→</span>
          </button>
          <button type="button" className="profile-setting-row" onClick={() => onNavigateTab?.("fitness")}>
            <span>Workouts & habits</span>
            <span className="profile-setting-arrow">→</span>
          </button>
          <button type="button" className="profile-setting-row danger" onClick={onLogout}>
            <span>Log out</span>
            <span className="profile-setting-arrow">→</span>
          </button>
        </div>
      </section>
    </div>
  );
}
