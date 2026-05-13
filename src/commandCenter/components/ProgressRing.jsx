import React from "react";

export const ProgressRing = ({
  value = 0,
  goal = 100,
  size = 140,
  stroke = 12,
  gradient = ["#a855f7", "#22d3ee"],
  label = "",
  sublabel = "",
  unit = "",
}) => {
  const pct = Math.min(1, goal > 0 ? value / goal : 0);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * pct;
  const id = React.useId();

  return (
    <div className="cc-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <linearGradient id={`g-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={gradient[0]} />
            <stop offset="100%" stopColor={gradient[1]} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#g-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dasharray 0.6s cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </svg>
      <div className="cc-ring-center">
        <div className="cc-ring-value">
          {value}
          {unit && <span className="cc-ring-unit">{unit}</span>}
        </div>
        {label && <div className="cc-ring-label">{label}</div>}
        {sublabel && <div className="cc-ring-sub">{sublabel}</div>}
      </div>
    </div>
  );
};
