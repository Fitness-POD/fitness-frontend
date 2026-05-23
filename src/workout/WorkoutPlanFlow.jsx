import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { createApiClient } from "../api/client.js";
import { fitnessTalkApi } from "../api/fitnessTalk.js";
import { Icon } from "../commandCenter/components/Primitives.jsx";
import WorkoutDayEditor from "./WorkoutDayEditor.jsx";
import {
  EXPERIENCE_OPTIONS,
  FOCUS_AREA_OPTIONS,
  GOAL_OPTIONS,
  GYM_ACCESS_OPTIONS,
  PLAN_CREATION_METHODS,
  SPLIT_OPTIONS,
  WEEKDAYS,
  buildGuidedPlanContext,
  buildGuidedPlanPrompt,
  guidedFlowProgress,
} from "./planFlowSteps.js";

const INITIAL_FORM = {
  method: "",
  experience: "",
  goals: [],
  specialEvent: "",
  planName: "",
  trainingDays: [],
  daySessions: {},
  gymAccess: "",
  focusAreas: [],
  preferredSplit: "recommend",
  healthConcerns: "",
};

const SCREEN_PROGRESS = {
  experience: 25,
  goals: 50,
  event: 75,
  "manual-name": 25,
  "manual-days": 55,
  "manual-schedule": 85,
  "manual-day-editor": 92,
};

