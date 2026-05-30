import React, { useEffect } from "react";
import { createPortal } from "react-dom";

export const StatCard = ({ icon, label, value, unit, accent, sub, onClick }) => (
  <button
    type="button"
    className={`cc-stat-card${onClick ? " is-clickable" : ""}`}
    onClick={onClick}
    style={{ "--stat-accent": accent || "linear-gradient(135deg, #a855f7, #22d3ee)" }}
  >
    <div className="cc-stat-icon">{icon}</div>
    <div className="cc-stat-meta">
      <div className="cc-stat-value">
        {value}
        {unit && <span className="cc-stat-unit">{unit}</span>}
      </div>
      <div className="cc-stat-label">{label}</div>
      {sub && <div className="cc-stat-sub">{sub}</div>}
    </div>
  </button>
);

export const XpBar = ({ current = 0, total = 100, level = 1 }) => {
  const pct = Math.min(100, Math.round((current / Math.max(1, total)) * 100));
  return (
    <div className="cc-xp">
      <div className="cc-xp-head">
        <span className="cc-xp-level">Level {level}</span>
        <span className="cc-xp-pct">
          {current} / {total} XP
        </span>
      </div>
      <div className="cc-xp-track">
        <div className="cc-xp-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const tierColors = {
  bronze: "linear-gradient(135deg, #c97f4d, #8b4513)",
  silver: "linear-gradient(135deg, #c0c0c0, #6e6e6e)",
  gold: "linear-gradient(135deg, #ffd700, #b88a00)",
  platinum: "linear-gradient(135deg, #e5e4e2, #7d7d7d)",
};

export const BadgeChip = ({ badge, compact = false }) => (
  <div
    className={`cc-badge${compact ? " cc-badge-compact" : ""}`}
    style={{ "--badge-tier": tierColors[badge.tier] || tierColors.bronze }}
    title={badge.description}
  >
    <div className="cc-badge-icon" aria-hidden="true">
      {badgeIcon(badge.icon)}
    </div>
    <div className="cc-badge-info">
      <span className="cc-badge-name">{badge.name}</span>
      {!compact && <span className="cc-badge-tier">{badge.tier}</span>}
    </div>
  </div>
);

export const Pill = ({ children, tone = "neutral" }) => (
  <span className={`cc-pill cc-pill-${tone}`}>{children}</span>
);

export const Section = ({ title, action, children, subtitle }) => (
  <section className="cc-section">
    <div className="cc-section-head">
      <div>
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const Empty = ({ icon = "✨", title = "Nothing here yet", hint }) => (
  <div className="cc-empty">
    <div className="cc-empty-icon">{icon}</div>
    <h4>{title}</h4>
    {hint && <p>{hint}</p>}
  </div>
);

export const Modal = ({ open, onClose, title, children, footer, size = "md" }) => {
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="cc-modal-overlay" onClick={onClose}>
      <div
        className={`cc-modal cc-modal-${size}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-modal-title"
      >
        <header className="cc-modal-head">
          <h3 id="cc-modal-title">{title}</h3>
          <button className="cc-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>
        <div className="cc-modal-body">{children}</div>
        {footer && <footer className="cc-modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
};

// Lightweight inline icon library so we don't pull a dep
export const Icon = ({ name, size = 18 }) => {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };
  switch (name) {
    case "dumbbell":
      return (
        <svg {...props}>
          <path d="M6 4v16M4 6v12M18 4v16M20 6v12M4 12h16" />
        </svg>
      );
    case "flame":
      return (
        <svg {...props}>
          <path d="M12 2s4 4 4 8a4 4 0 11-8 0c0-2 2-3 2-5s-2-3-2-3z M5 14a7 7 0 1014 0c0-3-3-5-3-5s-1 2-3 2-3-2-3-2-5 2-5 5z" />
        </svg>
      );
    case "trophy":
      return (
        <svg {...props}>
          <path d="M8 21h8M12 17v4M6 4h12v4a6 6 0 11-12 0V4z M4 4h2v3a2 2 0 002 2M20 4h-2v3a2 2 0 01-2 2" />
        </svg>
      );
    case "footprints":
      return (
        <svg {...props}>
          <path d="M4 16c0-2 1-3 2-3s2 1 2 3-1 4-2 4-2-2-2-4z M14 8c0-2 1-3 2-3s2 1 2 3-1 4-2 4-2-2-2-4z M6 10c-1 0-2-1-2-2s1-2 2-2 2 1 2 2-1 2-2 2z M16 18c-1 0-2-1-2-2s1-2 2-2 2 1 2 2-1 2-2 2z" />
        </svg>
      );
    case "droplet":
      return (
        <svg {...props}>
          <path d="M12 2.5s7 8 7 12.5a7 7 0 11-14 0c0-4.5 7-12.5 7-12.5z" />
        </svg>
      );
    case "moon":
      return (
        <svg {...props}>
          <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
        </svg>
      );
    case "smile":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
          <line x1="9" y1="9" x2="9.01" y2="9" />
          <line x1="15" y1="9" x2="15.01" y2="9" />
        </svg>
      );
    case "heart":
      return (
        <svg {...props}>
          <path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 000-7.8z" />
        </svg>
      );
    case "zap":
      return (
        <svg {...props}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
    case "target":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case "plus":
      return (
        <svg {...props}>
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );
    case "minus":
      return (
        <svg {...props}>
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );
    case "sparkles":
      return (
        <svg {...props}>
          <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14z" />
        </svg>
      );
    case "brain":
      return (
        <svg {...props}>
          <path d="M9.5 2A2.5 2.5 0 007 4.5v.5a3 3 0 00-2 5.7v1.6a3 3 0 002 5.7v.5A2.5 2.5 0 009.5 21h0a2.5 2.5 0 002.5-2.5V5.5A2.5 2.5 0 009.5 3z M14.5 3A2.5 2.5 0 0117 5.5v.5a3 3 0 012 5.7v1.6a3 3 0 01-2 5.7v.5a2.5 2.5 0 01-2.5 2.5h0a2.5 2.5 0 01-2.5-2.5V5.5A2.5 2.5 0 0114.5 3z" />
        </svg>
      );
    case "award":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="6" />
          <polyline points="8.21 13.89 7 22 12 19 17 22 15.79 13.88" />
        </svg>
      );
    case "x-circle":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case "star":
      return (
        <svg {...props}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
    case "check-circle":
      return (
        <svg {...props}>
          <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      );
    case "chart":
      return (
        <svg {...props}>
          <path d="M4 19V5M4 19h16" />
          <path d="M8 17V11M12 17V7M16 17v-4" />
        </svg>
      );
    case "drumstick":
      return (
        <svg {...props}>
          <path d="M15.5 2a5.5 5.5 0 015.5 5.5c0 3-2 5-3.5 5.5l-1 1c-.5 1.5-2 3-4 3a3 3 0 11-3-3c0-2 1.5-3.5 3-4l1-1C13.5 8 16 6.5 16 4a2 2 0 01-.5-2z" />
        </svg>
      );
    default:
      return null;
  }
};

const badgeIcon = (name) => <Icon name={name} size={18} />;
