import React, { useMemo, useState } from "react";
import { Section, Icon, Pill, StatCard } from "../commandCenter/components/Primitives.jsx";
import { THEME_IMAGES } from "../constants/themeImages.js";
import {
  findCompletedSessionForSlot,
  formatLongDate,
  getCompletedPlanSlots,
  getNextTrainingSession,
  getSessionForDay,
  getWeekStrip,
} from "./workoutPlanUtils.js";

function CalendarReturnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M9 15l2 2 4-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8 12.5l2.5 2.5 5-5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function completionLabel(session) {
  const status = session?.summary?.completionStatus;
  if (status === "partial") return "Partial";
  if (status === "skipped") return "Ended early";
  return "Completed";
}

function sessionsThisWeek(sessions) {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return sessions.filter((s) => {
    const t = new Date(s.performedAt || s.createdAt).getTime();
    return !Number.isNaN(t) && t >= cutoff;
  });
}

function EmptyState({ onGeneratePlan }) {
  return (
    <div className="cc-workout-hero">
      <div className="cc-workout-hero-copy">
        <Pill tone="gold">
          <Icon name="dumbbell" size={14} /> Training plans
        </Pill>
        <h2>Build your workout plan</h2>
        <p>
          Get a program tailored to your experience and schedule — guided setup or AI-generated,
          saved to your account.
        </p>
        <button type="button" className="cc-cta cc-cta-primary cc-workout-hero-cta" onClick={onGeneratePlan}>
          <Icon name="sparkles" /> Generate plan
        </button>
      </div>
      <div className="cc-workout-hero-visual">
        <div className="cc-workout-hero-img-wrap">
          <img src={THEME_IMAGES.gymDumbbells} alt="" />
        </div>
      </div>
    </div>
  );
}

