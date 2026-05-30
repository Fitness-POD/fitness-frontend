import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { createApiClient } from "../api/client.js";
import { workoutApi } from "../api/workout.js";
import { workoutPlanApi } from "../api/workoutPlan.js";
import { userApi } from "../api/user.js";
import FitnessGoalOnboarding from "./FitnessGoalOnboarding.jsx";
import ActiveWorkoutScreen from "./ActiveWorkoutScreen.jsx";
import WorkoutSummary from "./WorkoutSummary.jsx";
import WorkoutPlanFlow from "./WorkoutPlanFlow.jsx";
import WorkoutHome from "./WorkoutHome.jsx";
import WorkoutDayScreen from "./WorkoutDayScreen.jsx";
import WorkoutPlanConfirmation from "./WorkoutPlanConfirmation.jsx";
import WorkoutHistoryScreen from "./WorkoutHistoryScreen.jsx";
import { resolveWorkoutDayFromPlan } from "./parseWorkoutPlanContent.js";
import "./workout.css";

export default function WorkoutHub({ token, notify }) {
  const client = useMemo(() => createApiClient(() => token), [token]);
  const apis = useMemo(
    () => ({
      workout: workoutApi(client),
      workoutPlan: workoutPlanApi(client),
      user: userApi(client),
    }),
    [client]
  );

  const [user, setUser] = useState(null);
  const [preview, setPreview] = useState(null);
  const [liveSession, setLiveSession] = useState(null);
  const [pendingActiveSession, setPendingActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [onboardingSaving, setOnboardingSaving] = useState(false);
  const [summary, setSummary] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [workoutDayView, setWorkoutDayView] = useState(null);
  const [showPlanFlow, setShowPlanFlow] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planConfirmation, setPlanConfirmation] = useState(null);
  const [recentCompletedSessions, setRecentCompletedSessions] = useState([]);

  const identity = user?.fitnessIdentity || preview?.fitnessIdentity || "muscle_building";

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [me, today, active, plansData, historyData] = await Promise.all([
        apis.user.me(),
        apis.workout.today(),
        apis.workout.activeSession(),
        apis.workoutPlan.myPlans({ limit: 1 }),
        apis.workout.history({ limit: 30, page: 1 }),
      ]);
      setUser(me.user);
      setPreview(today);
      setActivePlan(plansData?.plans?.[0] || null);
      setRecentCompletedSessions(historyData?.items || []);
      if (active?.session?.status === "active") {
        setPendingActiveSession(active.session);
      } else {
        setPendingActiveSession(null);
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

  const resumePendingWorkout = useCallback(() => {
    if (!pendingActiveSession) return;
    setLiveSession(pendingActiveSession);
    setPendingActiveSession(null);
    notify?.("Resumed active workout", "success");
  }, [pendingActiveSession, notify]);

  const discardPendingWorkout = useCallback(async () => {
    if (!pendingActiveSession?._id) {
      setPendingActiveSession(null);
      return;
    }
    try {
      await apis.workout.finish(pendingActiveSession._id);
      setPendingActiveSession(null);
      notify?.("Previous workout cleared", "success");
    } catch {
      try {
        await apis.workout.remove(pendingActiveSession._id);
        setPendingActiveSession(null);
        notify?.("Previous workout cleared", "success");
      } catch (e) {
        notify?.(e.response?.data?.error || "Could not clear workout");
      }
    }
  }, [apis, pendingActiveSession, notify]);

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

  const handleFinish = (result) => {
    setLiveSession(null);
    setSummary(result);
    refresh();
  };

  const openPlanFlow = useCallback(() => {
    setShowPlanFlow(true);
  }, []);

  const handlePlanReady = useCallback(
    async (draft) => {
      setSavingPlan(true);
      try {
        const { plan } = await apis.workoutPlan.save(draft);
        setActivePlan(plan);
        setShowPlanFlow(false);
        setPlanConfirmation({ draft, plan });
      } catch (e) {
        notify?.(
          e.response?.data?.msg ||
            e.response?.data?.error ||
            "Plan created but could not be saved. Try again later.",
          "danger"
        );
        setShowPlanFlow(false);
        setPlanConfirmation({ draft, plan: null, saveFailed: true });
      } finally {
        setSavingPlan(false);
      }
    },
    [apis, notify]
  );

  const handleGoToWorkoutDay = useCallback(
    async ({ planId, dayId, scheduledDate }) => {
      const targetPlanId = planId || activePlan?._id;
      const targetDayId = dayId || activePlan?.trainingDays?.[0];

      if (!targetPlanId || !targetDayId) {
        notify?.("No workout plan found. Create a plan first.", "danger");
        return;
      }

      setWorkoutDayView({ loading: true, plan: null, day: null, error: null });

      try {
        const { plan } = await apis.workoutPlan.getOne(targetPlanId);
        const day = resolveWorkoutDayFromPlan(plan, targetDayId, scheduledDate);
        setWorkoutDayView({ loading: false, plan, day, error: null });
      } catch (e) {
        const message =
          e.response?.data?.msg ||
          e.response?.data?.error ||
          "Could not load workout for this day.";
        setWorkoutDayView({ loading: false, plan: null, day: null, error: message });
        notify?.(message, "danger");
      }
    },
    [activePlan, apis, notify]
  );

  const handlePlanConfirmationStart = useCallback(
    ({ planId, dayId }) => {
      setPlanConfirmation(null);
      handleGoToWorkoutDay({ planId, dayId });
    },
    [handleGoToWorkoutDay]
  );

  const handleStartWorkoutFromDay = useCallback(async () => {
    const plan = workoutDayView?.plan;
    const day = workoutDayView?.day;
    if (!plan?._id || !day?.dayId) {
      notify?.("Workout plan not loaded", "danger");
      return;
    }

    try {
      const data = await apis.workout.startFromPlan({
        planId: plan._id,
        dayId: day.dayId,
      });
      setWorkoutDayView(null);
      setLiveSession(data.session);
      notify?.(data.resumed ? "Resumed your workout" : "Let's crush it!", "success");
    } catch (e) {
      notify?.(
        e.response?.data?.msg ||
          e.response?.data?.error ||
          "Could not start workout from your plan",
        "danger"
      );
    }
  }, [apis, notify, workoutDayView]);

  const needsOnboarding = !loading && user && !user.onboardingCompleted;

  if (needsOnboarding) {
    return <FitnessGoalOnboarding onComplete={handleOnboarding} saving={onboardingSaving} />;
  }

  if (liveSession?.status === "active") {
    return (
      <ActiveWorkoutScreen
        session={liveSession}
        apis={apis}
        notify={notify}
        onFinish={handleFinish}
      />
    );
  }

  if (showHistory) {
    return <WorkoutHistoryScreen apis={apis} onBack={() => setShowHistory(false)} />;
  }

  if (workoutDayView) {
    return (
      <WorkoutDayScreen
        loading={workoutDayView.loading}
        error={workoutDayView.error}
        plan={workoutDayView.plan}
        day={workoutDayView.day}
        onBack={() => setWorkoutDayView(null)}
        onStartWorkout={handleStartWorkoutFromDay}
      />
    );
  }

  const planFlowOverlay =
    showPlanFlow &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        className="wk-plan-modal-overlay"
        role="presentation"
        onClick={() => {
          if (!savingPlan) setShowPlanFlow(false);
        }}
      >
        <div
          className="wk-plan-modal-panel"
          role="dialog"
          aria-modal="true"
          aria-label="Create workout plan"
          onClick={(e) => e.stopPropagation()}
        >
          <WorkoutPlanFlow
            open={showPlanFlow}
            token={token}
            notify={notify}
            onClose={() => setShowPlanFlow(false)}
            onPlanReady={handlePlanReady}
          />
          {savingPlan && <p className="wk-plan-modal-saving">Saving your plan…</p>}
        </div>
      </div>,
      document.body
    );

  return (
    <>
      <WorkoutHome
        activePlan={activePlan}
        loading={loading}
        pendingActiveSession={pendingActiveSession}
        recentCompletedSessions={recentCompletedSessions}
        onGeneratePlan={openPlanFlow}
        onGoToWorkoutDay={handleGoToWorkoutDay}
        onResumeWorkout={resumePendingWorkout}
        onDiscardWorkout={discardPendingWorkout}
        onHistory={() => setShowHistory(true)}
      />
      {planFlowOverlay}
      {planConfirmation && (
        <WorkoutPlanConfirmation
          draft={planConfirmation.draft}
          plan={planConfirmation.plan}
          saveFailed={planConfirmation.saveFailed}
          onClose={() => setPlanConfirmation(null)}
          onStartWorkout={handlePlanConfirmationStart}
        />
      )}
      {summary && (
        <WorkoutSummary result={summary} identity={identity} onClose={() => setSummary(null)} />
      )}
    </>
  );
}
