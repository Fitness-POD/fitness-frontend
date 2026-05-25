import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { createApiClient } from "../api/client.js";
import { workoutPlanApi } from "../api/workoutPlan.js";
import { Icon } from "../commandCenter/components/Primitives.jsx";
import {
  ACTIVITY_OPTS,
  DURATION_DAY_OPTIONS,
  GENDER_OPTS,
  PLAN_DURATION_OPTIONS,
  buildGeneratePayload,
  flowProgress,
} from "./dietPlanFlowSteps.js";
import "./diet.css";

const INITIAL_FORM = {
  planType: "",
  durationDays: 3,
  age: "",
  heightCm: "",
  weightKg: "",
  gender: "",
  activityLevel: "",
  targetCalories: "",
  goals: "",
  preferences: "",
  linkWorkout: true,
  workoutPlanId: "",
};

function TopBar({ onBack, progress }) {
  return (
    <div className="dk-plan-topbar">
      <button type="button" className="dk-plan-back" onClick={onBack} aria-label="Go back">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="dk-plan-progress" aria-hidden="true">
        <div className="dk-plan-progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="dk-plan-topbar-spacer" />
    </div>
  );
}

function DurationIcon({ name }) {
  if (name === "sun") {
    return (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "week") {
    return (
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
        <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M3 9h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
      <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3v4M16 3v4M4 10h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function DietPlanFlow({ open, token, notify, onClose, onGenerate }) {
  const [screen, setScreen] = useState("duration");
  const [form, setForm] = useState(INITIAL_FORM);
  const [generating, setGenerating] = useState(false);
  const [workoutPlans, setWorkoutPlans] = useState([]);

  const workoutApi = useMemo(() => {
    if (!token) return null;
    return workoutPlanApi(createApiClient(() => token));
  }, [token]);

  useEffect(() => {
    if (!open) return;
    setForm(INITIAL_FORM);
    setScreen("duration");
    setGenerating(false);
  }, [open]);

  useEffect(() => {
    if (!open || !workoutApi) return;
    workoutApi
      .myPlans({ limit: 5 })
      .then((data) => {
        const plans = data?.plans || [];
        setWorkoutPlans(plans);
        if (plans[0]?._id) {
          setForm((f) => ({ ...f, workoutPlanId: plans[0]._id }));
        }
      })
      .catch(() => {});
  }, [open, workoutApi]);

  const closeFlow = () => {
    setForm(INITIAL_FORM);
    setScreen("duration");
    onClose?.();
  };

  const update = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const handleGenerate = async (e) => {
    e?.preventDefault?.();
    const goals = form.goals.trim();
    if (goals.length < 2) {
      notify?.("Please enter a clear goal (at least 2 characters).", "warn");
      return;
    }

    setGenerating(true);
    try {
      await onGenerate?.(buildGeneratePayload(form));
    } catch (err) {
      notify?.(
        err.response?.data?.msg ||
          err.response?.data?.error ||
          err.message ||
          "Could not generate your diet plan.",
        "danger"
      );
    } finally {
      setGenerating(false);
    }
  };

  if (!open) return null;

  const selectedWorkout = workoutPlans.find((p) => p._id === form.workoutPlanId);

  const content = (
    <div className="dk-plan-overlay" role="dialog" aria-modal="true" aria-label="Create diet plan">
      <div className="dk-plan-flow">
        <TopBar
          onBack={() => {
            if (screen === "duration") closeFlow();
            else if (screen === "multi-days") setScreen("duration");
            else if (screen === "profile") setScreen(form.planType === "days" ? "multi-days" : "duration");
            else if (screen === "workout") setScreen("profile");
            else if (screen === "goals") setScreen("workout");
            else if (screen === "generate") setScreen("goals");
          }}
          progress={flowProgress(screen)}
        />

        {screen === "duration" && (
          <div className="dk-plan-screen">
            <div className="dk-plan-hero">
              <span className="dk-plan-eyebrow">Step 1</span>
              <h2>How long should your plan run?</h2>
              <p>Choose a single day, a few days, or a full week synced with your workouts.</p>
            </div>
            <div className="dk-plan-options">
              {PLAN_DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`dk-plan-option${form.planType === opt.id ? " selected" : ""}`}
                  onClick={() => {
                    update("planType", opt.id);
                    if (opt.id === "days") setScreen("multi-days");
                    else setScreen("profile");
                  }}
                >
                  <span className="dk-plan-option-icon"><DurationIcon name={opt.icon} /></span>
                  <span className="dk-plan-option-badge">{opt.badge}</span>
                  <strong>{opt.title}</strong>
                  <span>{opt.description}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {screen === "multi-days" && (
          <div className="dk-plan-screen">
            <div className="dk-plan-hero">
              <span className="dk-plan-eyebrow">Step 2</span>
              <h2>How many days?</h2>
              <p>Pick the number of days you want personalized meals for.</p>
            </div>
            <div className="dk-plan-day-pills">
              {DURATION_DAY_OPTIONS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`dk-plan-day-pill${Number(form.durationDays) === n ? " active" : ""}`}
                  onClick={() => update("durationDays", n)}
                >
                  {n} days
                </button>
              ))}
            </div>
            <button type="button" className="dk-plan-cta" onClick={() => setScreen("profile")}>
              Continue
            </button>
          </div>
        )}

        {screen === "profile" && (
          <div className="dk-plan-screen">
            <div className="dk-plan-hero">
              <span className="dk-plan-eyebrow">Your profile</span>
              <h2>Tell us about you</h2>
              <p>We use this to calculate calories and macro targets.</p>
            </div>
            <form className="dk-plan-form" onSubmit={(e) => { e.preventDefault(); setScreen("workout"); }}>
              <div className="dk-plan-form-grid">
                <label><span>Age</span><input type="number" value={form.age} onChange={(e) => update("age", e.target.value)} placeholder="25" /></label>
                <label><span>Height (cm)</span><input type="number" value={form.heightCm} onChange={(e) => update("heightCm", e.target.value)} placeholder="175" /></label>
                <label><span>Weight (kg)</span><input type="number" value={form.weightKg} onChange={(e) => update("weightKg", e.target.value)} placeholder="72" /></label>
                <label><span>Target kcal/day</span><input type="number" value={form.targetCalories} onChange={(e) => update("targetCalories", e.target.value)} placeholder="2000" /></label>
                <label>
                  <span>Gender</span>
                  <select value={form.gender} onChange={(e) => update("gender", e.target.value)}>
                    <option value="">Select</option>
                    {GENDER_OPTS.map((o) => <option key={o}>{o}</option>)}
                  </select>
                </label>
                <label>
                  <span>Activity</span>
                  <select value={form.activityLevel} onChange={(e) => update("activityLevel", e.target.value)}>
                    <option value="">Select</option>
                    {ACTIVITY_OPTS.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
                  </select>
                </label>
              </div>
              <button type="submit" className="dk-plan-cta">Continue</button>
            </form>
          </div>
        )}

        {screen === "workout" && (
          <div className="dk-plan-screen">
            <div className="dk-plan-hero">
              <span className="dk-plan-eyebrow">Workout sync</span>
              <h2>Align with your training</h2>
              <p>Link your active workout plan so meals match training and recovery days.</p>
            </div>

            <label className="dk-plan-toggle">
              <input
                type="checkbox"
                checked={form.linkWorkout}
                onChange={(e) => update("linkWorkout", e.target.checked)}
              />
              <span>Sync diet with my workout plan</span>
            </label>

            {form.linkWorkout && (
              <div className="dk-plan-workout-list">
                {workoutPlans.length ? (
                  workoutPlans.map((plan) => (
                    <button
                      key={plan._id}
                      type="button"
                      className={`dk-plan-workout-card${form.workoutPlanId === plan._id ? " selected" : ""}`}
                      onClick={() => update("workoutPlanId", plan._id)}
                    >
                      <strong>{plan.title || plan.planName || "Workout Plan"}</strong>
                      <span>
                        {(plan.trainingDays || []).length
                          ? `${plan.trainingDays.length} training days`
                          : "No schedule"}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="dk-plan-hint">No workout plan found — we&apos;ll generate a standalone diet plan.</p>
                )}
              </div>
            )}

            {form.linkWorkout && selectedWorkout && (
              <div className="dk-plan-workout-preview">
                <Icon name="dumbbell" size={18} />
                <span>
                  {(selectedWorkout.trainingDays || []).length
                    ? `Training: ${selectedWorkout.trainingDays.join(", ")}`
                    : "General fitness alignment"}
                </span>
              </div>
            )}

            <button type="button" className="dk-plan-cta" onClick={() => setScreen("goals")}>
              Continue
            </button>
          </div>
        )}

        {screen === "goals" && (
          <div className="dk-plan-screen">
            <div className="dk-plan-hero">
              <span className="dk-plan-eyebrow">Goals & preferences</span>
              <h2>What are you aiming for?</h2>
              <p>Be specific — fat loss, muscle gain, vegetarian, allergies, etc.</p>
            </div>
            <form className="dk-plan-form" onSubmit={(e) => { e.preventDefault(); setScreen("generate"); }}>
              <label className="dk-plan-textarea">
                <span>Your goals *</span>
                <textarea
                  value={form.goals}
                  onChange={(e) => update("goals", e.target.value)}
                  placeholder="e.g. fat loss with muscle retention, high protein vegetarian"
                  minLength={2}
                  required
                />
              </label>
              <label className="dk-plan-textarea">
                <span>Food preferences / allergies</span>
                <textarea
                  value={form.preferences}
                  onChange={(e) => update("preferences", e.target.value)}
                  placeholder="e.g. no dairy, Indian cuisine, low carb"
                />
              </label>
              <button type="submit" className="dk-plan-cta">Review & generate</button>
            </form>
          </div>
        )}

        {screen === "generate" && (
          <div className="dk-plan-screen dk-plan-screen-summary">
            <div className="dk-plan-hero">
              <span className="dk-plan-eyebrow">Ready</span>
              <h2>Generate your plan</h2>
              <p>AI will craft meals for morning, afternoon, and night — tick them off as you go.</p>
            </div>

            <div className="dk-plan-summary-card">
              <div><span>Duration</span><strong>{form.planType === "week" ? "7 days" : form.planType === "days" ? `${form.durationDays} days` : "1 day"}</strong></div>
              <div><span>Target</span><strong>{form.targetCalories || 2000} kcal/day</strong></div>
              <div><span>Workout sync</span><strong>{form.linkWorkout && selectedWorkout ? "Linked" : "Standalone"}</strong></div>
              <div><span>Goal</span><strong>{form.goals.trim() || "—"}</strong></div>
            </div>

            <button
              type="button"
              className="dk-plan-cta dk-plan-cta-generate"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <>
                  <span className="dk-plan-spinner" aria-hidden="true" />
                  Crafting your meals…
                </>
              ) : (
                <>
                  <Icon name="sparkles" size={18} />
                  Generate AI Diet Plan
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
