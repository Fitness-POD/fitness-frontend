import React from "react";

function PlanParagraphs({ text }) {
  if (!text) return null;
  return (
    <div className="wk-builder-ai-body">
      {text.split("\n").map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <br key={`sp-${index}`} />;
        return <p key={`ln-${index}`}>{trimmed.replace(/^\*\*(.+?)\*\*/g, "$1")}</p>;
      })}
    </div>
  );
}

/**
 * Shows AI-generated plan (guided flow) or manual setup summary.
 */
export default function WorkoutBuilderShell({ draft, saving, onBack }) {
  const trainingCount = draft?.trainingDays?.length ?? 0;
  const hasAiPlan = Boolean(draft?.aiPlan);
  const isSaved = Boolean(draft?._id);
  const focusDay = draft?.focusDay;

  return (
    <section className="wk-builder-shell">
      <div className="wk-builder-shell-inner">
        {saving && <p className="wk-builder-meta">Saving your plan…</p>}
        {!saving && isSaved && (
          <p className="wk-builder-meta wk-builder-saved">Saved to your account</p>
        )}
        {focusDay && (
          <>
            <p className="wk-builder-eyebrow">{focusDay.dayLabel}</p>
            <h2 className="wk-builder-title">{focusDay.workoutName || "Workout day"}</h2>
            {focusDay.exercises?.length > 0 && (
              <ul className="wk-builder-schedule">
                <li className="wk-builder-schedule-day">
                  <ul>
                    {focusDay.exercises.map((ex) => (
                      <li key={ex.name}>{ex.name}</li>
                    ))}
                  </ul>
                </li>
              </ul>
            )}
          </>
        )}

        {!focusDay && hasAiPlan ? (
          <>
            <p className="wk-builder-eyebrow">FitBuddy AI plan</p>
            <h2 className="wk-builder-title">Your personalized workout plan</h2>
            {draft.specialEvent && (
              <p className="wk-builder-meta">
                Event focus: <strong>{draft.specialEvent}</strong>
              </p>
            )}
            <PlanParagraphs text={draft.aiPlan} />
          </>
        ) : !focusDay ? (
          <>
            <p className="wk-builder-eyebrow">Workout builder</p>
            <h2 className="wk-builder-title">
              {draft?.planName ? draft.planName : "Your workout schedule"}
            </h2>
            <p className="wk-builder-desc">
              {trainingCount > 0
                ? `${trainingCount} training day${trainingCount === 1 ? "" : "s"} in your plan.`
                : "Plan setup is complete."}
            </p>
            {draft?.weeklySchedule?.length > 0 && (
              <ul className="wk-builder-schedule">
                {draft.weeklySchedule.map((day) => (
                  <li key={day.dayId} className="wk-builder-schedule-day">
                    <strong>{day.dayLabel || day.dayId}</strong>
                    {day.workoutName ? ` — ${day.workoutName}` : ""}
                    {day.exercises?.length > 0 && (
                      <ul>
                        {day.exercises.map((ex) => (
                          <li key={`${day.dayId}-${ex.name}`}>{ex.name}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : null}
        <button type="button" className="wk-link-btn" onClick={onBack}>
          ← Back to workouts
        </button>
      </div>
    </section>
  );
}
