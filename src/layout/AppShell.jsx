import React, { useEffect, useMemo, useRef, useState } from "react";
import BottomNav from "../components/BottomNav.jsx";
import FitVerseLogo from "../components/FitVerseLogo.jsx";
import { TAB_BACKGROUNDS } from "../constants/themeImages.js";
import { Modal } from "../commandCenter/components/Primitives.jsx";
import ProfilePage from "../pages/ProfilePage.jsx";

const FITNESS_IDENTITY_LABELS = {
  weight_loss: "Weight loss",
  athlete: "Athlete",
  muscle_building: "Muscle building",
};

const formatTier = (tier) => {
  const normalized = String(tier || "free").trim();
  if (!normalized) return "FitVerse";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
};

const getInitials = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "FV";

const getUserSubtitle = (user) => {
  const tier = formatTier(user?.subscriptionTier);
  const identity = FITNESS_IDENTITY_LABELS[user?.fitnessIdentity];
  return identity ? `${tier} member · ${identity}` : `${tier} member`;
};

export default function AppShell({
  activeTab,
  onTabChange,
  onLogout,
  user,
  profileProps,
  hideNav = false,
  immersive = false,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef(null);
  const bgImage = TAB_BACKGROUNDS[activeTab] || TAB_BACKGROUNDS.home;
  const displayName = useMemo(() => user?.name?.trim() || "FitVerse User", [user]);
  const displaySubtitle = useMemo(() => getUserSubtitle(user), [user]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [activeTab]);

  const handleOpenProfile = () => {
    setProfileOpen(true);
    setMenuOpen(false);
  };

  const handleProfileNavigate = (tab) => {
    setProfileOpen(false);
    onTabChange?.(tab);
  };

  return (
    <div className={`app-shell${immersive ? " immersive" : ""}`}>
      <div
        className="app-shell-bg"
        style={!immersive && bgImage ? { backgroundImage: `url(${bgImage})` } : undefined}
      />
      <div className="app-shell-bg-scrim" aria-hidden="true" />

      <header className="app-shell-header">
        <div className="app-shell-brand">
          <FitVerseLogo className="app-shell-logo" />
        </div>
        <div className="app-shell-actions">
          {user ? (
            <div className="app-shell-user-menu" ref={menuRef}>
              <button
                type="button"
                className={`app-shell-user-trigger${menuOpen ? " is-open" : ""}`}
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="app-shell-user-avatar" aria-hidden="true">
                  {getInitials(displayName)}
                </span>
                <span className="app-shell-user-copy">
                  <span className="app-shell-user-name">{displayName}</span>
                  <span className="app-shell-user-role">{displaySubtitle}</span>
                </span>
                <svg
                  className={`app-shell-user-chevron${menuOpen ? " is-open" : ""}`}
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {menuOpen && (
                <div className="app-shell-user-dropdown" role="menu" aria-label="User menu">
                  <button type="button" className="app-shell-user-option" onClick={handleOpenProfile} role="menuitem">
                    My profile
                  </button>
                  <button
                    type="button"
                    className="app-shell-user-option danger"
                    onClick={onLogout}
                    role="menuitem"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button type="button" className="app-shell-logout" onClick={onLogout}>
              Logout
            </button>
          )}
        </div>
      </header>

      <main className={`app-shell-main${hideNav ? " full" : ""}${immersive ? " immersive" : ""}`}>
        {children}
      </main>

      {!hideNav && (
        <BottomNav activeTab={activeTab} onChange={onTabChange} />
      )}

      <Modal open={profileOpen} onClose={() => setProfileOpen(false)} title="My profile" size="lg">
        <ProfilePage
          user={user}
          inModal
          onNavigateTab={handleProfileNavigate}
          {...profileProps}
        />
      </Modal>
    </div>
  );
}
