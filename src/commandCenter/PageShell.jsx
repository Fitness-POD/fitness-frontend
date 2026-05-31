import React, { useCallback, useEffect, useRef, useState } from "react";
import "./commandCenter.css";

export const useToast = () => {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  useEffect(() => () => timer.current && clearTimeout(timer.current), []);

  const notify = useCallback((message, tone = "danger") => {
    setToast({ message, tone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  return { toast, notify };
};

export const PageShell = ({
  title,
  subtitle,
  emoji = "⚡",
  brand = "FitVerse AI",
  brandGradient,
  onBack,
  onLogout,
  topNav,
  toast,
  embedded = false,
  children,
}) => {
  if (embedded) {
    return (
      <div className="cc-embedded">
        {topNav && <nav className="cc-tabs cc-tabs-prominent cc-tabs-embedded">{topNav}</nav>}
        <div className="cc-main cc-main-embedded">{children}</div>
        {toast && (
          <div className={`cc-toast cc-toast-${toast.tone}`}>{toast.message}</div>
        )}
      </div>
    );
  }

  return (
    <div className="cc-root">
      <div className="cc-bg" />
      <div className="cc-bg-glow" />

      <header className="cc-header">
        <div className="cc-header-left">
          <button className="cc-back" onClick={onBack} aria-label="Back to home">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="cc-brand">
            <span
              className="cc-brand-mark"
              style={brandGradient ? { background: brandGradient } : undefined}
            >
              {emoji}
            </span>
            <div>
              <div className="cc-brand-name">{title}</div>
              {subtitle && <div className="cc-brand-sub">{subtitle}</div>}
            </div>
          </div>
        </div>
        <button className="cc-logout" onClick={onLogout}>Logout</button>
      </header>

      {topNav && <nav className="cc-tabs cc-tabs-prominent">{topNav}</nav>}

      <main className="cc-main">{children}</main>

      {toast && (
        <div className={`cc-toast cc-toast-${toast.tone}`}>{toast.message}</div>
      )}
    </div>
  );
};

export default PageShell;