function PlanDashboard({ plan, recentCompletedSessions, onGoToWorkoutDay, onAddSession, onHistory }) {
  const weekStrip = useMemo(() => getWeekStrip(new Date()), []);
  const completedSlots = useMemo(
    () => getCompletedPlanSlots(recentCompletedSessions),
    [recentCompletedSessions]
  );
  const nextSession = useMemo(
    () => getNextTrainingSession(plan, new Date(), completedSlots),
    [plan, completedSlots]
  );
  const trainingSet = useMemo(() => new Set(plan.trainingDays || []), [plan.trainingDays]);
  const weekCount = sessionsThisWeek(recentCompletedSessions).length;

  const [selectedDayId, setSelectedDayId] = useState(() => {
    const todayId = weekStrip.find((d) => d.isToday)?.dayId;
    if (todayId && trainingSet.has(todayId)) return todayId;
    return nextSession?.dayId || plan.trainingDays?.[0] || todayId;
  });

  const selectedStripDay = weekStrip.find((d) => d.dayId === selectedDayId);
  const selectedCompletedSession = useMemo(() => {
    if (!selectedStripDay || !trainingSet.has(selectedDayId)) return null;
    return findCompletedSessionForSlot(
      recentCompletedSessions,
      selectedDayId,
      selectedStripDay.date
    );
  }, [recentCompletedSessions, selectedDayId, selectedStripDay, trainingSet]);

  const selectedSession = useMemo(
    () => getSessionForDay(plan, selectedDayId),
    [plan, selectedDayId]
  );

  const showCompletedCard = Boolean(selectedCompletedSession);
  const upcomingLabel = nextSession?.formattedDate || "soon";

  return (
    <div className="cc-workout-dashboard">
      <div className="cc-workout-stats">
        <StatCard
          icon={<Icon name="dumbbell" />}
          label="Training days"
          value={plan.trainingDays?.length || 0}
          accent="linear-gradient(135deg, #a855f7, #ec4899)"
          sub={plan.planName || "Active plan"}
        />
        <StatCard
          icon={<Icon name="trophy" />}
          label="This week"
          value={weekCount}
          unit="done"
          accent="linear-gradient(135deg, #22d3ee, #6366f1)"
          sub={`${completedSlots.size} slots logged`}
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="Next session"
          value={nextSession?.workoutName?.split(" ")?.[0] || "—"}
          accent="linear-gradient(135deg, #f97316, #ef4444)"
          sub={upcomingLabel}
        />
      </div>

      <div className="cc-workout-grid">
        <Section title="This week" subtitle="Tap a day to preview your session">
          <div className="wk-home-calendar" role="group" aria-label="Week calendar">
            {weekStrip.map((day) => {
              const isTraining = trainingSet.has(day.dayId);
              const isSelected = selectedDayId === day.dayId;
              const isDone =
                isTraining &&
                Boolean(findCompletedSessionForSlot(recentCompletedSessions, day.dayId, day.date));

              return (
                <button
                  key={day.dayId}
                  type="button"
                  className={`wk-home-cal-day${isSelected ? " is-selected" : ""}${day.isToday ? " is-today" : ""}${isDone ? " is-done" : ""}`}
                  onClick={() => setSelectedDayId(day.dayId)}
                >
                  <span className="wk-home-cal-num">{day.dayNum}</span>
                  <span className="wk-home-cal-short">{day.short}</span>
                  {isTraining && (
                    <span
                      className={`wk-home-cal-dot${isDone ? " is-done" : ""}`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </Section>

        <div className="cc-workout-cards">
          {showCompletedCard ? (
            <article className="wk-home-upcoming wk-home-completed cc-workout-card">
              <div className="wk-home-upcoming-icon wk-home-completed-icon" aria-hidden="true">
                <CheckIcon />
              </div>
              <span className="wk-home-completed-badge">{completionLabel(selectedCompletedSession)}</span>
              <h3 className="wk-home-upcoming-title">Workout complete</h3>
              <p className="wk-home-upcoming-desc">
                <strong>{selectedCompletedSession.title || selectedSession?.workoutName || "Workout"}</strong>
                {" "}finished on{" "}
                <strong>
                  {formatLongDate(
                    new Date(selectedCompletedSession.performedAt || selectedCompletedSession.createdAt)
                  )}
                </strong>
                {selectedCompletedSession.summary?.exercisesPlanned > 0 && (
                  <>
                    {" "}
                    · {selectedCompletedSession.summary.exercisesCompleted || 0}/
                    {selectedCompletedSession.summary.exercisesPlanned} exercises
                  </>
                )}
              </p>
              <button type="button" className="cc-cta cc-cta-ghost wk-home-history-btn" onClick={onHistory}>
                View in history
              </button>
            </article>
          ) : (
            <article className="wk-home-upcoming cc-workout-card">
              <div className="wk-home-upcoming-icon" aria-hidden="true">
                <CalendarReturnIcon />
              </div>
              <h3 className="wk-home-upcoming-title">Upcoming workout</h3>
              <p className="wk-home-upcoming-desc">
                Your next workout is scheduled for <strong>{upcomingLabel}</strong>
                {selectedSession?.workoutName ? (
                  <>
                    {" "}
                    — <strong>{selectedSession.workoutName}</strong>
                  </>
                ) : null}
              </p>
              {selectedSession?.exercises?.length > 0 && (
                <ul className="wk-home-upcoming-exercises">
                  {selectedSession.exercises.slice(0, 5).map((ex) => (
                    <li key={ex.name}>{ex.name}</li>
                  ))}
                  {selectedSession.exercises.length > 5 && (
                    <li>+{selectedSession.exercises.length - 5} more</li>
                  )}
                </ul>
              )}
              <button
                type="button"
                className="cc-cta cc-cta-primary wk-home-upcoming-cta"
                onClick={() => {
                  const targetDayId =
                    nextSession?.dayId ||
                    (trainingSet.has(selectedDayId) ? selectedDayId : plan.trainingDays?.[0]);
                  const stripDay = weekStrip.find((d) => d.dayId === targetDayId);
                  onGoToWorkoutDay?.({
                    planId: plan._id,
                    dayId: targetDayId,
                    scheduledDate: stripDay?.date || nextSession?.date,
                  });
                }}
              >
                Go to workout day <span aria-hidden="true">›</span>
              </button>
            </article>
          )}

          {showCompletedCard && nextSession && (
            <article className="wk-home-upcoming wk-home-next-preview cc-workout-card">
              <p className="wk-home-next-eyebrow">Up next</p>
              <p className="wk-home-upcoming-desc">
                <strong>{nextSession.formattedDate}</strong>
                {nextSession.workoutName ? ` — ${nextSession.workoutName}` : ""}
              </p>
              <button
                type="button"
                className="cc-cta cc-cta-primary wk-home-upcoming-cta"
                onClick={() =>
                  onGoToWorkoutDay?.({
                    planId: plan._id,
                    dayId: nextSession.dayId,
                    scheduledDate: nextSession.date,
                  })
                }
              >
                Go to next workout <span aria-hidden="true">›</span>
              </button>
            </article>
          )}

          <button type="button" className="cc-cta cc-cta-ghost cc-workout-add-session" onClick={onAddSession}>
            <Icon name="plus" /> Add session / new plan
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorkoutHome({
  activePlan,
  loading,
  pendingActiveSession,
  recentCompletedSessions,
  onGeneratePlan,
  onGoToWorkoutDay,
  onResumeWorkout,
  onDiscardWorkout,
  onHistory,
}) {
  const hasPlan = Boolean(activePlan?._id || activePlan?.trainingDays?.length);

  return (
    <div className="cc-workout">
      <div className="cc-action-bar">
        <button type="button" className="cc-cta cc-cta-primary" onClick={onGeneratePlan}>
          <Icon name="plus" /> {hasPlan ? "New plan" : "Generate plan"}
        </button>
        <div className="cc-action-spacer" />
        {hasPlan && (
          <Pill tone="gold">
            <Icon name="dumbbell" size={14} /> {activePlan.planName || "Active plan"}
          </Pill>
        )}
        <button type="button" className="cc-cta cc-cta-ghost" onClick={onHistory}>
          History
        </button>
      </div>

      {hasPlan && !loading && (
        <div className="cc-workout-hero cc-workout-hero--compact">
          <div className="cc-workout-hero-copy">
            <Pill tone="gold">
              <Icon name="dumbbell" size={14} /> Your program
            </Pill>
            <h2>{activePlan.planName || "Workout plan"}</h2>
            <p>
              {activePlan.trainingDays?.length || 0} training days per week
              {activePlan.creationMode === "guided" ? " · Guided setup" : " · AI optimized"}
            </p>
          </div>
        </div>
      )}

      {pendingActiveSession && (
        <div className="wk-plan-resume-banner cc-workout-resume">
          <p>You have an unfinished workout in progress.</p>
          <div className="wk-plan-resume-actions">
            <button type="button" className="cc-cta cc-cta-ghost" onClick={onDiscardWorkout}>
              Discard
            </button>
            <button type="button" className="cc-cta cc-cta-primary" onClick={onResumeWorkout}>
              Resume workout
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="cc-loading">Loading your workouts…</div>
      ) : hasPlan ? (
        <PlanDashboard
          plan={activePlan}
          recentCompletedSessions={recentCompletedSessions}
          onGoToWorkoutDay={onGoToWorkoutDay}
          onAddSession={onGeneratePlan}
          onHistory={onHistory}
        />
      ) : (
        <EmptyState onGeneratePlan={onGeneratePlan} />
      )}
    </div>
  );
}
