import React, { useCallback, useEffect, useState } from "react";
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

export default function ActiveWorkoutScreen({ session, apis, identity, onFinish, notify }) {
  const [current, setCurrent] = useState(session);
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(10);
  const [suggestion, setSuggestion] = useState(null);
  const [logging, setLogging] = useState(false);
  const [restLeft, setRestLeft] = useState(0);

  const queue = current.exerciseQueue || [];
  const idx = current.currentExerciseIndex || 0;
  const item = queue[idx];
  const sessionId = current._id;

  const loadSuggestion = useCallback(async () => {
    if (!item?.exerciseId || !sessionId) return;
    try {
      const data = await apis.workout.suggestWeight(sessionId, item.exerciseId);
      setSuggestion(data);
      setWeight(data.suggestedWeight ?? data.lastWeight ?? 0);
      setReps(data.suggestedReps ?? data.lastReps ?? 10);
    } catch {
      setSuggestion(null);
    }
  }, [apis, item?.exerciseId, sessionId]);

  useEffect(() => {
    loadSuggestion();
  }, [loadSuggestion]);

  useEffect(() => {
    if (restLeft <= 0) return undefined;
    const t = setInterval(() => {
      setRestLeft((s) => {
        if (s <= 1) {
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [restLeft]);

  const applySession = (data) => {
    if (data?.session) setCurrent(data.session);
  };

  const logSet = async (quickAction) => {
    if (logging) return;
    setLogging(true);
    try {
      const data = await apis.workout.logSet(sessionId, {
        weight: Number(weight),
        reps: Number(reps),
        quickAction,
      });
      applySession(data);
      setRestLeft(data.restSeconds || 90);
      notify?.("Set logged", "success");
    } catch (e) {
      notify?.(e.response?.data?.error || "Could not log set");
    } finally {
      setLogging(false);
    }
  };

  const go = async (direction) => {
    try {
      const data = await apis.workout.navigate(sessionId, direction);
      applySession(data);
    } catch (e) {
      notify?.(e.response?.data?.error || "Navigation failed");
    }
  };

  const finish = async () => {
    if (logging) return;
    setLogging(true);
    try {
      const data = await apis.workout.finish(sessionId);
      onFinish?.(data);
    } catch (e) {
      notify?.(e.response?.data?.error || "Finish failed");
    } finally {
      setLogging(false);
    }
  };

  if (!item) {
    return (
      <div className="wk-active">
        <p>No exercises in queue.</p>
        <button type="button" className="wk-nav-btn primary" onClick={finish}>
          Finish
        </button>
      </div>
    );
  }

  const emoji = MUSCLE_EMOJI[item.muscleGroup] || "🏋️";
  const phaseLabel = item.phase === "warmup" ? "Warm-up" : item.phase === "cooldown" ? "Cool-down" : "Work set";

  return (
    <div className="wk-active">
      <div className="wk-exercise-top">
        <p style={{ margin: 0, fontSize: "0.8rem", color: "rgba(163,255,77,0.9)" }}>
          {phaseLabel} · {idx + 1}/{queue.length}
        </p>
        <h1 className="wk-exercise-name">{item.exerciseName}</h1>
        <p className="wk-exercise-muscle">{item.muscleGroup?.replace("_", " ")}</p>
      </div>

      <div className="wk-demo-box" aria-hidden="true">
        {emoji}
      </div>

      {suggestion?.message && <p className="wk-suggest">{suggestion.message}</p>}

      <div className="wk-log-grid">
        <div className="wk-log-field">
          <label htmlFor="wk-weight">Weight (kg)</label>
          <input
            id="wk-weight"
            type="number"
            inputMode="decimal"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </div>
        <div className="wk-log-field">
          <label htmlFor="wk-reps">Reps</label>
          <input id="wk-reps" type="number" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
        </div>
        <button type="button" className="wk-done-btn" disabled={logging} onClick={() => logSet()}>
          Done
        </button>
      </div>

      <div className="wk-quick-row">
        <button type="button" className="wk-quick-btn" disabled={logging} onClick={() => logSet("same")}>
          Same as last
        </button>
        <button type="button" className="wk-quick-btn" disabled={logging} onClick={() => logSet("plus2_5")}>
          +2.5 kg
        </button>
        <button type="button" className="wk-quick-btn" disabled={logging} onClick={() => logSet("reduce")}>
          Reduce weight
        </button>
        <button type="button" className="wk-quick-btn" disabled={logging} onClick={() => logSet("failed")}>
          Failed set
        </button>
      </div>

      <div className="wk-nav-row">
        <button type="button" className="wk-nav-btn" disabled={idx === 0} onClick={() => go("prev")}>
          Previous
        </button>
        <button type="button" className="wk-nav-btn" onClick={() => go("next")}>
          Next exercise
        </button>
        <button type="button" className="wk-nav-btn primary" disabled={logging} onClick={finish}>
          Finish
        </button>
      </div>

      {restLeft > 0 && (
        <div className="wk-rest-overlay">
          <div className="wk-rest-card">
            <p style={{ margin: 0, color: "rgba(255,255,255,0.7)" }}>Rest</p>
            <p className="wk-rest-timer">{restLeft}s</p>
            <button type="button" className="wk-quick-btn" onClick={() => setRestLeft(0)}>
              Skip rest
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