function formatDayList(days) {
  if (!days.length) return "";
  const labels = days.map((d) => d.label);
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

function FlowIcon({ name }) {
  switch (name) {
    case "clipboard":
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
          <path
            d="M9 4h6M9 2h6a2 2 0 012 2v1h2a2 2 0 012 2v11a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2V4a2 2 0 012-2zm0 3h6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M8 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "grid":
      return (
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="14" y="4" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="4" y="14" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
          <rect x="14" y="14" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    default:
      return <Icon name="sparkles" size={24} />;
  }
}

function LevelIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path d="M6 18V10M12 18V6M18 18V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function RobotMascot() {
  return (
    <div className="wk-plan-robot" aria-hidden="true">
      <div className="wk-plan-robot-head">
        <div className="wk-plan-robot-face">
          <span className="wk-plan-robot-eye" />
          <span className="wk-plan-robot-eye" />
        </div>
      </div>
      <div className="wk-plan-robot-body" />
    </div>
  );
}

function TopBar({ onBack, progress }) {
  return (
    <div className="wk-plan-topbar">
      <button type="button" className="wk-plan-back" onClick={onBack} aria-label="Go back">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="wk-plan-progress" aria-hidden="true">
        <div className="wk-plan-progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="wk-plan-topbar-spacer" />
    </div>
  );
}

function buildPlanPayload(form, mode) {
  const trainingSet = new Set(form.trainingDays);
  const recoveryDays = WEEKDAYS.filter((d) => !trainingSet.has(d.id));

  return {
    creationMode: mode,
    experience: form.experience,
    goals: form.goals,
    specialEvent: form.specialEvent.trim(),
    planName: form.planName.trim(),
    trainingDays: form.trainingDays,
    recoveryDays: recoveryDays.map((d) => d.id),
    daySessions: form.daySessions,
    gymAccess: form.gymAccess,
    focusAreas: form.focusAreas,
    preferredSplit: form.preferredSplit,
    healthConcerns: form.healthConcerns.trim(),
  };
}

export default function WorkoutPlanFlow({
  open,
  token,
  notify,
  onClose,
  onPlanReady,
}) {
  const [screen, setScreen] = useState("method");
  const [form, setForm] = useState(INITIAL_FORM);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const fitnessTalk = useMemo(() => {
    if (!token) return null;
    return fitnessTalkApi(createApiClient(() => token));
  }, [token]);

  const progress = SCREEN_PROGRESS[screen] || 0;

  const trainingDayList = useMemo(
    () => WEEKDAYS.filter((d) => form.trainingDays.includes(d.id)),
    [form.trainingDays]
  );

  const selectedGoals = useMemo(() => new Set(form.goals), [form.goals]);
  const trainingDaySet = useMemo(() => new Set(form.trainingDays), [form.trainingDays]);
  const selectedFocusAreas = useMemo(() => new Set(form.focusAreas), [form.focusAreas]);
  const guidedProgress = guidedFlowProgress(screen);

  useEffect(() => {
    if (!open) return;
    setForm(INITIAL_FORM);
    setActiveDayIndex(0);
    setScreen("method");
  }, [open]);

  const closeFlow = () => {
    setForm(INITIAL_FORM);
    setActiveDayIndex(0);
    setScreen("method");
    onClose?.();
  };

  if (!open) return null;

  const startDayBuilder = () => {
    if (!trainingDayList.length) return;
    setActiveDayIndex(0);
    setScreen("manual-day-editor");
  };

  const currentTrainingDay = trainingDayList[activeDayIndex];
  const currentDaySession = currentTrainingDay
    ? form.daySessions[currentTrainingDay.id] || { workoutName: "", exercises: [] }
    : { workoutName: "", exercises: [] };

  const updateCurrentDaySession = (patch) => {
    if (!currentTrainingDay) return;
    setForm((current) => ({
      ...current,
      daySessions: {
        ...current.daySessions,
        [currentTrainingDay.id]: {
          ...(current.daySessions[currentTrainingDay.id] || { workoutName: "", exercises: [] }),
          ...patch,
        },
      },
    }));
  };

  const handleDayEditorFinish = () => {
    const exercises = currentDaySession.exercises || [];
    if (!exercises.length) return;

    if (activeDayIndex < trainingDayList.length - 1) {
      setActiveDayIndex((index) => index + 1);
      return;
    }
    completeManualSchedule();
  };

  const dayEditorProgress =
    trainingDayList.length > 1
      ? 88 + Math.round(((activeDayIndex + 1) / trainingDayList.length) * 8)
      : SCREEN_PROGRESS["manual-day-editor"];

  const completeGuidedFlow = async (event) => {
    event?.preventDefault?.();

    const guidedContext = buildGuidedPlanContext(form);
    const aiQuery = buildGuidedPlanPrompt(form, guidedContext);
    setGeneratingPlan(true);

    try {
      let aiPlan = null;

      if (fitnessTalk) {
        const data = await fitnessTalk.ask({
          query: aiQuery,
          userProfile: guidedContext,
        });
        aiPlan = typeof data?.answer === "string" ? data.answer.trim() : null;
      }

      await onPlanReady?.({
        ...buildPlanPayload(form, "guided"),
        guidedContext,
        aiQuery,
        aiPlan,
      });
    } catch (err) {
      notify?.(
        err.response?.data?.msg ||
          err.response?.data?.error ||
          err.message ||
          "Could not generate your plan. Please try again.",
        "danger"
      );
    } finally {
      setGeneratingPlan(false);
    }
  };

  const completeManualSchedule = async () => {
    setGeneratingPlan(true);
    try {
      await onPlanReady?.(buildPlanPayload(form, "manual"));
    } catch (err) {
      notify?.(
        err.response?.data?.msg ||
          err.response?.data?.error ||
          err.message ||
          "Could not save your plan. Please try again.",
        "danger"
      );
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleMethodSelect = (methodId) => {
    setForm((current) => ({ ...current, method: methodId }));
    if (methodId === "guided") {
      setScreen("experience");
    } else if (methodId === "manual") {
      setScreen("manual-confirm");
    }
  };

  const handleExperienceSelect = (experienceId) => {
    setForm((current) => ({ ...current, experience: experienceId }));
    setScreen("goals");
  };

  const toggleGoal = (goalId) => {
    setForm((current) => {
      const alreadySelected = current.goals.includes(goalId);
      return {
        ...current,
        goals: alreadySelected
          ? current.goals.filter((item) => item !== goalId)
          : [...current.goals, goalId],
      };
    });
  };

  const toggleTrainingDay = (dayId) => {
    setForm((current) => {
      const selected = current.trainingDays.includes(dayId);
      return {
        ...current,
        trainingDays: selected
          ? current.trainingDays.filter((id) => id !== dayId)
          : [...current.trainingDays, dayId],
      };
    });
  };

  const toggleFocusArea = (areaId) => {
    setForm((current) => {
      const selected = current.focusAreas.includes(areaId);
      return {
        ...current,
        focusAreas: selected
          ? current.focusAreas.filter((id) => id !== areaId)
          : [...current.focusAreas, areaId],
      };
    });
  };

  const handleMethodNext = () => {
    if (!form.method) return;
    if (form.method === "manual") {
      setScreen("manual-confirm");
      return;
    }
    setScreen("experience");
  };

  const recoveryDayLabels = useMemo(
    () => WEEKDAYS.filter((d) => !trainingDaySet.has(d.id)),
    [trainingDaySet]
  );

  const handleGoalsNext = () => {
    if (!form.goals.length) return;
    setScreen("event");
  };

  const handleEventSubmit = (event) => {
    event.preventDefault();
    setScreen("guided-days");
  };

  if (screen === "manual-confirm") {
    const confirmSheet = (
      <div className="wk-plan-sheet-overlay" role="presentation">
        <section
          className="wk-plan-confirm-sheet"
          role="dialog"
          aria-labelledby="wk-manual-confirm-title"
          aria-modal="true"
        >
          <button
            type="button"
            className="wk-plan-close wk-plan-close-sheet"
            onClick={() => {
              setForm((current) => ({ ...current, method: "" }));
              setScreen("method");
            }}
            aria-label="Close"
          >
            ×
          </button>
          <h2 id="wk-manual-confirm-title" className="wk-plan-confirm-title">
            Are you sure?
          </h2>
          <p className="wk-plan-confirm-desc">
            Creating a plan manually means missing out on the power of our AI personalization.
          </p>
          <div className="wk-plan-confirm-actions">
            <button
              type="button"
              className="wk-plan-cta-secondary"
              onClick={() => setScreen("manual-name")}
            >
              Create Plan Manually
            </button>
            <button
              type="button"
              className="wk-plan-cta"
              onClick={() => {
                setForm((current) => ({ ...current, method: "guided" }));
                setScreen("experience");
              }}
            >
              <span>Generate with AI</span>
              <span className="wk-plan-sparkle" aria-hidden="true">
                <Icon name="sparkles" size={16} />
              </span>
            </button>
          </div>
        </section>
      </div>
    );

    return typeof document !== "undefined"
      ? createPortal(confirmSheet, document.body)
      : confirmSheet;
  }

  if (screen === "method") {
    return (
      <section className="wk-plan-flow wk-plan-flow-sheet">
        <button type="button" className="wk-plan-close" onClick={closeFlow} aria-label="Close plan setup">
          <Icon name="x-circle" size={18} />
        </button>
        <div className="wk-plan-orb" />
        <h2 className="wk-plan-sheet-title">How do you want to create your plan?</h2>

        <div className="wk-plan-method-list">
          {PLAN_CREATION_METHODS.map((method) => {
            const isSelected = form.method === method.id;
            return (
              <button
                key={method.id}
                type="button"
                className={`wk-plan-method-card${isSelected ? " selected" : ""}`}
                onClick={() => handleMethodSelect(method.id)}
              >
                <span className="wk-plan-method-icon" aria-hidden="true">
                  <FlowIcon name={method.icon} />
                </span>
                <span>
                  <span className="wk-plan-method-title">{method.title}</span>
                  <span className="wk-plan-method-desc">{method.description}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button type="button" className="wk-plan-cta" onClick={handleMethodNext} disabled={!form.method}>
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "manual-name") {
    const canContinue = form.planName.trim().length > 0;
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("manual-confirm")} progress={SCREEN_PROGRESS["manual-name"]} />
        <h2 className="wk-plan-question-title">What do you want to name your plan?</h2>
        <div className="wk-plan-name-box">
          <input
            type="text"
            className="wk-plan-name-input"
            value={form.planName}
            onChange={(e) => setForm((current) => ({ ...current, planName: e.target.value }))}
            placeholder="e.g. Upper body plan..."
            autoFocus
          />
        </div>
        <div className="wk-plan-footer">
          <button
            type="button"
            className={`wk-plan-cta${canContinue ? "" : " is-muted"}`}
            disabled={!canContinue}
            onClick={() => setScreen("manual-days")}
          >
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "manual-days") {
    const canContinue = form.trainingDays.length > 0;
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("manual-name")} progress={SCREEN_PROGRESS["manual-days"]} />
        <h2 className="wk-plan-question-title">What days of the week would you like to train?</h2>

        <div className="wk-plan-days-panel">
          {WEEKDAYS.map((day, index) => {
            const isSelected = trainingDaySet.has(day.id);
            return (
              <button
                key={day.id}
                type="button"
                className={`wk-plan-day-row${isSelected ? " selected" : ""}${index < WEEKDAYS.length - 1 ? " has-divider" : ""}`}
                onClick={() => toggleTrainingDay(day.id)}
              >
                <span className="wk-plan-day-label">{day.label}</span>
                <span className={`wk-plan-day-check${isSelected ? " checked" : ""}`} aria-hidden="true">
                  {isSelected && <Icon name="check" size={14} />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button
            type="button"
            className="wk-plan-cta"
            disabled={!canContinue}
            onClick={() => setScreen("manual-schedule")}
          >
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "manual-schedule") {
    const recoveryText = recoveryDayLabels.length
      ? `You chose ${formatDayList(recoveryDayLabels)} as your recovery days, so we'll skip them.`
      : "Pick your training days to build your weekly schedule.";

    return (
      <section className="wk-plan-flow wk-plan-flow-question wk-plan-flow-schedule">
        <TopBar onBack={() => setScreen("manual-days")} progress={SCREEN_PROGRESS["manual-schedule"]} />
        <div className="wk-plan-schedule-body">
          <RobotMascot />
          <span className="wk-plan-customize-badge">CUSTOMIZE</span>
          <h2 className="wk-plan-schedule-title">Let&apos;s build your workout schedule</h2>
          <p className="wk-plan-schedule-desc">{recoveryText}</p>

          <div className="wk-plan-week-dots" role="list" aria-label="Weekly schedule">
            {WEEKDAYS.map((day) => {
              const trains = trainingDaySet.has(day.id);
              return (
                <div key={day.id} className="wk-plan-week-dot-wrap" role="listitem">
                  <span
                    className={`wk-plan-week-dot${trains ? " trains" : " recovery"}`}
                    title={trains ? "Training day" : "Recovery day"}
                  />
                  <span className={`wk-plan-week-dot-label${trains ? " active" : ""}`}>{day.short}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="wk-plan-footer">
          <button type="button" className="wk-plan-cta" onClick={startDayBuilder}>
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "manual-day-editor" && currentTrainingDay) {
    return (
      <WorkoutDayEditor
        dayLabel={currentTrainingDay.label}
        workoutName={currentDaySession.workoutName}
        exercises={currentDaySession.exercises}
        progress={dayEditorProgress}
        isLastDay={activeDayIndex >= trainingDayList.length - 1}
        onBack={() => setScreen("manual-schedule")}
        onWorkoutNameChange={(workoutName) => updateCurrentDaySession({ workoutName })}
        onExercisesChange={(exercises) => updateCurrentDaySession({ exercises })}
        onFinish={handleDayEditorFinish}
      />
    );
  }

  if (screen === "experience") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("method")} progress={guidedFlowProgress("experience")} />
        <h2 className="wk-plan-question-title">What&apos;s your experience with strength training?</h2>

        <div className="wk-plan-options">
          {EXPERIENCE_OPTIONS.map((option) => {
            const isSelected = form.experience === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`wk-plan-option${isSelected ? " selected" : ""}`}
                onClick={() => handleExperienceSelect(option.id)}
              >
                <span className="wk-plan-option-icon" aria-hidden="true">
                  <LevelIcon />
                </span>
                <span>
                  <span className="wk-plan-option-title">{option.title}</span>
                  <span className="wk-plan-option-desc">{option.description}</span>
                </span>
                <span className="wk-plan-option-badge">{option.badge}</span>
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button type="button" className="wk-plan-cta" disabled={!form.experience} onClick={() => setScreen("goals")}>
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "goals") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("experience")} progress={guidedFlowProgress("goals")} />
        <h2 className="wk-plan-question-title">What are your goals?</h2>
        <p className="wk-plan-question-subtitle">Select all that apply</p>

        <div className="wk-plan-options">
          {GOAL_OPTIONS.map((goal) => {
            const isSelected = selectedGoals.has(goal.id);
            return (
              <button
                key={goal.id}
                type="button"
                className={`wk-plan-option wk-plan-option-multiselect${isSelected ? " selected" : ""}`}
                onClick={() => toggleGoal(goal.id)}
              >
                <span className="wk-plan-option-icon" aria-hidden="true">
                  <Icon name={goal.icon} size={22} />
                </span>
                <span>
                  <span className="wk-plan-option-title">{goal.title}</span>
                  <span className="wk-plan-option-desc">{goal.description}</span>
                </span>
                <span className={`wk-plan-option-trailing${isSelected ? " active" : ""}`} aria-hidden="true">
                  <Icon name="check" size={16} />
                </span>
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button type="button" className="wk-plan-cta" onClick={handleGoalsNext} disabled={!form.goals.length}>
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "event") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("goals")} progress={guidedProgress} />
        <form className="wk-plan-event-form" onSubmit={handleEventSubmit}>
          <h2 className="wk-plan-question-title">Training for a special event?</h2>
          <p className="wk-plan-question-subtitle">
            Tell us about any competition, race, or event you&apos;re preparing for
          </p>

          <div className="wk-plan-event-box">
            <textarea
              className="wk-plan-event-textarea"
              value={form.specialEvent}
              onChange={(e) => setForm((current) => ({ ...current, specialEvent: e.target.value }))}
              placeholder="e.g., Hyrox, Marathon, Triathlon, Spartan Race, Ironman..."
              rows={4}
            />
          </div>

          <p className="wk-plan-helper">Leave blank if you&apos;re not training for a specific event</p>

          <div className="wk-plan-footer">
            <button type="submit" className="wk-plan-cta">
              Next
            </button>
          </div>
        </form>
      </section>
    );
  }

  if (screen === "guided-days") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("event")} progress={guidedProgress} />
        <h2 className="wk-plan-question-title">What days of the week would you like to train?</h2>

        <div className="wk-plan-days-panel">
          {WEEKDAYS.map((day, index) => {
            const isSelected = trainingDaySet.has(day.id);
            return (
              <button
                key={day.id}
                type="button"
                className={`wk-plan-day-row${isSelected ? " selected" : ""}${index < WEEKDAYS.length - 1 ? " has-divider" : ""}`}
                onClick={() => toggleTrainingDay(day.id)}
              >
                <span className="wk-plan-day-label">{day.label}</span>
                <span className={`wk-plan-day-check${isSelected ? " checked" : ""}`} aria-hidden="true">
                  {isSelected && <Icon name="check" size={14} />}
                </span>
              </button>
            );
          })}
        </div>

        <p className="wk-plan-helper wk-plan-helper-center">
          No stress. You can change this later anytime.
        </p>

        <div className="wk-plan-footer">
          <button
            type="button"
            className="wk-plan-cta"
            disabled={!form.trainingDays.length}
            onClick={() => setScreen("guided-gym")}
          >
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "guided-gym") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("guided-days")} progress={guidedProgress} />
        <h2 className="wk-plan-question-title">Do you have gym access?</h2>

        <div className="wk-plan-binary-options">
          {GYM_ACCESS_OPTIONS.map((option) => {
            const isSelected = form.gymAccess === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`wk-plan-binary-option${isSelected ? " selected" : ""}`}
                onClick={() => setForm((c) => ({ ...c, gymAccess: option.id }))}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button
            type="button"
            className="wk-plan-cta"
            disabled={!form.gymAccess}
            onClick={() => setScreen("guided-focus")}
          >
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "guided-focus") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("guided-gym")} progress={guidedProgress} />
        <h2 className="wk-plan-question-title">What specific areas do you want to focus on?</h2>
        <p className="wk-plan-question-subtitle">
          This will help us create a personalized workout plan for you.
        </p>

        <div className="wk-plan-focus-grid">
          {FOCUS_AREA_OPTIONS.map((area) => {
            const isSelected = selectedFocusAreas.has(area.id);
            return (
              <button
                key={area.id}
                type="button"
                className={`wk-plan-focus-card${isSelected ? " selected" : ""}`}
                onClick={() => toggleFocusArea(area.id)}
              >
                <span className="wk-plan-focus-img-wrap">
                  <img src={area.image} alt="" className="wk-plan-focus-img" />
                  {isSelected && (
                    <span className="wk-plan-focus-check" aria-hidden="true">
                      <Icon name="check" size={14} />
                    </span>
                  )}
                </span>
                <span className="wk-plan-focus-label">{area.label}</span>
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button
            type="button"
            className="wk-plan-cta"
            disabled={!form.focusAreas.length}
            onClick={() => setScreen("guided-split")}
          >
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "guided-split") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("guided-focus")} progress={guidedProgress} />
        <h2 className="wk-plan-question-title">Do you have a preferred split for strength training?</h2>

        <div className="wk-plan-options wk-plan-options-stack">
          {SPLIT_OPTIONS.map((option) => {
            const isSelected = form.preferredSplit === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className={`wk-plan-option wk-plan-option-simple${isSelected ? " selected" : ""}`}
                onClick={() => setForm((c) => ({ ...c, preferredSplit: option.id }))}
              >
                <span className="wk-plan-option-title">{option.label}</span>
              </button>
            );
          })}
        </div>

        <div className="wk-plan-footer">
          <button type="button" className="wk-plan-cta" onClick={() => setScreen("guided-health")}>
            Next
          </button>
        </div>
      </section>
    );
  }

  if (screen === "guided-health") {
    return (
      <section className="wk-plan-flow wk-plan-flow-question">
        <TopBar onBack={() => setScreen("guided-split")} progress={guidedProgress} />
        <form
          className="wk-plan-event-form"
          onSubmit={(e) => {
            e.preventDefault();
            completeGuidedFlow(e);
          }}
        >
          <h2 className="wk-plan-question-title">Any health concerns?</h2>

          <label className="wk-day-editor-field">
            <span className="wk-day-editor-label">CONCERNS &amp; LIMITATIONS</span>
            <div className="wk-plan-name-box">
              <textarea
                className="wk-plan-event-textarea"
                value={form.healthConcerns}
                onChange={(e) => setForm((c) => ({ ...c, healthConcerns: e.target.value }))}
                placeholder="e.g. knee pain, lower back issues..."
                rows={4}
              />
            </div>
            <span className="wk-day-editor-label">(OPTIONAL)</span>
          </label>

          <div className="wk-plan-footer">
            <button type="submit" className="wk-plan-cta" disabled={generatingPlan}>
              {generatingPlan ? "Loading…" : "Create Plan"}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return null;
}
