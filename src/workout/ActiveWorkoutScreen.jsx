import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./workout.css";

const MUSCLE_EMOJI = {
  chest: "🫁",
  back: "🔙",
  shoulders: "🎯",
  biceps: "💪",
  triceps: "💪",
  quads: "🦵",
  hamstrings: "🦵",
  glutes: "🍑",
  calves: "🦶",
  core: "🧘",
  cardio: "🏃",
  full_body: "⚡",
};

function getSessionId(session) {
  if (!session) return "";
  return String(session._id || session.id || "");
}

function ProgressRing({ value, size = 56 }) {
  const radius = (size - 6) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size} className="wk-live-ring" aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="4"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#a3ff4d"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

function Stepper({ label, value, onChange, step = 1, min = 0, unit }) {
  return (
    <div className="wk-live-stepper">
      <span className="wk-live-stepper-label">{label}</span>
      <div className="wk-live-stepper-controls">
        <button
          type="button"
          className="wk-live-stepper-btn"
          onClick={() => onChange(Math.max(min, Number(value) - step))}
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <div className="wk-live-stepper-value">
          <input
            type="number"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(Number(e.target.value) || min)}
            aria-label={label}
          />
          {unit && <span className="wk-live-stepper-unit">{unit}</span>}
        </div>
        <button
          type="button"
          className="wk-live-stepper-btn"
          onClick={() => onChange(Number(value) + step)}
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function ActiveWorkoutScreen({ session, apis, onFinish, notify }) {
  const [current, setCurrent] = useState(session);
  const [phase, setPhase] = useState("work");
  const [currentSetIndex, setCurrentSetIndex] = useState(1);
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(10);
  const [suggestion, setSuggestion] = useState(null);
  const [busy, setBusy] = useState(false);
  const [restLeft, setRestLeft] = useState(0);
  const [actionError, setActionError] = useState("");
  const restRef = useRef(null);

  const sessionId = getSessionId(current);
  const queue = useMemo(
    () => current.exerciseQueue || [],
    [current.exerciseQueue]
  );
  const exerciseIndex = current.currentExerciseIndex || 0;
  const item = queue[exerciseIndex];
  const targetSets = Math.max(1, Number(item?.targetSets) || 3);
  const targetReps = Math.max(1, Number(item?.targetReps) || 10);
  const requiresWeight = item?.requiresWeight !== false;

  const totalSets = useMemo(
    () => queue.reduce((sum, ex) => sum + Math.max(1, Number(ex.targetSets) || 3), 0),
    [queue]
  );

  const completedSetsBefore = useMemo(() => {
    let count = 0;
    for (let i = 0; i < exerciseIndex; i += 1) {
      count += Math.max(1, Number(queue[i]?.targetSets) || 3);
    }
    return count + (currentSetIndex - 1);
  }, [queue, exerciseIndex, currentSetIndex]);

  const overallProgress = totalSets > 0 ? Math.round((completedSetsBefore / totalSets) * 100) : 0;

  const loadSuggestion = useCallback(async () => {
    if (!item?.exerciseId || !sessionId) return;
    try {
      const data = await apis.workout.suggestWeight(sessionId, item.exerciseId);
      setSuggestion(data);
      if (requiresWeight) {
        setWeight(data.suggestedWeight ?? data.lastWeight ?? 0);
      }
      setReps(data.suggestedReps ?? data.lastReps ?? targetReps);
    } catch {
      setSuggestion(null);
      setReps(targetReps);
    }
  }, [apis, item?.exerciseId, sessionId, requiresWeight, targetReps]);

  useEffect(() => {
    setCurrentSetIndex(1);
  }, [exerciseIndex]);

  useEffect(() => {
    loadSuggestion();
  }, [loadSuggestion]);

  useEffect(() => {
    if (phase !== "rest" || restLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setRestLeft((seconds) => {
        if (seconds <= 1) {
          if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
          setPhase("work");
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, restLeft]);

  useEffect(() => {
    if (phase === "rest" && restRef.current) {
      restRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [phase]);

  const applySession = (data) => {
    if (data?.session) setCurrent(data.session);
  };

  const finishWorkout = async () => {
    if (!sessionId) {
      setActionError("Workout session not found. Go back and start again.");
      return;
    }

    setBusy(true);
    setActionError("");

    try {
      const data = await apis.workout.finish(sessionId);
      onFinish?.(data);
    } catch (e) {
      const message =
        e.response?.data?.msg || e.response?.data?.error || e.message || "Finish failed";
      setActionError(message);
      notify?.(message, "danger");
    } finally {
      setBusy(false);
    }
  };

  const completeSet = async () => {
    if (busy || !item) return;

    if (!sessionId) {
      setActionError("Workout session not found. Go back and start again.");
      return;
    }

    setBusy(true);
    setActionError("");

    try {
      const data = await apis.workout.logSet(sessionId, {
        weight: requiresWeight ? Number(weight) : 0,
        reps: Math.max(1, Number(reps) || targetReps),
      });
      applySession(data);

      const isLastSetOfExercise = currentSetIndex >= targetSets;
      const isLastExercise = exerciseIndex >= queue.length - 1;

      if (!isLastSetOfExercise) {
        setCurrentSetIndex((index) => index + 1);
        setRestLeft(item.restSeconds || 90);
        setPhase("rest");
        notify?.(`Set ${currentSetIndex} complete`, "success");
        setBusy(false);
        return;
      }

      if (!isLastExercise) {
        const nav = await apis.workout.navigate(sessionId, "next");
        applySession(nav);
        const nextItem = nav.session.exerciseQueue[nav.session.currentExerciseIndex];
        setCurrentSetIndex(1);
        setRestLeft(nextItem?.restSeconds || 90);
        setPhase("rest");
        notify?.(`${item.exerciseName} complete`, "success");
        setBusy(false);
        return;
      }

      setBusy(false);
      await finishWorkout();
    } catch (e) {
      const message =
        e.response?.data?.msg ||
        e.response?.data?.error ||
        e.message ||
        "Could not log set. Check that the server is running.";
      setActionError(message);
      notify?.(message, "danger");
      setBusy(false);
    }
  };

  const skipToNextExercise = async () => {
    if (busy) return;
    if (!sessionId) return;

    if (exerciseIndex >= queue.length - 1) {
      await finishWorkout();
      return;
    }

    setBusy(true);
    setActionError("");

    try {
      const nav = await apis.workout.navigate(sessionId, "next");
      applySession(nav);
      setCurrentSetIndex(1);
      setPhase("work");
      setRestLeft(0);
      notify?.("Skipped to next exercise", "info");
    } catch (e) {
      const message = e.response?.data?.msg || e.response?.data?.error || "Could not skip";
      setActionError(message);
      notify?.(message, "danger");
    } finally {
      setBusy(false);
    }
  };

  if (!item) {
    return (
      <section className="wk-live">
        <p className="wk-live-empty">No exercises in this workout.</p>
        <button type="button" className="wk-live-complete-btn" onClick={finishWorkout}>
          Finish
        </button>
      </section>
    );
  }

  const emoji = MUSCLE_EMOJI[item.muscleGroup] || "🏋️";
  const exerciseProgress = Math.round((currentSetIndex / targetSets) * 100);

  return (
    <section className="wk-live">
      <header className="wk-live-header">
        <div className="wk-live-header-left">
          <ProgressRing value={overallProgress} />
          <div>
            <p className="wk-live-header-eyebrow">
              Exercise {exerciseIndex + 1} of {queue.length}
            </p>
            <h1 className="wk-live-header-title">{current.title || "Workout"}</h1>
          </div>
        </div>
        <button type="button" className="wk-live-end-btn" onClick={finishWorkout} disabled={busy}>
          End
        </button>
      </header>

      <div className="wk-live-progress-bar" aria-hidden="true">
        <div className="wk-live-progress-fill" style={{ width: `${overallProgress}%` }} />
      </div>

      {actionError && (
        <div className="wk-live-error" role="alert">
          {actionError}
        </div>
      )}

      {phase === "work" && (
        <div className="wk-live-card">
          <div className="wk-live-card-top">
            <div className="wk-live-emoji" aria-hidden="true">
              {emoji}
            </div>
            <div className="wk-live-card-meta">
              <span className="wk-live-muscle">{item.muscleGroup?.replace(/_/g, " ")}</span>
              <span className="wk-live-set-pill">
                Set {currentSetIndex} / {targetSets}
              </span>
            </div>
          </div>

          <h2 className="wk-live-exercise-name">{item.exerciseName}</h2>
          <p className="wk-live-target">
            Target: {targetSets} sets × {targetReps} reps
            {requiresWeight ? " · log weight each set" : " · bodyweight"}
          </p>

          {suggestion?.message && <p className="wk-live-coach">{suggestion.message}</p>}

          <div className="wk-live-set-progress">
            <div className="wk-live-set-progress-fill" style={{ width: `${exerciseProgress}%` }} />
          </div>

          <div className="wk-live-inputs">
            {requiresWeight ? (
              <Stepper label="Weight" value={weight} onChange={setWeight} step={2.5} min={0} unit="kg" />
            ) : null}
            <Stepper
              label="Reps"
              value={reps}
              onChange={setReps}
              step={1}
              min={1}
              unit={requiresWeight ? "" : "reps"}
            />
          </div>

          <button
            type="button"
            className="wk-live-complete-btn"
            disabled={busy}
            onClick={completeSet}
          >
            {busy ? "Saving…" : `Complete set ${currentSetIndex}`}
          </button>

          <button type="button" className="wk-live-skip" onClick={skipToNextExercise} disabled={busy}>
            Skip exercise
          </button>
        </div>
      )}

      {phase === "rest" && (
        <div className="wk-live-rest" ref={restRef}>
          <p className="wk-live-rest-label">Rest · set logged ✓</p>
          <p className="wk-live-rest-timer">{restLeft}s</p>
          <p className="wk-live-rest-next">
            Up next:{" "}
            {currentSetIndex <= targetSets
              ? `Set ${currentSetIndex} · ${item.exerciseName}`
              : queue[exerciseIndex + 1]?.exerciseName || "Finish"}
          </p>
          <button
            type="button"
            className="wk-live-complete-btn"
            onClick={() => {
              setRestLeft(0);
              setPhase("work");
            }}
          >
            I&apos;m ready
          </button>
          <button
            type="button"
            className="wk-live-skip"
            onClick={() => {
              setRestLeft(0);
              setPhase("work");
            }}
          >
            Skip rest
          </button>
        </div>
      )}

      <ul className="wk-live-upcoming" aria-label="Upcoming exercises">
        {queue.slice(exerciseIndex, exerciseIndex + 4).map((ex, offset) => (
          <li
            key={`${ex.exerciseId}-${offset}`}
            className={`wk-live-upcoming-item${offset === 0 ? " is-current" : ""}`}
          >
            <span>{ex.exerciseName}</span>
            <span>{Math.max(1, Number(ex.targetSets) || 3)} sets</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
