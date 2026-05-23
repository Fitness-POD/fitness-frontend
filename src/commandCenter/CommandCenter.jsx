import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { workoutApi } from "../api/workout.js";
import { activityApi } from "../api/activity.js";
import { habitApi } from "../api/habit.js";
import { ActivitySection } from "./sections/ActivitySection.jsx";
import { HabitSection } from "./sections/HabitSection.jsx";
import { TrackerSection } from "./sections/TrackerSection.jsx";
import WorkoutHub from "../workout/WorkoutHub.jsx";
import { Icon } from "./components/Primitives.jsx";
import "./commandCenter.css";

const TABS = [
  { id: "tracker", label: "Tracker", icon: "chart" },
  { id: "workout", label: "Workout", icon: "dumbbell" },
  { id: "activity", label: "Activity", icon: "footprints" },
  { id: "habit", label: "Habits", icon: "check-circle" },
];

export const CommandCenter = ({ token, onBack, onLogout, embedded = false, autoStartWorkout, onAutoStartConsumed }) => {
  const [activeTab, setActiveTab] = useState("tracker");
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const client = useMemo(() => createApiClient(() => token), [token]);
  const apis = useMemo(
    () => ({
      workout: workoutApi(client),
      activity: activityApi(client),
      habit: habitApi(client),
    }),
    [client]
  );

  const notify = useCallback((message, tone = "danger") => {
    setToast({ message, tone });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => () => toastTimer.current && clearTimeout(toastTimer.current), []);

  return (
    <div className={`cc-root${embedded ? " cc-root-embedded" : ""}`}>
      {!embedded && (
        <>
          <div className="cc-bg" />
          <div className="cc-bg-glow" />
          <header className="cc-header">
            <div className="cc-header-left">
              <button className="cc-back" onClick={onBack} aria-label="Back to home">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <div className="cc-brand">
                <span className="cc-brand-mark">⚡</span>
                <div>
                  <div className="cc-brand-name">Daily Fitness Command Center</div>
                  <div className="cc-brand-sub">Tracker · Workouts · Activity · Habits</div>
                </div>
              </div>
            </div>
            <button className="cc-logout" onClick={onLogout}>Logout</button>
          </header>
        </>
      )}

      <nav className={`cc-tabs${embedded ? " cc-tabs-embedded" : ""}`}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`cc-tab${activeTab === t.id ? " active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <main className={`cc-main${embedded ? " cc-main-embedded" : ""}`}>
        {activeTab === "tracker" && (
          <TrackerSection apis={apis} notify={notify} onSwitchTab={setActiveTab} />
        )}
        {activeTab === "workout" && (
          <WorkoutHub
            token={token}
            autoStart={autoStartWorkout}
            onAutoStartConsumed={onAutoStartConsumed}
            notify={notify}
            onSwitchTab={setActiveTab}
          />
        )}
        {activeTab === "activity" && <ActivitySection apis={apis} notify={notify} />}
        {activeTab === "habit" && <HabitSection apis={apis} notify={notify} />}
      </main>

      {toast && (
        <div className={`cc-toast cc-toast-${toast.tone}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default CommandCenter;
