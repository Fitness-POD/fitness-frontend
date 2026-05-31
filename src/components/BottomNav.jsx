import React, { useMemo } from "react";
import { useFeatureFlags } from "../features/FeatureFlagsContext.jsx";
import { TAB_FEATURE_MAP } from "../features/featureCatalog.js";

export const MAIN_TABS = [
  {
    id: "home",
    label: "Home",
    feature: TAB_FEATURE_MAP.home,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 10.2L12 4l8 6.2V19a1.5 1.5 0 01-1.5 1.5H15v-5.5H9V20.5H5.5A1.5 1.5 0 014 19V10.2z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "fitness",
    label: "Fitness",
    feature: TAB_FEATURE_MAP.fitness,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 7v10M3 9v6M9 9v6M18 7v10M15 9v6M21 9v6M3 12h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "chatbot",
    label: "AI Coach",
    feature: TAB_FEATURE_MAP.chatbot,
    featured: true,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3a9 9 0 00-9 9c0 4.1 2.6 7.6 6.3 9v2.7l3.2-1.8c.5.1 1 .1 1.5.1a9 9 0 000-18z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M9 10h.01M15 10h.01M9.5 14a3 3 0 004 0" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M17 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    id: "nutrition",
    label: "Nutrition",
    feature: TAB_FEATURE_MAP.nutrition,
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
    feature: TAB_FEATURE_MAP.services,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="7" r="3.5" stroke="currentColor" strokeWidth="2" />
        <path d="M6 20c0-3.5 2.7-6 6-6s6 2.5 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M4 11h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
];

function NavItem({ tab, isActive, onChange }) {
  if (tab.featured) {
    return (
      <button
        type="button"
        className={`app-nav-item app-nav-item--featured${isActive ? " active" : ""}`}
        onClick={() => onChange?.(tab.id)}
        aria-current={isActive ? "page" : undefined}
        aria-label="FitBuddy AI Coach"
      >
        <span className="app-nav-featured-glow" aria-hidden="true" />
        <span className="app-nav-icon-wrap app-nav-icon-wrap--featured">
          <span className="app-nav-icon">{tab.icon}</span>
        </span>
        <span className="app-nav-label app-nav-label--featured">{tab.label}</span>
      </button>
    );
  }

  return (
    <button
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
}

export default function BottomNav({ activeTab, onChange }) {
  const { isEnabled } = useFeatureFlags();

  const visibleTabs = useMemo(
    () => MAIN_TABS.filter((tab) => !tab.feature || isEnabled(tab.feature)),
    [isEnabled]
  );

  return (
    <div className="app-nav-dock-wrap">
      <nav className="app-bottom-nav" aria-label="Main navigation">
        {visibleTabs.map((tab) => (
          <NavItem key={tab.id} tab={tab} isActive={activeTab === tab.id} onChange={onChange} />
        ))}
      </nav>
    </div>
  );
}
