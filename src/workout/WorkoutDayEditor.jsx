import React, { useMemo, useState } from "react";

const SAMPLE_EXERCISES = [
  "Barbell Hip Thrust",
  "Barbell Squat",
  "Romanian Deadlift",
  "Leg Press",
  "Walking Lunge",
  "Calf Raise",
  "Bench Press",
  "Lat Pulldown",
  "Plank",
];

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path
        d="M4 6h16M4 12h10M4 18h16M7 6v.01M13 12v.01M7 18v.01"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="17" cy="12" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="7" cy="6" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="7" cy="18" r="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 20l-3-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function WorkoutDayEditor({
  dayLabel,
  workoutName,
  exercises,
  progress,
  onBack,
  onWorkoutNameChange,
  onExercisesChange,
  onFinish,
  isLastDay,
}) {
  const [search, setSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return SAMPLE_EXERCISES.filter(
      (name) => name.toLowerCase().includes(q) && !exercises.includes(name)
    ).slice(0, 6);
  }, [search, exercises]);

  const addExercise = (name) => {
    const trimmed = name.trim();
    if (!trimmed || exercises.includes(trimmed)) return;
    onExercisesChange([...exercises, trimmed]);
    setSearch("");
    setShowSuggestions(false);
  };

  const removeExercise = (name) => {
    onExercisesChange(exercises.filter((item) => item !== name));
  };

  const canFinish = exercises.length > 0;

  return (
    <section className="wk-plan-flow wk-day-editor">
      <div className="wk-plan-topbar">
        <button type="button" className="wk-plan-back" onClick={onBack} aria-label="Go back">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <path
              d="M15 18l-6-6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div className="wk-plan-progress" aria-hidden="true">
          <div className="wk-plan-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="wk-plan-topbar-spacer" />
      </div>

      <div className="wk-day-editor-head">
        <h2 className="wk-day-editor-title">{dayLabel}</h2>
        <button type="button" className="wk-day-editor-settings" aria-label="Workout settings">
          <SettingsIcon />
        </button>
      </div>

      <label className="wk-day-editor-field">
        <span className="wk-day-editor-label">NAME</span>
        <input
          type="text"
          className="wk-day-editor-input"
          value={workoutName}
          onChange={(e) => onWorkoutNameChange(e.target.value)}
          placeholder="e.g. Leg day..."
        />
      </label>

      <div className="wk-day-editor-search-wrap">
        <div className="wk-day-editor-search">
          <SearchIcon />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addExercise(search);
              }
            }}
            placeholder="Barbell Hip Thrust..."
            aria-label="Search exercises"
          />
        </div>
        {showSuggestions && suggestions.length > 0 && (
          <ul className="wk-day-editor-suggestions" role="listbox">
            {suggestions.map((name) => (
              <li key={name}>
                <button type="button" onClick={() => addExercise(name)}>
                  {name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="wk-day-editor-count">
        {exercises.length} EXERCISE{exercises.length === 1 ? "" : "S"} ADDED
      </p>

      {exercises.length > 0 && (
        <ul className="wk-day-editor-list">
          {exercises.map((name) => (
            <li key={name} className="wk-day-editor-list-item">
              <span>{name}</span>
              <button type="button" onClick={() => removeExercise(name)} aria-label={`Remove ${name}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="wk-day-editor-footer">
        <button
          type="button"
          className={`wk-day-editor-finish${canFinish ? " active" : ""}`}
          disabled={!canFinish}
          onClick={onFinish}
        >
          {isLastDay ? "Finish" : "Next day"}
        </button>
      </div>
    </section>
  );
}
