import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createApiClient } from "../api/client.js";
import { workoutApi } from "../api/workout.js";
import { userApi } from "../api/user.js";
import FitnessGoalOnboarding from "./FitnessGoalOnboarding.jsx";
import ActiveWorkoutScreen from "./ActiveWorkoutScreen.jsx";
import WorkoutSummary from "./WorkoutSummary.jsx";
import "./workout.css";

const MODES = [
  { id: "quick", label: "Quick" },
  { id: "guided", label: "Guided" },
  { id: "beast", label: "Beast" },
];

export default function WorkoutHub({ token, autoStart, onAutoStartConsumed, notify, onSwitchTab }) {
  const client = useMemo(() => createApiClient(() => token), [token]);
  const apis = useMemo(
    () => ({ workout: workoutApi(client), user: userApi(client) }),
    [client]
  );

  const [user, setUser] = useState(null);
  const [preview, setPreview] = useState(null);
  const [session, setSession] = useState(null);
  const [mode, setMode] = useState("quick");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [onboardingSaving, setOnboardingSaving] = useState(false);
  const [summary, setSummary] = useState(null);

  const identity = user?.fitnessIdentity || preview?.fitnessIdentity || "muscle_building";

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [me, today, active] = await Promise.all([
        apis.user.me(),
        apis.workout.today(),
        apis.workout.activeSession(),
      ]);
      setUser(me.user);
      setPreview(today);
      setMode(me.user?.workoutMode || today.workoutMode || "quick");
      if (active?.session) {
        setSession(active.session);
      } else {
        setSession(null);
      }
    } catch (e) {
      notify?.(e.response?.data?.error || "Could not load workout");
    } finally {
      setLoading(false);
    }
  }, [apis, notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const startWorkout = useCallback(async () => {
    setStarting(true);
    try {
      await apis.workout.seedExercises().catch(() => {});
      const data = await apis.workout.start({ mode });
      setSession(data.session);
      if (data.resumed) notify?.("Resumed active workout", "success");
    } catch (e) {
      notify?.(e.response?.data?.error || "Could not start workout");
    } finally {
      setStarting(false);
    }
  }, [apis, mode, notify]);

  useEffect(() => {
    if (!autoStart || loading) return;
    if (!user?.onboardingCompleted && !preview?.onboardingCompleted) return;
    if (session) return;
    onAutoStartConsumed?.();
    startWorkout();
  }, [autoStart, loading, user, preview, session, startWorkout, onAutoStartConsumed]);

  const handleOnboarding = async (fitnessIdentity) => {
    setOnboardingSaving(true);
    try {
      const { user: updated } = await apis.user.updateProfile({
        fitnessIdentity,
        onboardingCompleted: true,
      });
      setUser(updated);
      await refresh();
    } catch (e) {
      notify?.(e.response?.data?.msg || "Could not save profile");
    } finally {
      setOnboardingSaving(false);
    }
  };

  const handleModeChange = async (nextMode) => {
    setMode(nextMode);
    try {
      await apis.user.updateProfile({ workoutMode: nextMode });
    } catch {
      /* local mode still works */
    }
  };

  const handleFinish = (result) => {
    setSession(null);
    setSummary(result);
    refresh();
  };

  const needsOnboarding = !loading && user && !user.onboardingCompleted;

  if (needsOnboarding) {
    return <FitnessGoalOnboarding onComplete={handleOnboarding} saving={onboardingSaving} />;
  }

  if (session?.status === "active") {
    return (
      <ActiveWorkoutScreen
        session={session}
        apis={apis}
        identity={identity}
        notify={notify}
        onFinish={handleFinish}
      />
    );
  }

  const muscles = (preview?.targetMuscles || []).map((m) => m.replace("_", " ")).join(", ");

  return (
    <div className="wk-root">
      <div className="wk-today-card">
        <p className="wk-today-label">Today&apos;s workout</p>
        <h2 className="wk-today-title">{preview?.title || "Ready to train"}</h2>
        <div className="wk-meta-row">
          <span className="wk-meta-pill">⏱ {preview?.durationMinutes ?? 45} min</span>
          <span className="wk-meta-pill">🎯 {muscles || "Full body"}</span>
          <span className="wk-meta-pill">🔥 ~{preview?.caloriesEstimate ?? 250} kcal</span>
        </div>
        {preview?.recoveryMessage && (
          <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.55)", margin: "0 0 1rem" }}>
            {preview.recoveryMessage}
          </p>
        )}
        <button
          type="button"
          className="wk-start-btn"
          disabled={loading || starting}
          onClick={startWorkout}
        >
          {starting ? "Starting…" : "Start workout"}
        </button>
        <div className="wk-modes" role="group" aria-label="Workout mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`wk-mode-chip${mode === m.id ? " active" : ""}`}
              onClick={() => handleModeChange(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {identity === "weight_loss" && (
        <div className="wk-identity-stats">
          <p className="wk-meta-pill">Focus: calories · duration · steps</p>
        </div>
      )}
      {identity === "athlete" && (
        <div className="wk-identity-stats">
          <p className="wk-meta-pill">Focus: speed · stamina · explosive work</p>
        </div>
      )}
      {identity === "muscle_building" && (
        <div className="wk-identity-stats">
          <p className="wk-meta-pill">Focus: PRs · progressive overload · recovery</p>
        </div>
      )}

      <div className="wk-link-row">
        {onSwitchTab && (
          <>
            <button type="button" className="wk-link-btn" onClick={() => onSwitchTab("activity")}>
              Activity
            </button>
            <button type="button" className="wk-link-btn" onClick={() => onSwitchTab("habit")}>
              Habits
            </button>
          </>
        )}
      </div>

      {summary && (
        <WorkoutSummary result={summary} identity={identity} onClose={() => setSummary(null)} />
      )}
    </div>
  );
}
