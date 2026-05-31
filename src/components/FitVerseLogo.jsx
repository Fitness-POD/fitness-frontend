export const BRAND_NAME = "FitVerse AI";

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

  const Tag = onNavigate ? "a" : "span";
  const linkProps = onNavigate
    ? { href: "#home", onClick: handleClick, "aria-label": `${BRAND_NAME} — Home` }
    : { "aria-label": BRAND_NAME };

  if (variant === "full") {
    return (
      <Tag
        className={`fv-logo fv-logo--full ${className}`.trim()}
        {...linkProps}
      >
        <img
          className="fv-logo-full-img"
          src={LOGO_FULL}
          alt={BRAND_NAME}
          width={220}
          height={56}
          decoding="async"
        />
      </Tag>
    );
  }

  const compact = variant === "icon";

  return (
    <Tag
      className={`fv-logo ${compact ? "fv-logo--icon-only" : ""} ${className}`.trim()}
      {...linkProps}
    >
      <span className="fv-logo-mark">
        <img src={LOGO_ICON} alt="" width={36} height={36} decoding="async" />
      </span>
      {!compact && (
        <span className="fv-logo-text">
          FitVerse <span className="fv-logo-ai">AI</span>
        </span>
      )}
    </Tag>
  );
}
