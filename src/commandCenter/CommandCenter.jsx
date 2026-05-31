import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { workoutApi } from "../api/workout.js";
import { activityApi } from "../api/activity.js";
import { habitApi } from "../api/habit.js";
import { dietApi } from "../api/diet.js";
import { ActivitySection } from "./sections/ActivitySection.jsx";
import { HabitSection } from "./sections/HabitSection.jsx";
import { TrackerSection } from "./sections/TrackerSection.jsx";
import WorkoutHub from "../workout/WorkoutHub.jsx";
import FitVerseLogo from "../components/FitVerseLogo.jsx";
import { Icon } from "./components/Primitives.jsx";
import { useFeatureFlags } from "../features/FeatureFlagsContext.jsx";
import { FeatureGate } from "../features/FeatureGate.jsx";
import { filterByFeature } from "../features/featureCatalog.js";
import "./commandCenter.css";

const TABS = [
  { id: "workout", label: "Workout", icon: "dumbbell", feature: "fitness.workout" },
  { id: "activity", label: "Activity", icon: "footprints", feature: "fitness.activity" },
  { id: "tracker", label: "Tracker", icon: "chart", feature: "fitness.tracker" },
  { id: "habit", label: "Habits", icon: "check-circle", feature: "fitness.habits" },
];

export const CommandCenter = ({ token, onBack, onLogout, embedded = false, initialTab, onInitialTabConsumed, autoStartWorkout, onAutoStartConsumed }) => {
  const { isEnabled } = useFeatureFlags();
  const visibleTabs = useMemo(
    () => filterByFeature(TABS, isEnabled, "workout"),
    [isEnabled]
  );
  const [activeTab, setActiveTab] = useState(visibleTabs[0]?.id || "workout");
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    if (!visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab(visibleTabs[0]?.id || "workout");
    }
  }, [visibleTabs, activeTab]);

  useEffect(() => {
    if (!initialTab) return;
    if (visibleTabs.some((t) => t.id === initialTab)) {
      setActiveTab(initialTab);
    }
    onInitialTabConsumed?.();
  }, [initialTab, visibleTabs, onInitialTabConsumed]);

  useEffect(() => {
    if (!autoStartWorkout) return;
    if (visibleTabs.some((t) => t.id === "workout")) {
      setActiveTab("workout");
    }
    onAutoStartConsumed?.();
  }, [autoStartWorkout, visibleTabs, onAutoStartConsumed]);

  const client = useMemo(() => createApiClient(() => token), [token]);
  const apis = useMemo(
    () => ({
      workout: workoutApi(client),
      activity: activityApi(client),
      habit: habitApi(client),
      diet: dietApi(client),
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
                <FitVerseLogo variant="icon" className="cc-brand-logo" />
                <div>
                  <div className="cc-brand-name">Daily Fitness Command Center</div>
                  <div className="cc-brand-sub">Workouts · Activity · Tracker</div>
                </div>
              </div>
            </div>
            <button className="cc-logout" onClick={onLogout}>Logout</button>
          </header>
        </>
      )}

      <nav className={`cc-tabs cc-tabs-prominent${embedded ? " cc-tabs-embedded" : ""}`}>
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`cc-tab${activeTab === t.id ? " active" : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      <main className={`cc-main${embedded ? " cc-main-embedded" : ""}`}>
        {activeTab === "tracker" && (
          <FeatureGate feature="fitness.tracker">
            <TrackerSection apis={apis} notify={notify} onSwitchTab={setActiveTab} />
          </FeatureGate>
        )}
        {activeTab === "workout" && (
          <FeatureGate feature="fitness.workout">
            <WorkoutHub
              token={token}
              autoStart={autoStartWorkout}
              onAutoStartConsumed={onAutoStartConsumed}
              notify={notify}
              onSwitchTab={setActiveTab}
            />
          </FeatureGate>
        )}
        {activeTab === "activity" && (
          <FeatureGate feature="fitness.activity">
            <ActivitySection apis={apis} notify={notify} />
          </FeatureGate>
        )}
        {activeTab === "habit" && (
          <FeatureGate feature="fitness.habits">
            <HabitSection apis={apis} notify={notify} />
          </FeatureGate>
        )}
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
