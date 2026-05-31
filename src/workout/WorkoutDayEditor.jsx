import React, { useCallback, useMemo, useRef, useState } from "react";

const MUSCLE_GROUPS = [
  { id: "chest", label: "Chest", emoji: "🫁", color: "#ef4444" },
  { id: "back", label: "Back", emoji: "🔙", color: "#3b82f6" },
  { id: "shoulders", label: "Shoulders", emoji: "🎯", color: "#f97316" },
  { id: "biceps", label: "Biceps", emoji: "💪", color: "#8b5cf6" },
  { id: "triceps", label: "Triceps", emoji: "💪", color: "#a855f7" },
  { id: "quads", label: "Quads", emoji: "🦵", color: "#22c55e" },
  { id: "hamstrings", label: "Hamstrings", emoji: "🦵", color: "#14b8a6" },
  { id: "glutes", label: "Glutes", emoji: "🍑", color: "#ec4899" },
  { id: "core", label: "Core", emoji: "🧘", color: "#eab308" },
  { id: "calves", label: "Calves", emoji: "🦶", color: "#06b6d4" },
  { id: "cardio", label: "Cardio", emoji: "🏃", color: "#f43f5e" },
  { id: "full_body", label: "Full Body", emoji: "⚡", color: "#6366f1" },
];

