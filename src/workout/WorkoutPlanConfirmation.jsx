import React from "react";
import { createPortal } from "react-dom";
import { Icon } from "../commandCenter/components/Primitives.jsx";
import { buildPlanConfirmationSummary } from "./planConfirmationUtils.js";

function CheckBadge() {
  return (
    <div className="wk-plan-confirm-badge" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="32" height="32" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M8 12.5l2.5 2.5 5-5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function WorkoutPlanConfirmation({
  draft,
  plan,
  saveFailed = false,
  onClose,
  onStartWorkout,
}) {
  const summary = buildPlanConfirmationSummary(draft, plan);
  const firstDay = summary.schedule[0];

  const content = (
    <div className="wk-plan-created-overlay" role="presentation" onClick={onClose}>
      <section
        className="wk-plan-created-sheet"
        role="dialog"
        aria-labelledby="wk-plan-created-title"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="wk-plan-close wk-plan-close-sheet" onClick={onClose} aria-label="Close">
          ×
        </button>

        <CheckBadge />
        <p className="wk-plan-created-eyebrow">Plan created</p>
        <h2 id="wk-plan-created-title" className="wk-plan-created-title">
          {summary.title}
        </h2>
        <p className="wk-plan-created-subtitle">
          {summary.isManual
            ? "Your custom workout schedule is saved and ready to follow."
            : "FitVerse AI built a personalized program from your answers."}
        </p>

        {saveFailed && (
          <p className="wk-plan-created-warning" role="alert">
            Plan preview ready — cloud sync failed. Your schedule is shown below; try saving again from overview.
          </p>
        )}

        <div className="wk-plan-created-stats">
          <div className="wk-plan-created-stat">
            <strong>{summary.trainingDaysCount}</strong>
            <span>Training days</span>
          </div>
          <div className="wk-plan-created-stat">
            <strong>{summary.totalExercises || "—"}</strong>
            <span>Exercises</span>
          </div>
          <div className="wk-plan-created-stat">
            <strong>{summary.totalSets || "—"}</strong>
            <span>Total sets</span>
          </div>
        </div>

        <div className="wk-plan-created-tags">
          <span className={`wk-plan-created-tag${summary.isManual ? "" : " ai"}`}>
            {summary.isManual ? (
              <>
                <Icon name="target" size={12} /> {summary.modeLabel}
              </>
            ) : (
              <>
                <Icon name="sparkles" size={12} /> {summary.modeLabel}
              </>
            )}
          </span>
          {summary.experience && (
            <span className="wk-plan-created-tag">{summary.experience}</span>
          )}
          {summary.goals.slice(0, 2).map((goal) => (
            <span key={goal} className="wk-plan-created-tag">
              {goal}
            </span>
          ))}
        </div>

        {summary.recoveryLabels.length > 0 && (
          <p className="wk-plan-created-recovery">
            Recovery: {summary.recoveryLabels.join(", ")}
          </p>
        )}

        <div className="wk-plan-created-schedule">
          <h3 className="wk-plan-created-schedule-title">Weekly schedule</h3>
          <ul className="wk-plan-created-day-list">
            {summary.schedule.map((day) => (
              <li key={day.dayId} className="wk-plan-created-day">
                <div className="wk-plan-created-day-head">
                  <span className="wk-plan-created-day-label">{day.dayLabel}</span>
                  <span className="wk-plan-created-day-name">{day.workoutName}</span>
                </div>
                {day.exerciseCount > 0 ? (
                  <>
                    <p className="wk-plan-created-day-meta">
                      {day.exerciseCount} exercise{day.exerciseCount === 1 ? "" : "s"} · {day.totalSets} sets
                    </p>
                    <ul className="wk-plan-created-exercise-list">
                      {day.exercises.slice(0, 4).map((ex) => (
                        <li key={ex.name}>
                          {ex.name}
                          <span>
                            {ex.sets}×{ex.reps}
                          </span>
                        </li>
                      ))}
                      {day.exercises.length > 4 && (
                        <li className="wk-plan-created-more">
                          +{day.exercises.length - 4} more
                        </li>
                      )}
                    </ul>
                  </>
                ) : summary.hasAiPlan ? (
                  <p className="wk-plan-created-day-meta ai">
                    AI-generated session — open the day to view full details
                  </p>
                ) : (
                  <p className="wk-plan-created-day-meta muted">No exercises added yet</p>
                )}
              </li>
            ))}
          </ul>
        </div>

        {summary.focusAreas.length > 0 && (
          <p className="wk-plan-created-focus">
            Focus: {summary.focusAreas.join(" · ")}
          </p>
        )}

        <div className="wk-plan-created-actions">
          {summary.firstTrainingDayId && onStartWorkout && !saveFailed && (
            <button
              type="button"
              className="wk-plan-cta"
              onClick={() =>
                onStartWorkout({
                  planId: summary.savedPlanId,
                  dayId: summary.firstTrainingDayId,
                })
              }
            >
              {firstDay
                ? `Start ${firstDay.dayLabel}'s workout`
                : "Start first workout"}
            </button>
          )}
          <button type="button" className="wk-plan-cta-secondary" onClick={onClose}>
            Back to overview
          </button>
        </div>
      </section>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
}
