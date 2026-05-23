import React from "react";

export const MAIN_TABS = [
  {
    id: "home",
    label: "Home",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 10.2L12 4l8 6.2V19a1.5 1.5 0 01-1.5 1.5H15v-5.5H9V20.5H5.5A1.5 1.5 0 014 19V10.2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "fitness",
    label: "Fitness",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 7v10M3 9v6M9 9v6M18 7v10M15 9v6M21 9v6M3 12h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "nutrition",
    label: "Nutrition",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 21c-4-3-7-6-7-11a7 7 0 1114 0c0 5-3 8-7 11z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 11v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "services",
    label: "Services",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="7" r="3.5" stroke="currentColor" strokeWidth="2" />
        <path d="M6 20c0-3.5 2.7-6 6-6s6 2.5 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 11h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "profile",
    label: "Profile",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
        <path d="M5 21c0-4 3.1-7 7-7s7 3 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

export default function BottomNav({ activeTab, onChange }) {
  return (
    <div className="app-nav-dock-wrap">
      <nav className="app-bottom-nav" aria-label="Main navigation">
        {MAIN_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`app-nav-item${isActive ? " active" : ""}`}
              onClick={() => onChange?.(tab.id)}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="app-nav-icon-wrap">
                <span className="app-nav-icon">{tab.icon}</span>
              </span>
              <span className="app-nav-label">{tab.label}</span>
              {isActive && <span className="app-nav-indicator" aria-hidden="true" />}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