const EXERCISE_CATALOG = [
  { name: "Barbell Bench Press", muscle: "chest", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 8 },
  { name: "Incline Dumbbell Press", muscle: "chest", equipment: "dumbbell", type: "compound", defaultSets: 3, defaultReps: 10 },
  { name: "Cable Fly", muscle: "chest", equipment: "cable", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Push Up", muscle: "chest", equipment: "bodyweight", type: "compound", defaultSets: 3, defaultReps: 15 },
  { name: "Dumbbell Fly", muscle: "chest", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Chest Dip", muscle: "chest", equipment: "bodyweight", type: "compound", defaultSets: 3, defaultReps: 10 },

  { name: "Deadlift", muscle: "back", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 5 },
  { name: "Pull Up", muscle: "back", equipment: "bodyweight", type: "compound", defaultSets: 4, defaultReps: 8 },
  { name: "Barbell Row", muscle: "back", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 8 },
  { name: "Lat Pulldown", muscle: "back", equipment: "cable", type: "compound", defaultSets: 3, defaultReps: 10 },
  { name: "Seated Cable Row", muscle: "back", equipment: "cable", type: "compound", defaultSets: 3, defaultReps: 10 },
  { name: "Dumbbell Row", muscle: "back", equipment: "dumbbell", type: "compound", defaultSets: 3, defaultReps: 10 },
  { name: "T-Bar Row", muscle: "back", equipment: "barbell", type: "compound", defaultSets: 3, defaultReps: 8 },
  { name: "Face Pull", muscle: "back", equipment: "cable", type: "isolation", defaultSets: 3, defaultReps: 15 },

  { name: "Overhead Press", muscle: "shoulders", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 8 },
  { name: "Lateral Raise", muscle: "shoulders", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 15 },
  { name: "Front Raise", muscle: "shoulders", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Rear Delt Fly", muscle: "shoulders", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 15 },
  { name: "Arnold Press", muscle: "shoulders", equipment: "dumbbell", type: "compound", defaultSets: 3, defaultReps: 10 },

  { name: "Barbell Curl", muscle: "biceps", equipment: "barbell", type: "isolation", defaultSets: 3, defaultReps: 10 },
  { name: "Hammer Curl", muscle: "biceps", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Preacher Curl", muscle: "biceps", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 10 },
  { name: "Incline Curl", muscle: "biceps", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 10 },
  { name: "Cable Curl", muscle: "biceps", equipment: "cable", type: "isolation", defaultSets: 3, defaultReps: 12 },

  { name: "Tricep Pushdown", muscle: "triceps", equipment: "cable", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Skullcrusher", muscle: "triceps", equipment: "barbell", type: "isolation", defaultSets: 3, defaultReps: 10 },
  { name: "Overhead Tricep Extension", muscle: "triceps", equipment: "dumbbell", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Close Grip Bench Press", muscle: "triceps", equipment: "barbell", type: "compound", defaultSets: 3, defaultReps: 8 },
  { name: "Tricep Dip", muscle: "triceps", equipment: "bodyweight", type: "compound", defaultSets: 3, defaultReps: 10 },

  { name: "Barbell Back Squat", muscle: "quads", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 8 },
  { name: "Leg Press", muscle: "quads", equipment: "machine", type: "compound", defaultSets: 4, defaultReps: 10 },
  { name: "Front Squat", muscle: "quads", equipment: "barbell", type: "compound", defaultSets: 3, defaultReps: 8 },
  { name: "Leg Extension", muscle: "quads", equipment: "machine", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Walking Lunge", muscle: "quads", equipment: "dumbbell", type: "compound", defaultSets: 3, defaultReps: 12 },
  { name: "Bulgarian Split Squat", muscle: "quads", equipment: "dumbbell", type: "compound", defaultSets: 3, defaultReps: 10 },
  { name: "Goblet Squat", muscle: "quads", equipment: "dumbbell", type: "compound", defaultSets: 3, defaultReps: 12 },

  { name: "Romanian Deadlift", muscle: "hamstrings", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 10 },
  { name: "Leg Curl", muscle: "hamstrings", equipment: "machine", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Good Morning", muscle: "hamstrings", equipment: "barbell", type: "compound", defaultSets: 3, defaultReps: 10 },
  { name: "Nordic Curl", muscle: "hamstrings", equipment: "bodyweight", type: "isolation", defaultSets: 3, defaultReps: 6 },

  { name: "Barbell Hip Thrust", muscle: "glutes", equipment: "barbell", type: "compound", defaultSets: 4, defaultReps: 10 },
  { name: "Glute Bridge", muscle: "glutes", equipment: "bodyweight", type: "isolation", defaultSets: 3, defaultReps: 15 },
  { name: "Cable Kickback", muscle: "glutes", equipment: "cable", type: "isolation", defaultSets: 3, defaultReps: 12 },

  { name: "Calf Raise", muscle: "calves", equipment: "machine", type: "isolation", defaultSets: 4, defaultReps: 15 },
  { name: "Seated Calf Raise", muscle: "calves", equipment: "machine", type: "isolation", defaultSets: 3, defaultReps: 15 },

  { name: "Plank", muscle: "core", equipment: "bodyweight", type: "isolation", defaultSets: 3, defaultReps: 60 },
  { name: "Hanging Leg Raise", muscle: "core", equipment: "bodyweight", type: "isolation", defaultSets: 3, defaultReps: 12 },
  { name: "Cable Woodchop", muscle: "core", equipment: "cable", type: "compound", defaultSets: 3, defaultReps: 12 },
  { name: "Ab Rollout", muscle: "core", equipment: "bodyweight", type: "isolation", defaultSets: 3, defaultReps: 10 },
  { name: "Russian Twist", muscle: "core", equipment: "bodyweight", type: "isolation", defaultSets: 3, defaultReps: 20 },

  { name: "Treadmill Run", muscle: "cardio", equipment: "machine", type: "cardio", defaultSets: 1, defaultReps: 30 },
  { name: "Rowing Machine", muscle: "cardio", equipment: "machine", type: "cardio", defaultSets: 1, defaultReps: 20 },
  { name: "Jump Rope", muscle: "cardio", equipment: "bodyweight", type: "cardio", defaultSets: 3, defaultReps: 60 },
  { name: "Battle Ropes", muscle: "cardio", equipment: "other", type: "cardio", defaultSets: 3, defaultReps: 30 },
  { name: "Burpees", muscle: "full_body", equipment: "bodyweight", type: "compound", defaultSets: 3, defaultReps: 12 },
];

const QUICK_TEMPLATES = [
  {
    id: "push",
    label: "Push Day",
    emoji: "🔥",
    desc: "Chest · Shoulders · Triceps",
    exercises: ["Barbell Bench Press", "Incline Dumbbell Press", "Overhead Press", "Lateral Raise", "Tricep Pushdown", "Cable Fly"],
  },
  {
    id: "pull",
    label: "Pull Day",
    emoji: "💪",
    desc: "Back · Biceps · Rear Delts",
    exercises: ["Deadlift", "Barbell Row", "Lat Pulldown", "Face Pull", "Barbell Curl", "Hammer Curl"],
  },
  {
    id: "legs",
    label: "Leg Day",
    emoji: "🦵",
    desc: "Quads · Hams · Glutes · Calves",
    exercises: ["Barbell Back Squat", "Romanian Deadlift", "Leg Press", "Barbell Hip Thrust", "Leg Curl", "Calf Raise"],
  },
  {
    id: "upper",
    label: "Upper Body",
    emoji: "⚡",
    desc: "Chest · Back · Shoulders · Arms",
    exercises: ["Barbell Bench Press", "Barbell Row", "Overhead Press", "Pull Up", "Barbell Curl", "Tricep Pushdown"],
  },
  {
    id: "full",
    label: "Full Body",
    emoji: "🏋️",
    desc: "Hit every muscle in one session",
    exercises: ["Barbell Back Squat", "Barbell Bench Press", "Barbell Row", "Overhead Press", "Romanian Deadlift", "Plank"],
  },
  {
    id: "hiit",
    label: "HIIT Circuit",
    emoji: "🔥",
    desc: "Burn fat · Build endurance",
    exercises: ["Burpees", "Jump Rope", "Push Up", "Walking Lunge", "Russian Twist", "Battle Ropes"],
  },
];

const EQUIPMENT_ICON = {
  barbell: "🏋️",
  dumbbell: "🔩",
  cable: "⛓️",
  machine: "⚙️",
  bodyweight: "🤸",
  kettlebell: "🔔",
  other: "🔧",
};

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 20l-3-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path d="M4 6h16M4 12h10M4 18h16M7 6v.01M13 12v.01M7 18v.01"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="17" cy="12" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="7" cy="6" r="2" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="7" cy="18" r="2" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function MiniStepper({ value, onChange, min = 0, step = 1, label }) {
  return (
    <div className="wk-de-mini-stepper">
      <span className="wk-de-mini-stepper-label">{label}</span>
      <div className="wk-de-mini-stepper-controls">
        <button type="button" onClick={() => onChange(Math.max(min, value - step))}>−</button>
        <span className="wk-de-mini-stepper-val">{value}</span>
        <button type="button" onClick={() => onChange(value + step)}>+</button>
      </div>
    </div>
  );
}

function MuscleCoverage({ exercises }) {
  const coverage = useMemo(() => {
    const counts = {};
    exercises.forEach((ex) => {
      const catalogEntry = EXERCISE_CATALOG.find((c) => c.name === ex.name);
      const muscle = catalogEntry?.muscle || ex.muscle || "full_body";
      counts[muscle] = (counts[muscle] || 0) + 1;
    });
    return MUSCLE_GROUPS.filter((m) => counts[m.id]).map((m) => ({
      ...m,
      count: counts[m.id],
    }));
  }, [exercises]);

  if (!coverage.length) return null;

  const max = Math.max(...coverage.map((c) => c.count));

  return (
    <div className="wk-de-coverage">
      <h4 className="wk-de-coverage-title">Muscle coverage</h4>
      <div className="wk-de-coverage-bars">
        {coverage.map((m) => (
          <div key={m.id} className="wk-de-coverage-row">
            <span className="wk-de-coverage-label">{m.emoji} {m.label}</span>
            <div className="wk-de-coverage-bar-track">
              <div
                className="wk-de-coverage-bar-fill"
                style={{
                  width: `${(m.count / max) * 100}%`,
                  background: m.color,
                }}
              />
            </div>
            <span className="wk-de-coverage-count">{m.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DurationEstimate({ exercises }) {
  const totalMinutes = useMemo(() => {
    let mins = 0;
    exercises.forEach((ex) => {
      const sets = ex.sets || 3;
      const rest = ex.rest || 90;
      const timePerSet = 45;
      mins += (sets * timePerSet + (sets - 1) * rest) / 60;
    });
    return Math.round(mins);
  }, [exercises]);

  if (!exercises.length) return null;

  return (
    <div className="wk-de-duration">
      <span className="wk-de-duration-icon">⏱️</span>
      <span>~{totalMinutes} min</span>
      <span className="wk-de-duration-detail">
        {exercises.length} exercise{exercises.length !== 1 ? "s" : ""} ·{" "}
        {exercises.reduce((s, e) => s + (e.sets || 3), 0)} total sets
      </span>
    </div>
  );
}

export default function WorkoutDayEditor({
  dayLabel,
  workoutName,
  exercises,
  progress,
  dayIndex = 0,
  totalDays = 1,
  onBack,
  onWorkoutNameChange,
  onExercisesChange,
  onFinish,
  isLastDay,
}) {
  const [view, setView] = useState("builder");
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("");
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [showTemplates, setShowTemplates] = useState(!exercises.length);
  const listRef = useRef(null);

  const enrichedExercises = useMemo(() =>
    exercises.map((ex) => {
      if (typeof ex === "string") {
        const catalog = EXERCISE_CATALOG.find((c) => c.name === ex);
        return {
          name: ex,
          muscle: catalog?.muscle || "full_body",
          equipment: catalog?.equipment || "bodyweight",
          type: catalog?.type || "compound",
          sets: catalog?.defaultSets || 3,
          reps: catalog?.defaultReps || 10,
          rest: 90,
          notes: "",
          supersetGroup: null,
        };
      }
      return ex;
    }),
    [exercises]
  );

  const catalogResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    const added = new Set(enrichedExercises.map((e) => e.name));
    return EXERCISE_CATALOG.filter((ex) => {
      if (added.has(ex.name)) return false;
      if (muscleFilter && ex.muscle !== muscleFilter) return false;
      if (q && !ex.name.toLowerCase().includes(q) && !ex.muscle.includes(q) && !ex.equipment.includes(q)) return false;
      return true;
    });
  }, [search, muscleFilter, enrichedExercises]);

  const updateExercise = useCallback((index, patch) => {
    const updated = enrichedExercises.map((ex, i) =>
      i === index ? { ...ex, ...patch } : ex
    );
    onExercisesChange(updated);
  }, [enrichedExercises, onExercisesChange]);

  const addFromCatalog = useCallback((catalogEx) => {
    const newEx = {
      name: catalogEx.name,
      muscle: catalogEx.muscle,
      equipment: catalogEx.equipment,
      type: catalogEx.type,
      sets: catalogEx.defaultSets || 3,
      reps: catalogEx.defaultReps || 10,
      rest: 90,
      notes: "",
      supersetGroup: null,
    };
    onExercisesChange([...enrichedExercises, newEx]);
    setView("builder");
    setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }), 100);
  }, [enrichedExercises, onExercisesChange]);

  const addCustomExercise = useCallback((name) => {
    if (!name.trim()) return;
    const newEx = {
      name: name.trim(),
      muscle: muscleFilter || "full_body",
      equipment: "bodyweight",
      type: "compound",
      sets: 3,
      reps: 10,
      rest: 90,
      notes: "",
      supersetGroup: null,
    };
    onExercisesChange([...enrichedExercises, newEx]);
    setSearch("");
    setView("builder");
  }, [enrichedExercises, onExercisesChange, muscleFilter]);

  const removeExercise = useCallback((index) => {
    onExercisesChange(enrichedExercises.filter((_, i) => i !== index));
    if (expandedIndex === index) setExpandedIndex(null);
    else if (expandedIndex > index) setExpandedIndex(expandedIndex - 1);
  }, [enrichedExercises, onExercisesChange, expandedIndex]);

  const moveExercise = useCallback((index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= enrichedExercises.length) return;
    const copy = [...enrichedExercises];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onExercisesChange(copy);
    setExpandedIndex(target);
  }, [enrichedExercises, onExercisesChange]);

  const applyTemplate = useCallback((template) => {
    const newExercises = template.exercises.map((name) => {
      const catalog = EXERCISE_CATALOG.find((c) => c.name === name);
      return {
        name,
        muscle: catalog?.muscle || "full_body",
        equipment: catalog?.equipment || "bodyweight",
        type: catalog?.type || "compound",
        sets: catalog?.defaultSets || 3,
        reps: catalog?.defaultReps || 10,
        rest: 90,
        notes: "",
        supersetGroup: null,
      };
    });
    onExercisesChange(newExercises);
    onWorkoutNameChange(template.label);
    setShowTemplates(false);
  }, [onExercisesChange, onWorkoutNameChange]);

  const toggleSuperset = useCallback((index) => {
    const current = enrichedExercises[index];
    if (current.supersetGroup) {
      updateExercise(index, { supersetGroup: null });
    } else if (index < enrichedExercises.length - 1) {
      const groupId = `ss-${Date.now()}`;
      const updated = enrichedExercises.map((ex, i) => {
        if (i === index || i === index + 1) return { ...ex, supersetGroup: groupId };
        return ex;
      });
      onExercisesChange(updated);
    }
  }, [enrichedExercises, updateExercise, onExercisesChange]);

  const canFinish = enrichedExercises.length > 0;

  if (view === "catalog") {
    return (
      <section className="wk-plan-flow wk-day-editor">
        <div className="wk-plan-topbar">
          <button type="button" className="wk-plan-back" onClick={() => setView("builder")} aria-label="Back to builder">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <div className="wk-plan-progress"><div className="wk-plan-progress-fill" style={{ width: `${progress}%` }} /></div>
          <div className="wk-plan-topbar-spacer" />
        </div>

        <h2 className="wk-de-catalog-title">Add Exercise</h2>

        <div className="wk-day-editor-search-wrap">
          <div className="wk-day-editor-search">
            <SearchIcon />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && search.trim() && !catalogResults.length) {
                  e.preventDefault();
                  addCustomExercise(search);
                }
              }}
              placeholder="Search 60+ exercises or type a custom one…"
              autoFocus
            />
          </div>
        </div>

        <div className="wk-de-muscle-filter">
          <button
            type="button"
            className={`wk-de-muscle-chip${!muscleFilter ? " active" : ""}`}
            onClick={() => setMuscleFilter("")}
          >
            All
          </button>
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`wk-de-muscle-chip${muscleFilter === m.id ? " active" : ""}`}
              onClick={() => setMuscleFilter(muscleFilter === m.id ? "" : m.id)}
              style={muscleFilter === m.id ? { borderColor: m.color, color: m.color } : undefined}
            >
              {m.emoji} {m.label}
            </button>
          ))}
        </div>

        <div className="wk-de-catalog-list">
          {catalogResults.length > 0 ? catalogResults.map((ex) => {
            const mg = MUSCLE_GROUPS.find((m) => m.id === ex.muscle);
            return (
              <button
                key={ex.name}
                type="button"
                className="wk-de-catalog-item"
                onClick={() => addFromCatalog(ex)}
              >
                <span className="wk-de-catalog-item-emoji" style={{ background: `${mg?.color || "#6366f1"}22` }}>
                  {mg?.emoji || "🏋️"}
                </span>
                <span className="wk-de-catalog-item-info">
                  <span className="wk-de-catalog-item-name">{ex.name}</span>
                  <span className="wk-de-catalog-item-meta">
                    {mg?.label} · {EQUIPMENT_ICON[ex.equipment] || ""} {ex.equipment} · {ex.type}
                  </span>
                </span>
                <span className="wk-de-catalog-item-defaults">
                  {ex.defaultSets}×{ex.defaultReps}
                </span>
                <span className="wk-de-catalog-item-add">+</span>
              </button>
            );
          }) : (
            <div className="wk-de-catalog-empty">
              {search.trim() ? (
                <>
                  <p>No match for &ldquo;{search}&rdquo;</p>
                  <button type="button" className="wk-de-catalog-custom-btn" onClick={() => addCustomExercise(search)}>
                    + Add &ldquo;{search.trim()}&rdquo; as custom exercise
                  </button>
                </>
              ) : (
                <p>Select a muscle group above to browse</p>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="wk-plan-flow wk-day-editor">
      <div className="wk-plan-topbar">
        <button type="button" className="wk-plan-back" onClick={onBack} aria-label="Go back">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none"><path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="wk-plan-progress"><div className="wk-plan-progress-fill" style={{ width: `${progress}%` }} /></div>
        <div className="wk-plan-topbar-spacer" />
      </div>

      <div className="wk-day-editor-head">
        <div>
          {totalDays > 1 && (
            <p className="wk-de-day-progress">
              Day {dayIndex + 1} of {totalDays}
            </p>
          )}
          <h2 className="wk-day-editor-title">{dayLabel}</h2>
        </div>
        <button type="button" className="wk-day-editor-settings" onClick={() => setShowTemplates(!showTemplates)}>
          <SettingsIcon />
        </button>
      </div>

      <label className="wk-day-editor-field">
        <span className="wk-day-editor-label">WORKOUT NAME</span>
        <input
          type="text"
          className="wk-day-editor-input"
          value={workoutName}
          onChange={(e) => onWorkoutNameChange(e.target.value)}
          placeholder="e.g. Push Day, Leg Burner..."
        />
      </label>

      {showTemplates && (
        <div className="wk-de-templates">
          <h4 className="wk-de-templates-title">Quick start templates</h4>
          <p className="wk-de-templates-sub">Tap to auto-fill. Customize everything after.</p>
          <div className="wk-de-templates-grid">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="wk-de-template-card"
                onClick={() => applyTemplate(tpl)}
              >
                <span className="wk-de-template-emoji">{tpl.emoji}</span>
                <span className="wk-de-template-label">{tpl.label}</span>
                <span className="wk-de-template-desc">{tpl.desc}</span>
                <span className="wk-de-template-count">{tpl.exercises.length} exercises</span>
              </button>
            ))}
          </div>
          {enrichedExercises.length > 0 && (
            <button type="button" className="wk-de-templates-dismiss" onClick={() => setShowTemplates(false)}>
              ← Back to editor
            </button>
          )}
        </div>
      )}

      {!showTemplates && (
        <>
          <DurationEstimate exercises={enrichedExercises} />

          <button type="button" className="wk-de-add-btn" onClick={() => { setView("catalog"); setSearch(""); setMuscleFilter(""); }}>
            <span className="wk-de-add-btn-icon">+</span>
            Browse &amp; add exercises
          </button>

          <p className="wk-day-editor-count">
            {enrichedExercises.length} EXERCISE{enrichedExercises.length === 1 ? "" : "S"} ADDED
          </p>

          <div className="wk-de-exercise-list" ref={listRef}>
            {enrichedExercises.map((ex, index) => {
              const mg = MUSCLE_GROUPS.find((m) => m.id === ex.muscle);
              const isExpanded = expandedIndex === index;
              const prevGroup = index > 0 ? enrichedExercises[index - 1].supersetGroup : null;
              const showSupersetLabel = ex.supersetGroup && ex.supersetGroup !== prevGroup;

              return (
                <React.Fragment key={`${ex.name}-${index}`}>
                  {showSupersetLabel && (
                    <div className="wk-de-superset-label">⚡ Superset</div>
                  )}
                  <div className={`wk-de-exercise-card${isExpanded ? " expanded" : ""}${ex.supersetGroup ? " in-superset" : ""}`}>
                    <div className="wk-de-exercise-card-head" onClick={() => setExpandedIndex(isExpanded ? null : index)}>
                      <span className="wk-de-exercise-index" style={{ background: mg?.color || "#6366f1" }}>
                        {index + 1}
                      </span>
                      <div className="wk-de-exercise-card-info">
                        <span className="wk-de-exercise-card-name">{ex.name}</span>
                        <span className="wk-de-exercise-card-meta">
                          {ex.sets}×{ex.reps} · {ex.rest}s rest · {EQUIPMENT_ICON[ex.equipment] || ""} {ex.equipment}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="wk-de-exercise-remove"
                        onClick={(e) => { e.stopPropagation(); removeExercise(index); }}
                        aria-label={`Remove ${ex.name}`}
                      >
                        ×
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="wk-de-exercise-config">
                        <div className="wk-de-config-row">
                          <MiniStepper label="Sets" value={ex.sets} onChange={(v) => updateExercise(index, { sets: v })} min={1} />
                          <MiniStepper label="Reps" value={ex.reps} onChange={(v) => updateExercise(index, { reps: v })} min={1} />
                          <MiniStepper label="Rest (s)" value={ex.rest} onChange={(v) => updateExercise(index, { rest: v })} min={0} step={15} />
                        </div>

                        <div className="wk-de-config-actions">
                          <button type="button" onClick={() => moveExercise(index, -1)} disabled={index === 0} className="wk-de-action-chip">↑ Move up</button>
                          <button type="button" onClick={() => moveExercise(index, 1)} disabled={index === enrichedExercises.length - 1} className="wk-de-action-chip">↓ Move down</button>
                          <button
                            type="button"
                            onClick={() => toggleSuperset(index)}
                            className={`wk-de-action-chip${ex.supersetGroup ? " active" : ""}`}
                            disabled={!ex.supersetGroup && index >= enrichedExercises.length - 1}
                          >
                            ⚡ {ex.supersetGroup ? "Unlink superset" : "Superset with next"}
                          </button>
                        </div>

                        <label className="wk-de-notes-field">
                          <span className="wk-day-editor-label">NOTES</span>
                          <input
                            type="text"
                            className="wk-de-notes-input"
                            value={ex.notes}
                            onChange={(e) => updateExercise(index, { notes: e.target.value })}
                            placeholder="e.g. slow eccentric, pause at bottom..."
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {enrichedExercises.length >= 2 && <MuscleCoverage exercises={enrichedExercises} />}
        </>
      )}

      <div className="wk-day-editor-footer">
        <button
          type="button"
          className={`wk-day-editor-finish${canFinish ? " active" : ""}`}
          disabled={!canFinish}
          onClick={onFinish}
        >
          {isLastDay ? "Finish & Create Plan" : "Next day →"}
        </button>
      </div>
    </section>
  );
}
