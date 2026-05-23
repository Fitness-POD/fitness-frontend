import React, { useMemo } from "react";
import { Icon } from "../commandCenter/components/Primitives.jsx";
import { THEME_IMAGES } from "../constants/themeImages.js";

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function formatExperience(id) {
  const map = {
    "fresh-start": "Fresh start",
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  };
  return map[id] || id;
}

function AiDayContent({ text }) {
  const blocks = useMemo(() => {
    if (!text) return [];
    return text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const isHeader = /^#{1,3}\s/.test(line) || /^\*\*.+\*\*$/.test(line);
        const isBullet = /^[-*•]/.test(line) || /^\d+\./.test(line);
        return { id: index, line: line.replace(/\*\*/g, ""), isHeader, isBullet };
      });
  }, [text]);

  return (
    <div className="wk-day-ai-body">
      {blocks.map((block) => {
        if (block.isHeader) {
          return (
            <h4 key={block.id} className="wk-day-ai-heading">
              {block.line.replace(/^#{1,3}\s*/, "")}
            </h4>
          );
        }
        if (block.isBullet) {
          return (
            <p key={block.id} className="wk-day-ai-bullet">
              {block.line.replace(/^[-*•]\s*/, "").replace(/^\d+\.\s*/, "")}
            </p>
          );
        }
        return (
          <p key={block.id} className="wk-day-ai-line">
            {block.line}
          </p>
        );
      })}
    </div>
  );
}

function ExerciseCard({ exercise, index }) {
  const setsLabel =
    exercise.sets != null && exercise.reps
      ? `${exercise.sets} × ${exercise.reps}`
      : exercise.sets != null
        ? `${exercise.sets} sets`
        : exercise.reps
          ? `${exercise.reps} reps`
          : "As programmed";

  return (
    <article className="wk-day-exercise-card">
      <div className="wk-day-exercise-index">{String(index + 1).padStart(2, "0")}</div>
      <div className="wk-day-exercise-main">
        <h4 className="wk-day-exercise-name">{exercise.name}</h4>
        <div className="wk-day-exercise-meta">
          <span className="wk-day-chip">{setsLabel}</span>
          {exercise.notes ? <span className="wk-day-chip wk-day-chip-muted">{exercise.notes}</span> : null}
        </div>
      </div>
    </article>
  );
}

export default function WorkoutDayScreen({ day, plan, loading, error, onBack, onStartWorkout }) {
  if (loading) {
    return (
      <section className="cc-workout wk-day-screen">
        <div className="wk-day-loading">
          <div className="wk-day-loading-ring" aria-hidden="true" />
          <p>Loading your workout from the plan…</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="cc-workout wk-day-screen">
        <button type="button" className="wk-day-back" onClick={onBack}>
          <BackIcon />
          <span>Back</span>
        </button>
        <div className="wk-day-error">
          <p>{error}</p>
          <button type="button" className="wk-plan-cta" onClick={onBack}>
            Return to workouts
          </button>
        </div>
      </section>
    );
  }

  if (!day) return null;

  const hasExercises = day.exerciseCount > 0;
  const estMinutes = Math.max(25, Math.round(day.estimatedSets * 2.5));

  return (
    <section className="cc-workout wk-day-screen">
      <div
        className="wk-day-hero"
        style={{ backgroundImage: `url(${THEME_IMAGES.gymWorkout})` }}
      >
        <div className="wk-day-hero-overlay" />
        <button type="button" className="wk-day-back wk-day-back-hero" onClick={onBack}>
          <BackIcon />
        </button>

        <div className="wk-day-hero-content">
          {day.formattedDate && <span className="wk-day-date-badge">{day.formattedDate}</span>}
          <p className="wk-day-hero-eyebrow">{day.planTitle}</p>
          <h1 className="wk-day-hero-title">{day.workoutName}</h1>
          <p className="wk-day-hero-sub">{day.dayLabel}</p>
        </div>
      </div>

      <div className="wk-day-body">
        <div className="wk-day-stats">
          <div className="wk-day-stat">
            <span className="wk-day-stat-value">{hasExercises ? day.exerciseCount : "—"}</span>
            <span className="wk-day-stat-label">Exercises</span>
          </div>
          <div className="wk-day-stat">
            <span className="wk-day-stat-value">{hasExercises ? day.estimatedSets : "—"}</span>
            <span className="wk-day-stat-label">Sets</span>
          </div>
          <div className="wk-day-stat">
            <span className="wk-day-stat-value">~{estMinutes}</span>
            <span className="wk-day-stat-label">Minutes</span>
          </div>
        </div>

        {(day.goals?.length > 0 || day.focusAreas?.length > 0 || day.experience) && (
          <div className="wk-day-tags">
            {day.experience && (
              <span className="wk-day-tag">{formatExperience(day.experience)}</span>
            )}
            {day.goals.slice(0, 2).map((goal) => (
              <span key={goal} className="wk-day-tag">
                {goal.replace(/-/g, " ")}
              </span>
            ))}
            {day.focusAreas.slice(0, 2).map((area) => (
              <span key={area} className="wk-day-tag wk-day-tag-accent">
                {area.replace(/-/g, " ")}
              </span>
            ))}
          </div>
        )}

        {hasExercises ? (
          <div className="wk-day-exercise-list">
            <h3 className="wk-day-section-title">Today&apos;s exercises</h3>
            {day.exercises.map((exercise, index) => (
              <ExerciseCard key={`${exercise.name}-${index}`} exercise={exercise} index={index} />
            ))}
          </div>
        ) : day.showFullAiPlan ? (
          <div className="wk-day-exercise-list">
            <h3 className="wk-day-section-title">
              <Icon name="sparkles" size={18} /> AI program
            </h3>
            <AiDayContent text={day.aiDaySection || day.fullAiPlan} />
          </div>
        ) : (
          <div className="wk-day-empty">
            <p>No exercises listed for this day yet. Edit your plan or regenerate with AI.</p>
          </div>
        )}

        {plan?.creationMode === "guided" && day.aiDaySection && hasExercises && (
          <details className="wk-day-coach-notes">
            <summary>Coach notes</summary>
            <AiDayContent text={day.aiDaySection} />
          </details>
        )}

        <div className="wk-day-footer">
          <button type="button" className="cc-cta cc-cta-primary wk-day-start-btn" onClick={onStartWorkout}>
            Start workout
          </button>
          <button type="button" className="cc-cta cc-cta-ghost wk-day-secondary-btn" onClick={onBack}>
            Back to schedule
          </button>
        </div>
      </div>
    </section>
  );
}
