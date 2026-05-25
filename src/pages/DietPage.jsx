import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { dietApi } from "../api/diet.js";
import PageShell, { useToast } from "../commandCenter/PageShell.jsx";
import { Section, StatCard, Empty, Icon, Pill } from "../commandCenter/components/Primitives.jsx";
import DietPlanFlow from "../diet/DietPlanFlow.jsx";
import {
  countDayProgress,
  countPlanProgress,
  getActiveDayIndex,
  getMealSlotLabel,
  getPlanDays,
  getPlanTypeLabel,
  sortMealsBySlot,
} from "../diet/dietPlanUtils.js";
import { MEAL_SLOT_ICONS } from "../diet/dietPlanFlowSteps.js";
import "../diet/diet.css";

function ProgressRing({ percent }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const offset = c - (percent / 100) * c;

  return (
    <div className="cc-diet-progress-ring-wrap" aria-label={`${percent}% complete`}>
      <svg width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="url(#dietGrad)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id="dietGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>
      </svg>
      <span className="cc-diet-progress-ring-text">{percent}%</span>
    </div>
  );
}

function MealTrackRow({ meal, mealIndex, dayIndex, planId, onToggle, toggling }) {
  const slot = meal.mealSlot || "other";
  const icon = MEAL_SLOT_ICONS[slot] || MEAL_SLOT_ICONS.other;
  const slotLabel = getMealSlotLabel(meal);

  return (
    <article className={`cc-diet-meal-track${meal.completed ? " completed" : ""}`}>
      <button
        type="button"
        className="cc-diet-meal-check"
        onClick={() => onToggle(planId, dayIndex, mealIndex, !meal.completed)}
        disabled={toggling}
        aria-label={meal.completed ? `Mark ${slotLabel} as incomplete` : `Mark ${slotLabel} as done`}
        aria-pressed={meal.completed}
      >
        {meal.completed ? (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
            <path d="M5 12l5 5L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </button>
      <div className="cc-diet-meal-body">
        <div className="cc-diet-meal-slot">
          <span aria-hidden="true">{icon}</span>
          {slotLabel}
        </div>
        <h4>{meal.mealName}</h4>
        <ul className="cc-diet-meal-items">
          {(meal.items || []).map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
        <div className="cc-diet-meal-meta">
          <span>P {meal.protein}g</span>
          <span>C {meal.carbs}g</span>
          <span>F {meal.fat}g</span>
        </div>
      </div>
      <span className="cc-diet-meal-kcal">{meal.calories} kcal</span>
    </article>
  );
}

function ActivePlanPanel({ plan, onToggle, togglingKey }) {
  const days = getPlanDays(plan);
  const [activeDay, setActiveDay] = useState(() => getActiveDayIndex(plan));
  const progress = countPlanProgress(plan);

  useEffect(() => {
    setActiveDay(getActiveDayIndex(plan));
  }, [plan]);

  const currentDay = days[activeDay];
  if (!currentDay) return null;

  const dayProgress = countDayProgress(currentDay);
  const meals = sortMealsBySlot(currentDay.meals || []);

  return (
    <div className="cc-diet-active-panel">
      <div className="cc-diet-active-head">
        <div>
          <h3>{plan.title}</h3>
          <p>{plan.summary || getPlanTypeLabel(plan)}</p>
          {plan.workoutPlanId && (
            <span className="cc-diet-linked-badge">
              <Icon name="dumbbell" size={14} /> Synced with workout
            </span>
          )}
        </div>
        <ProgressRing percent={progress.percent} />
      </div>

      {days.length > 1 && (
        <div className="cc-diet-day-strip" role="tablist" aria-label="Plan days">
          {days.map((day, idx) => {
            const dp = countDayProgress(day);
            const done = dp.completed === dp.total && dp.total > 0;
            return (
              <button
                key={day.dayIndex ?? idx}
                type="button"
                role="tab"
                aria-selected={activeDay === idx}
                className={`cc-diet-day-chip${activeDay === idx ? " active" : ""}${done ? " done" : ""}`}
                onClick={() => setActiveDay(idx)}
              >
                <strong>{day.dayLabel || `Day ${idx + 1}`}</strong>
                <span>
                  {dp.completed}/{dp.total} meals
                </span>
                <div className="cc-diet-chip-progress">
                  <div className="cc-diet-chip-progress-fill" style={{ width: `${dp.percent}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {currentDay.isTrainingDay && (
        <div className="cc-diet-training-badge">
          <Icon name="zap" size={14} />
          Training day{currentDay.workoutName ? ` · ${currentDay.workoutName}` : ""}
        </div>
      )}

      <div className="cc-diet-meal-tracker">
        {meals.map((meal) => {
          const mealIndex = (currentDay.meals || []).indexOf(meal);
          const key = `${plan._id}-${activeDay}-${mealIndex}`;
          const toggling = togglingKey === key;
          return (
            <MealTrackRow
              key={key}
              meal={meal}
              mealIndex={mealIndex}
              dayIndex={activeDay}
              planId={plan._id}
              onToggle={onToggle}
              toggling={toggling}
            />
          );
        })}
      </div>
    </div>
  );
}

const PlanCard = ({ plan, onSelect }) => {
  const progress = countPlanProgress(plan);
  const days = getPlanDays(plan);

  return (
    <article className="cc-diet-card" onClick={() => onSelect(plan)} role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onSelect(plan)}>
      <header>
        <div>
          <h3>{plan.title}</h3>
          <p>{plan.summary}</p>
        </div>
        <span className="cc-diet-caret">{progress.percent}%</span>
      </header>
      <div className="cc-diet-totals">
        <div><strong>{plan.targetCalories}</strong><span>target kcal</span></div>
        <div><strong>{plan.totals?.calories || 0}</strong><span>actual kcal</span></div>
        <div><strong>{plan.totals?.protein || 0}g</strong><span>protein</span></div>
        <div><strong>{days.length}</strong><span>{days.length === 1 ? "day" : "days"}</span></div>
        <div><strong>{progress.completed}/{progress.total}</strong><span>meals done</span></div>
      </div>
      <footer>
        <span className="cc-diet-meta">{getPlanTypeLabel(plan)} · {plan.goals}</span>
        <span className="cc-diet-date">{new Date(plan.createdAt).toLocaleDateString()}</span>
      </footer>
    </article>
  );
};

export const DietPage = ({ token, onBack, onLogout, embedded = false }) => {
  const { toast, notify } = useToast();
  const client = useMemo(() => createApiClient(() => token), [token]);
  const diet = useMemo(() => dietApi(client), [client]);

  const [plans, setPlans] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flowOpen, setFlowOpen] = useState(false);
  const [togglingKey, setTogglingKey] = useState("");
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const data = await diet.myPlans();
      const list = data.plans || [];
      setPlans(list);
      setActivePlan((prev) => {
        if (prev?._id) {
          const updated = list.find((p) => p._id === prev._id);
          return updated || list[0] || null;
        }
        return list[0] || null;
      });
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load plans");
      }
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [diet, notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleGenerate = async (payload) => {
    const { plan } = await diet.generate(payload);
    notify("Diet plan generated! Tick off meals as you complete them.", "success");
    setFlowOpen(false);
    setActivePlan(plan);
    await refresh();
  };

  const handleToggleMeal = async (planId, dayIndex, mealIndex, completed) => {
    const key = `${planId}-${dayIndex}-${mealIndex}`;
    setTogglingKey(key);
    try {
      const { plan } = await diet.toggleMeal(planId, { dayIndex, mealIndex, completed });
      setActivePlan(plan);
      setPlans((prev) => prev.map((p) => (p._id === plan._id ? plan : p)));
      if (completed) {
        notify("Meal logged — keep going!", "success");
      }
    } catch (e) {
      notify(e.response?.data?.msg || "Could not update meal");
    } finally {
      setTogglingKey("");
    }
  };

  const latestPlan = activePlan || plans[0];
  const totalKcal = plans.reduce((s, p) => s + (p.targetCalories || 0), 0);
  const activeProgress = activePlan ? countPlanProgress(activePlan) : { completed: 0, total: 0, percent: 0 };

  return (
    <PageShell
      title="AI Diet Dashboard"
      subtitle="Personalized meals synced with your workouts — track morning, afternoon & night"
      emoji="🥗"
      brandGradient="linear-gradient(135deg, #84cc16, #22c55e, #06b6d4)"
      onBack={embedded ? undefined : onBack}
      onLogout={embedded ? undefined : onLogout}
      embedded={embedded}
      toast={toast}
    >
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-primary" onClick={() => setFlowOpen(true)}>
          <Icon name="sparkles" /> Generate AI Plan
        </button>
        <button className="cc-cta cc-cta-ghost" onClick={refresh}>Refresh</button>
        <div className="cc-action-spacer" />
        <Pill tone="gold">{plans.length} saved plan{plans.length !== 1 ? "s" : ""}</Pill>
      </div>

      <div className="cc-grid-4">
        <StatCard
          icon={<Icon name="sparkles" />}
          label="Plans generated"
          value={plans.length}
          accent="linear-gradient(135deg, #84cc16, #22c55e)"
        />
        <StatCard
          icon={<Icon name="target" />}
          label="Latest target"
          value={latestPlan?.targetCalories || "—"}
          unit="kcal"
          accent="linear-gradient(135deg, #f97316, #ef4444)"
        />
        <StatCard
          icon={<Icon name="drumstick" />}
          label="Meals completed"
          value={activeProgress.completed}
          unit={`/ ${activeProgress.total || "—"}`}
          accent="linear-gradient(135deg, #ec4899, #a855f7)"
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="Today's progress"
          value={activeProgress.percent}
          unit="%"
          accent="linear-gradient(135deg, #06b6d4, #6366f1)"
        />
      </div>

      {activePlan && (
        <Section title="Today's tracking" subtitle="Check off each meal as you complete it — morning, afternoon, and night.">
          <ActivePlanPanel plan={activePlan} onToggle={handleToggleMeal} togglingKey={togglingKey} />
        </Section>
      )}

      <Section
        title="Your meal plans"
        subtitle={plans.length ? "Select a plan to track or view saved plans." : "Generate your first plan above."}
      >
        {loading && !plans.length ? (
          <div className="cc-loading">Loading…</div>
        ) : !plans.length ? (
          <Empty
            icon="🍽️"
            title="No plans yet"
            hint="Create a 1-day, multi-day, or weekly plan aligned with your workout schedule."
          />
        ) : (
          <div className="cc-diet-grid">
            {plans.map((plan) => (
              <PlanCard key={plan._id} plan={plan} onSelect={setActivePlan} />
            ))}
          </div>
        )}
      </Section>

      <DietPlanFlow
        open={flowOpen}
        token={token}
        notify={notify}
        onClose={() => setFlowOpen(false)}
        onGenerate={handleGenerate}
      />
    </PageShell>
  );
};

export default DietPage;
