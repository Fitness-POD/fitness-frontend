import React from "react";

export const Sparkline = ({
  points = [],
  width = 280,
  height = 60,
  stroke = "#a855f7",
  fill = "rgba(168, 85, 247, 0.18)",
  showDots = false,
}) => {
  if (!points.length) {
    return (
      <div className="cc-sparkline-empty" style={{ width, height }}>
        Not enough data yet
      </div>
    );
  }

  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const range = Math.max(1, max - min);
  const stepX = points.length > 1 ? width / (points.length - 1) : width;

  const coords = points.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - min) / range) * height;
    return [x, y];
  });

  const linePath = coords.map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`)).join(" ");
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  return (
    <svg className="cc-sparkline" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <path d={areaPath} fill={fill} />
      <path d={linePath} fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {showDots &&
        coords.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.5" fill={stroke} />)}
    </svg>
  );
};

export const BarChart = ({ points = [], width = 280, height = 90, gradient = ["#22d3ee", "#a855f7"], labels = [] }) => {
  const id = React.useId();
  if (!points.length) return <div className="cc-sparkline-empty" style={{ width, height }}>No data</div>;
  const max = Math.max(...points, 1);
  const barW = width / points.length;
  return (
    <svg className="cc-barchart" width={width} height={height + 18} viewBox={`0 0 ${width} ${height + 18}`}>
      <defs>
        <linearGradient id={`b-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={gradient[0]} />
          <stop offset="100%" stopColor={gradient[1]} />
        </linearGradient>
      </defs>
      {points.map((v, i) => {
        const h = (v / max) * (height - 4);
        return (
          <g key={i}>
            <rect
              x={i * barW + barW * 0.15}
              y={height - h}
              width={barW * 0.7}
              height={h}
              rx="3"
              fill={`url(#b-${id})`}
            />
            {labels[i] && (
              <text
                x={i * barW + barW / 2}
                y={height + 13}
                textAnchor="middle"
                fontSize="10"
                fill="rgba(255,255,255,0.55)"
              >
                {labels[i]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};
