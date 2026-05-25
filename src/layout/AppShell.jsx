import React from "react";
import BottomNav from "../components/BottomNav.jsx";
import { TAB_BACKGROUNDS } from "../constants/themeImages.js";
import { useFeatureFlags } from "../features/FeatureFlagsContext.jsx";

export default function AppShell({
  activeTab,
  onTabChange,
  onLogout,
  onOpenChat,
  hideNav = false,
  immersive = false,
  children,
}) {
  const { isEnabled } = useFeatureFlags();
  const bgImage = TAB_BACKGROUNDS[activeTab] || TAB_BACKGROUNDS.home;
  const showAiCoach = onOpenChat && isEnabled("ai.fitbuddy");

  return (
    <div className={`app-shell${immersive ? " immersive" : ""}`}>
      <div
        className="app-shell-bg"
        style={!immersive && bgImage ? { backgroundImage: `url(${bgImage})` } : undefined}
      />
      <div className="app-shell-bg-scrim" aria-hidden="true" />

      <header className="app-shell-header">
        <div className="app-shell-brand">
          <span className="app-shell-brand-text">
            Fit<span className="brand-lime">Pod</span>
          </span>
        </div>
        <div className="app-shell-actions">
          {showAiCoach && (
            <button type="button" className="app-shell-ai-btn" onClick={onOpenChat} aria-label="Open FitBuddy AI">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
                <path d="M12 3a9 9 0 00-9 9c0 4.1 2.6 7.6 6.3 9v2.7l3.2-1.8c.5.1 1 .1 1.5.1a9 9 0 000-18z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
              </svg>
              <span>AI Coach</span>
            </button>
          )}
          <button type="button" className="app-shell-logout" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className={`app-shell-main${hideNav ? " full" : ""}${immersive ? " immersive" : ""}`}>
        {children}
      </main>

      {!hideNav && (
        <BottomNav activeTab={activeTab} onChange={onTabChange} />
      )}
    </div>
  );
}
