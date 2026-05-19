import React from "react";
import "./workout.css";

const PROGRESS_LABELS = {
  stronger: "🔥 Stronger",
  same: "⚡ Same",
  recovery: "😴 Recovery needed",
};

export default function WorkoutSummary({ result, identity, onClose }) {
  const summary = result?.summary || {};
  const progress = PROGRESS_LABELS[result?.progressIndicator] || "⚡ Same";

  const showVolume = identity !== "weight_loss";
  const showPrs = identity === "muscle_building" || identity === "beast";

  return (
    <div className="wk-summary-overlay" role="dialog" aria-modal="true">
      <div className="wk-summary-sheet">
        <h2>Workout complete</h2>
        <p className="wk-progress-badge">{progress}</p>
        <p style={{ color: "rgba(255,255,255,0.75)", margin: 0 }}>{summary.aiFeedback}</p>

        <div className="wk-summary-stats">
          <div className="wk-summary-stat">
            <strong>{summary.caloriesEstimate ?? "—"}</strong>
            <span>Calories est.</span>
          </div>
          <div className="wk-summary-stat">
            <strong>{summary.streak ?? 0}</strong>
            <span>Day streak</span>
          </div>
          {showVolume && (
            <div className="wk-summary-stat">
              <strong>{summary.totalVolume ? `${Math.round(summary.totalVolume)}kg` : "—"}</strong>
              <span>Total volume</span>
            </div>
          )}
          {showPrs && (
            <div className="wk-summary-stat">
              <strong>{summary.prCount ?? 0}</strong>
              <span>New PRs</span>
            </div>
          )}
          {summary.strongestExercise && (
            <div className="wk-summary-stat" style={{ gridColumn: "1 / -1" }}>
              <strong style={{ fontSize: "1rem" }}>{summary.strongestExercise}</strong>
              <span>Strongest lift today</span>
            </div>
          )}
        </div>

        {result?.xpEarned != null && (
          <p style={{ textAlign: "center", color: "#a3ff4d", margin: "0 0 1rem" }}>
            +{result.xpEarned} XP
          </p>
        )}

        <button type="button" className="wk-start-btn" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
