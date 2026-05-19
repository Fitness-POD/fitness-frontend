import React from "react";

/**
 * Full-bleed section with photographic background + dark overlay.
 */
export default function ImmersivePanel({
  image,
  overlay = "dark",
  align = "left",
  minHeight = "min(92vh, 720px)",
  className = "",
  children,
}) {
  return (
    <section
      className={`immersive-panel overlay-${overlay} align-${align} ${className}`.trim()}
      style={{
        "--panel-bg": `url(${image})`,
        "--panel-min-h": minHeight,
      }}
    >
      <div className="immersive-panel-bg" aria-hidden="true" />
      <div className="immersive-panel-scrim" aria-hidden="true" />
      <div className="immersive-panel-content">{children}</div>
    </section>
  );
}

export function TabHeroBanner({ eyebrow, title, subtitle, image, children }) {
  return (
    <ImmersivePanel image={image} minHeight="280px" className="tab-hero-banner" align="left">
      {eyebrow && <span className="immersive-eyebrow">{eyebrow}</span>}
      {title && <h1 className="immersive-title">{title}</h1>}
      {subtitle && <p className="immersive-subtitle">{subtitle}</p>}
      {children}
    </ImmersivePanel>
  );
}
