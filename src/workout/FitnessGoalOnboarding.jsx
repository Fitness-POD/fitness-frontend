import React, { useState } from "react";
import "./workout.css";

const OPTIONS = [
  { id: "weight_loss", label: "Weight Loss / Gain", emoji: "🔥", desc: "Calories, duration, simple wins" },
  { id: "athlete", label: "Athlete", emoji: "⚡", desc: "Speed, stamina, explosive training" },
  { id: "muscle_building", label: "Muscle Building / Fitness", emoji: "💪", desc: "PRs, progressive overload" },
];

export default function FitnessGoalOnboarding({ onComplete, saving }) {
  const [selected, setSelected] = useState(null);

  return (
    <div className="wk-onboard-overlay">
      <div className="wk-onboard-card">
        <h2>What describes you best?</h2>
        <p>Pick once — your workouts adapt automatically.</p>
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className="wk-identity-btn"
            disabled={saving}
            onClick={() => {
              setSelected(opt.id);
              onComplete?.(opt.id);
            }}
            style={
              selected === opt.id
                ? { borderColor: "rgba(163, 255, 77, 0.6)", background: "rgba(163, 255, 77, 0.1)" }
                : undefined
            }
          >
            {opt.emoji} {opt.label}
            <div style={{ fontSize: "0.8rem", fontWeight: 400, opacity: 0.65, marginTop: 4 }}>
              {opt.desc}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
