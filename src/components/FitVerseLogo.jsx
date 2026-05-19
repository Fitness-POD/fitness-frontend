const LOGO_ICON = `${process.env.PUBLIC_URL}/fitverse-ai-icon.png`;
const LOGO_FULL = `${process.env.PUBLIC_URL}/fitverse-ai-logo.png`;

export default function FitVerseLogo({
  variant = "nav",
  className = "",
  onNavigate,
}) {
  const handleClick = (e) => {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate();
  };

  if (variant === "full") {
    return (
      <a
        className={`fv-logo fv-logo--full ${className}`.trim()}
        href="#home"
        onClick={handleClick}
        aria-label="FitVerse AI — Home"
      >
        <img
          className="fv-logo-full-img"
          src={LOGO_FULL}
          alt="FitVerse AI"
          width={220}
          height={56}
          decoding="async"
        />
      </a>
    );
  }

  const compact = variant === "icon";

  return (
    <a
      className={`fv-logo ${compact ? "fv-logo--icon-only" : ""} ${className}`.trim()}
      href="#home"
      onClick={handleClick}
      aria-label="FitVerse AI — Home"
    >
      <span className="fv-logo-mark">
        <img src={LOGO_ICON} alt="" width={36} height={36} decoding="async" />
      </span>
      {!compact && (
        <span className="fv-logo-text">
          FitVerse <span className="fv-logo-ai">AI</span>
        </span>
      )}
    </a>
  );
}
