import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart } from "../components/Sparkline.jsx";
import { ProgressRing } from "../components/ProgressRing.jsx";
import { Section, StatCard, Pill, Icon, Empty } from "../components/Primitives.jsx";
import {
  countDayProgress,
  countPlanProgress,
  getActiveDayIndex,
  getMealSlotLabel,
  getPlanDays,
  getPlanTypeLabel,
  sortMealsBySlot,
} from "../../diet/dietPlanUtils.js";

const COMPLETION_LABELS = {
  full: "Completed",
  partial: "Partial",
  skipped: "Ended early",
};

const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

function formatRelativeDate(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "Unknown";
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfDate) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return date.toLocaleDateString(undefined, { weekday: "short" });
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatDuration(minutes) {
  const mins = Number(minutes) || 0;
  if (!mins) return "—";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function formatCompact(value) {
  const num = Number(value) || 0;
  return num.toLocaleString();
}

function sessionBadge(session) {
  const completion = session?.summary?.completionStatus;
  if (completion && COMPLETION_LABELS[completion]) {
    return {
      text: COMPLETION_LABELS[completion],
      tone: completion === "full" ? "success" : completion === "partial" ? "warn" : "neutral",
    };
  }
  if (session.status === "completed") return { text: "Completed", tone: "success" };
  return { text: session.status || "Session", tone: "neutral" };
}

function workoutsInLastDays(sessions, days = 7) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return sessions.filter((s) => {
    const t = new Date(s.performedAt || s.createdAt).getTime();
    return !Number.isNaN(t) && t >= cutoff;
  });
}

function sumMeals(meals = []) {
  return meals.reduce(
    (acc, meal) => {
      const calories = Number(meal.calories) || 0;
      const protein = Number(meal.protein) || 0;
      const carbs = Number(meal.carbs) || 0;
      const fat = Number(meal.fat) || 0;
      acc.totalMeals += 1;
      acc.totalCalories += calories;
      acc.totalProtein += protein;
      acc.totalCarbs += carbs;
      acc.totalFat += fat;
      if (meal.completed) {
        acc.completedMeals += 1;
        acc.completedCalories += calories;
        acc.completedProtein += protein;
        acc.completedCarbs += carbs;
        acc.completedFat += fat;
      }
      return acc;
    },
    {
      totalMeals: 0,
      completedMeals: 0,
      totalCalories: 0,
      completedCalories: 0,
      totalProtein: 0,
      completedProtein: 0,
      totalCarbs: 0,
      completedCarbs: 0,
      totalFat: 0,
      completedFat: 0,
    }
  );
}

function getDietSnapshot(plans = []) {
  const activePlan = plans[0] || null;
  if (!activePlan) {
    return {
      activePlan: null,
      days: [],
      activeDay: null,
      activeDayIndex: 0,
      overallProgress: { total: 0, completed: 0, percent: 0 },
      dayProgress: { total: 0, completed: 0, percent: 0 },
      totals: sumMeals([]),
      targetCalories: 0,
      proteinTarget: 0,
      mealPreview: [],
    };
  }

  const days = getPlanDays(activePlan);
  const activeDayIndex = getActiveDayIndex(activePlan);
  const activeDay = days[activeDayIndex] || days[0] || null;
  const overallProgress = countPlanProgress(activePlan);
  const dayProgress = activeDay ? countDayProgress(activeDay) : { total: 0, completed: 0, percent: 0 };
  const totals = sumMeals(activeDay?.meals || []);
  const targetCalories = Number(activePlan.targetCalories) || totals.totalCalories || 0;
  const proteinTarget = activeDay?.totals?.protein || activePlan?.totals?.protein || totals.totalProtein || 0;

  return {
    activePlan,
    days,
    activeDay,
    activeDayIndex,
    overallProgress,
    dayProgress,
    totals,
    targetCalories,
    proteinTarget,
    mealPreview: sortMealsBySlot(activeDay?.meals || []).slice(0, 4),
  };
}

function computeRecoveryScore({ steps, stepGoal, waterMl, waterGoal, sleepHours, sleepGoal }) {
  const stepScore = stepGoal > 0 ? clamp(Math.round((steps / stepGoal) * 100)) : 0;
  const waterScore = waterGoal > 0 ? clamp(Math.round((waterMl / waterGoal) * 100)) : 0;
  const sleepScore = sleepGoal > 0 ? clamp(Math.round((sleepHours / sleepGoal) * 100)) : 0;
  return Math.round((stepScore + waterScore + sleepScore) / 3);
}

function computeWorkoutScore({ workoutsWeek, prs }) {
  const sessionScore = clamp(workoutsWeek.length * 28);
  const prBonus = clamp((prs?.length || 0) * 8, 0, 20);
  return clamp(sessionScore + prBonus);
}

function computeNutritionScore({ dietSnapshot }) {
  if (!dietSnapshot.activePlan) return 18;
  const overall = dietSnapshot.overallProgress.percent || 0;
  const today = dietSnapshot.dayProgress.percent || 0;
  return Math.round(overall * 0.4 + today * 0.6);
}

function buildSuggestions({
  dietSnapshot,
  workoutsWeek,
  steps,
  stepGoal,
  waterMl,
  waterGoal,
  sleepHours,
  prs,
}) {
  const suggestions = [];

  if (!dietSnapshot.activePlan) {
    suggestions.push({
      tone: "warn",
      title: "Add nutrition to your tracker",
      body: "Create a diet plan so this dashboard can track meals, macro balance, and training-day fueling in one place.",
    });
  } else if (dietSnapshot.dayProgress.completed < dietSnapshot.dayProgress.total) {
    const remaining = dietSnapshot.dayProgress.total - dietSnapshot.dayProgress.completed;
    suggestions.push({
      tone: "info",
      title: "Finish today's meal plan",
      body: `${remaining} meal${remaining === 1 ? "" : "s"} still pending. Completing your plan today will improve nutrition adherence and recovery quality.`,
    });
  }

  if (dietSnapshot.proteinTarget > 0 && dietSnapshot.totals.completedProtein < dietSnapshot.proteinTarget * 0.7) {
    const missing = Math.max(0, Math.round(dietSnapshot.proteinTarget - dietSnapshot.totals.completedProtein));
    suggestions.push({
      tone: "success",
      title: "Protein is your easiest win",
      body: `You're about ${missing}g short of today's protein target. Add a lean protein meal or shake to support recovery from training.`,
    });
  }

  if (workoutsWeek.length === 0) {
    suggestions.push({
      tone: "warn",
      title: "Training momentum is flat",
      body: "No workouts logged in the last 7 days. Start one guided session to bring your score back up quickly.",
      actionTab: "workout",
      actionLabel: "Open workouts",
    });
  } else if (prs?.length) {
    suggestions.push({
      tone: "success",
      title: "You're progressing well",
      body: `${prs.length} recent PR${prs.length === 1 ? "" : "s"} logged. Pair that momentum with sleep and protein tonight to lock in adaptation.`,
    });
  }

  if (waterMl < waterGoal * 0.7) {
    const remainingMl = Math.max(0, Math.round(waterGoal - waterMl));
    suggestions.push({
      tone: "info",
      title: "Hydration is behind",
      body: `You still need about ${remainingMl} ml to hit today's water goal. Spread it over the next few hours instead of chugging at night.`,
    });
  }

  if (steps < stepGoal * 0.65) {
    const missingSteps = Math.max(0, Math.round(stepGoal - steps));
    suggestions.push({
      tone: "neutral",
      title: "Low-intensity movement will help",
      body: `${missingSteps.toLocaleString()} steps short of target. A 15–20 minute walk after dinner would improve recovery and calorie burn.`,
      actionTab: "activity",
      actionLabel: "Open activity",
    });
  }

  if (sleepHours > 0 && sleepHours < 7) {
    suggestions.push({
      tone: "warn",
      title: "Recovery needs attention",
      body: `Sleep is at ${sleepHours.toFixed(1)}h. Aim for an earlier wind-down tonight so tomorrow's training and nutrition quality stays high.`,
    });
  }

  return suggestions.slice(0, 3);
}

export const TrackerSection = ({ apis, notify, onSwitchTab }) => {
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(null);
  const [week, setWeek] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [prs, setPrs] = useState([]);
  const [dietPlans, setDietPlans] = useState([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [todayRes, weekRes, historyRes, prsRes, dietRes] = await Promise.allSettled([
        apis.activity.today(),
        apis.activity.week(),
        apis.workout.history({ limit: 12, page: 1 }),
        apis.workout.prs({ limit: 4 }),
        apis.diet?.myPlans ? apis.diet.myPlans() : Promise.resolve({ plans: [] }),
      ]);

      if (todayRes.status === "fulfilled") setToday(todayRes.value);
      if (weekRes.status === "fulfilled") setWeek(weekRes.value);
      if (historyRes.status === "fulfilled") setWorkouts(historyRes.value?.items || []);
      if (prsRes.status === "fulfilled") setPrs(prsRes.value?.prs || prsRes.value?.items || []);
      if (dietRes.status === "fulfilled") setDietPlans(dietRes.value?.plans || []);
    } catch (e) {
      notify?.(e.response?.data?.error || "Could not load tracker");
    } finally {
      setLoading(false);
    }
  }, [apis, notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const steps = today?.steps || 0;
  const stepGoal = today?.goals?.steps || 10000;
  const waterMl = today?.waterMl || 0;
  const waterGoal = today?.goals?.waterMl || 2500;
  const sleepHours = Math.round((((today?.sleepMinutes || 0) / 60) + Number.EPSILON) * 10) / 10;
  const sleepGoal = today?.goals?.sleepHours || 8;

  const workoutsWeek = useMemo(() => workoutsInLastDays(workouts, 7), [workouts]);
  const totalSetsWeek = useMemo(
    () => workoutsWeek.reduce((sum, s) => sum + (s.summary?.totalSets || s.setsLogged || 0), 0),
    [workoutsWeek]
  );
  const totalWorkoutMinutesWeek = useMemo(
    () =>
      workoutsWeek.reduce(
        (sum, s) => sum + (Number(s.summary?.durationMinutes) || Number(s.durationMinutes) || 0),
        0
      ),
    [workoutsWeek]
  );

  const dietSnapshot = useMemo(() => getDietSnapshot(dietPlans), [dietPlans]);
  const recoveryScore = useMemo(
    () => computeRecoveryScore({ steps, stepGoal, waterMl, waterGoal, sleepHours, sleepGoal }),
    [steps, stepGoal, waterMl, waterGoal, sleepHours, sleepGoal]
  );
  const workoutScore = useMemo(() => computeWorkoutScore({ workoutsWeek, prs }), [workoutsWeek, prs]);
  const nutritionScore = useMemo(() => computeNutritionScore({ dietSnapshot }), [dietSnapshot]);
  const readinessScore = Math.round(workoutScore * 0.35 + nutritionScore * 0.35 + recoveryScore * 0.3);

  const weekSteps = week?.daily?.map((d) => d.steps || 0) || [];
  const weekLabels =
    week?.daily?.map((d) => new Date(d.date).toLocaleDateString(undefined, { weekday: "short" })) || [];

  const suggestions = useMemo(
    () =>
      buildSuggestions({
        dietSnapshot,
        workoutsWeek,
        steps,
        stepGoal,
        waterMl,
        waterGoal,
        sleepHours,
        prs,
      }),
    [dietSnapshot, workoutsWeek, steps, stepGoal, waterMl, waterGoal, sleepHours, prs]
  );

  const pillarClass = (score) => {
    if (score >= 80) return "is-strong";
    if (score >= 50) return "is-mid";
    return "is-low";
  };

  return (
    <div className="cc-tracker">
      <div className="cc-tracker-hero">
        <div className="cc-tracker-hero-copy">
          <Pill tone="gold">
            <Icon name="chart" size={14} /> Unified performance tracker
          </Pill>
          <h2>Train smart. Fuel smart.</h2>
          <p>
            Your workouts, recovery, and nutrition are finally connected in one dashboard so you can
            spot what is accelerating progress and what is holding you back.
          </p>
          <div className="cc-tracker-hero-chips">
            <span>
              <Icon name="dumbbell" size={14} /> {workoutsWeek.length} workouts · last 7 days
            </span>
            <span>
              <Icon name="drumstick" size={14} />{" "}
              {dietSnapshot.activePlan
                ? `${dietSnapshot.dayProgress.completed}/${dietSnapshot.dayProgress.total} meals today`
                : "No nutrition plan linked"}
            </span>
            <span>
              <Icon name="footprints" size={14} /> {formatCompact(steps)} steps today
            </span>
          </div>
        </div>

        <div className="cc-tracker-wellness">
          <ProgressRing
            value={readinessScore}
            goal={100}
            size={172}
            stroke={14}
            gradient={["#22d3ee", "#a855f7", "#ec4899"]}
            label="Readiness"
            sublabel="score"
            unit="%"
          />
          <p className="cc-tracker-wellness-hint">
            Blends workout momentum, nutrition adherence, hydration, sleep, and daily movement.
          </p>
        </div>
      </div>

      <div className="cc-tracker-stats">
        <StatCard
          icon={<Icon name="dumbbell" />}
          label="Workouts · 7d"
          value={workoutsWeek.length}
          accent="linear-gradient(135deg, #f97316, #ef4444)"
          sub={`${totalSetsWeek} sets · ${formatDuration(totalWorkoutMinutesWeek)}`}
        />
        <StatCard
          icon={<Icon name="drumstick" />}
          label="Nutrition"
          value={dietSnapshot.activePlan ? dietSnapshot.dayProgress.percent : "—"}
          unit={dietSnapshot.activePlan ? "%" : ""}
          accent="linear-gradient(135deg, #22c55e, #84cc16)"
          sub={
            dietSnapshot.activePlan
              ? `${dietSnapshot.dayProgress.completed}/${dietSnapshot.dayProgress.total} meals done`
              : "No active diet plan"
          }
        />
        <StatCard
          icon={<Icon name="target" />}
          label="Protein today"
          value={dietSnapshot.activePlan ? Math.round(dietSnapshot.totals.completedProtein) : "—"}
          unit={dietSnapshot.activePlan ? "g" : ""}
          accent="linear-gradient(135deg, #06b6d4, #6366f1)"
          sub={
            dietSnapshot.proteinTarget
              ? `Target ${Math.round(dietSnapshot.proteinTarget)}g`
              : "Sync a meal plan to track protein"
          }
        />
        <StatCard
          icon={<Icon name="droplet" />}
          label="Hydration"
          value={Math.round(waterMl / 250)}
          unit="glasses"
          accent="linear-gradient(135deg, #38bdf8, #0ea5e9)"
          sub={`${waterMl} ml / ${waterGoal} ml`}
        />
      </div>

      <div className="cc-tracker-pillars">
        <article className={`cc-tracker-pillar ${pillarClass(workoutScore)}`}>
          <header>
            <div className="cc-tracker-pillar-icon cc-tracker-pillar-icon--workout">
              <Icon name="dumbbell" />
            </div>
            <div>
              <h4>Workout momentum</h4>
              <span>{workoutScore}% performance signal</span>
            </div>
            <button type="button" className="cc-tracker-link" onClick={() => onSwitchTab?.("workout")}>
              Open
            </button>
          </header>

          {loading ? (
            <div className="cc-loading">Loading…</div>
          ) : workouts.length === 0 ? (
            <p className="cc-tracker-pillar-empty">No sessions yet — start a workout to build your training signal.</p>
          ) : (
            <ul className="cc-tracker-mini-list">
              {workouts.slice(0, 4).map((session) => {
                const badge = sessionBadge(session);
                const title =
                  session.planDayLabel ||
                  session.summary?.focus ||
                  (session.source === "plan" ? "Plan workout" : "Training session");
                return (
                  <li key={session._id}>
                    <div>
                      <strong>{title}</strong>
                      <span>
                        {formatRelativeDate(session.performedAt || session.createdAt)} ·{" "}
                        {formatDuration(session.summary?.durationMinutes || session.durationMinutes)}
                      </span>
                    </div>
                    <Pill tone={badge.tone}>{badge.text}</Pill>
                  </li>
                );
              })}
            </ul>
          )}

          {prs.length > 0 && (
            <div className="cc-tracker-prs">
              <span className="cc-tracker-prs-label">Recent PRs</span>
              {prs.slice(0, 3).map((pr) => (
                <span key={pr._id || `${pr.exerciseName}-${pr.weight}`} className="cc-tracker-pr-chip">
                  🏆 {pr.exerciseName || pr.name}: {pr.weight}
                  {pr.unit || "kg"} × {pr.reps}
                </span>
              ))}
            </div>
          )}
        </article>

        <article className={`cc-tracker-pillar ${pillarClass(nutritionScore)}`}>
          <header>
            <div className="cc-tracker-pillar-icon cc-tracker-pillar-icon--nutrition">
              <Icon name="drumstick" />
            </div>
            <div>
              <h4>Nutrition sync</h4>
              <span>
                {dietSnapshot.activePlan
                  ? `${dietSnapshot.overallProgress.percent}% plan adherence`
                  : "No active diet plan"}
              </span>
            </div>
          </header>

          {!dietSnapshot.activePlan ? (
            <p className="cc-tracker-pillar-empty">
              Add a diet plan to track meal completion, calories, and protein beside your training data.
            </p>
          ) : (
            <>
              <div className="cc-tracker-nutrition-headline">
                <strong>{dietSnapshot.activePlan.title}</strong>
                <span>
                  {getPlanTypeLabel(dietSnapshot.activePlan)}
                  {dietSnapshot.activeDay?.isTrainingDay
                    ? ` · ${dietSnapshot.activeDay.workoutName || "Training day"}`
                    : " · Recovery fuel"}
                </span>
              </div>

              <div className="cc-tracker-macro-grid">
                <div className="cc-tracker-macro-item">
                  <div className="cc-tracker-macro-label">
                    <span>Calories</span>
                    <strong>
                      {Math.round(dietSnapshot.totals.completedCalories)} / {Math.round(dietSnapshot.targetCalories || dietSnapshot.totals.totalCalories)}
                    </strong>
                  </div>
                  <div className="cc-tracker-macro-track">
                    <div
                      className="cc-tracker-macro-fill calories"
                      style={{
                        width: `${clamp(
                          ((dietSnapshot.totals.completedCalories || 0) /
                            Math.max(1, dietSnapshot.targetCalories || dietSnapshot.totals.totalCalories || 1)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="cc-tracker-macro-item">
                  <div className="cc-tracker-macro-label">
                    <span>Protein</span>
                    <strong>
                      {Math.round(dietSnapshot.totals.completedProtein)}g / {Math.round(dietSnapshot.proteinTarget || dietSnapshot.totals.totalProtein)}g
                    </strong>
                  </div>
                  <div className="cc-tracker-macro-track">
                    <div
                      className="cc-tracker-macro-fill protein"
                      style={{
                        width: `${clamp(
                          ((dietSnapshot.totals.completedProtein || 0) /
                            Math.max(1, dietSnapshot.proteinTarget || dietSnapshot.totals.totalProtein || 1)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="cc-tracker-macro-item">
                  <div className="cc-tracker-macro-label">
                    <span>Meals</span>
                    <strong>
                      {dietSnapshot.dayProgress.completed} / {dietSnapshot.dayProgress.total}
                    </strong>
                  </div>
                  <div className="cc-tracker-macro-track">
                    <div
                      className="cc-tracker-macro-fill meals"
                      style={{ width: `${dietSnapshot.dayProgress.percent}%` }}
                    />
                  </div>
                </div>
              </div>

              <ul className="cc-tracker-meal-list">
                {dietSnapshot.mealPreview.map((meal, index) => (
                  <li key={`${meal.mealName}-${index}`} className={meal.completed ? "is-done" : ""}>
                    <div>
                      <strong>{getMealSlotLabel(meal)}</strong>
                      <span>{meal.mealName}</span>
                    </div>
                    <Pill tone={meal.completed ? "success" : "neutral"}>
                      {meal.completed ? "Done" : "Pending"}
                    </Pill>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>

        <article className={`cc-tracker-pillar ${pillarClass(recoveryScore)}`}>
          <header>
            <div className="cc-tracker-pillar-icon cc-tracker-pillar-icon--activity">
              <Icon name="footprints" />
            </div>
            <div>
              <h4>Recovery & activity</h4>
              <span>{recoveryScore}% daily recovery support</span>
            </div>
            <button type="button" className="cc-tracker-link" onClick={() => onSwitchTab?.("activity")}>
              Open
            </button>
          </header>

          <div className="cc-tracker-rings">
            <ProgressRing
              value={steps}
              goal={stepGoal}
              size={96}
              stroke={10}
              gradient={["#22d3ee", "#6366f1"]}
              label="Steps"
            />
            <ProgressRing
              value={waterMl}
              goal={waterGoal}
              size={96}
              stroke={10}
              gradient={["#38bdf8", "#0ea5e9"]}
              label="Water"
              unit="ml"
            />
            <ProgressRing
              value={sleepHours}
              goal={sleepGoal}
              size={96}
              stroke={10}
              gradient={["#818cf8", "#a855f7"]}
              label="Sleep"
              unit="h"
            />
          </div>

          <div className="cc-tracker-recovery-grid">
            <div>
              <strong>{formatCompact(steps)}</strong>
              <span>steps</span>
            </div>
            <div>
              <strong>{sleepHours || "—"}h</strong>
              <span>sleep</span>
            </div>
            <div>
              <strong>{Math.round(waterMl / 250)}</strong>
              <span>glasses</span>
            </div>
          </div>
        </article>
      </div>

      <Section title="Smart suggestions" subtitle="Small adjustments with the biggest upside today">
        {loading ? (
          <div className="cc-loading">Loading guidance…</div>
        ) : !suggestions.length ? (
          <Empty icon="✨" title="You are in a solid zone" hint="Keep training, eating, and recovering with the same consistency." />
        ) : (
          <div className="cc-tracker-suggestions">
            {suggestions.map((item, index) => (
              <article key={`${item.title}-${index}`} className={`cc-tracker-suggestion tone-${item.tone}`}>
                <div className="cc-tracker-suggestion-head">
                  <Pill tone={item.tone === "success" ? "success" : item.tone === "warn" ? "warn" : "neutral"}>
                    {item.tone === "success"
                      ? "Good move"
                      : item.tone === "warn"
                        ? "Priority"
                        : item.tone === "info"
                          ? "Coach tip"
                          : "Suggestion"}
                  </Pill>
                  {item.actionTab ? (
                    <button
                      type="button"
                      className="cc-tracker-inline-link"
                      onClick={() => onSwitchTab?.(item.actionTab)}
                    >
                      {item.actionLabel || "Open"}
                    </button>
                  ) : null}
                </div>
                <h4>{item.title}</h4>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        )}
      </Section>

      <Section title="Weekly movement trend" subtitle="Your activity load across the last 7 days">
        {loading ? (
          <div className="cc-loading">Loading…</div>
        ) : !week?.daily?.length ? (
          <Empty icon="📊" title="No weekly activity yet" hint="Log steps or sync a device to see trends." />
        ) : (
          <>
            <BarChart
              width={620}
              height={130}
              points={weekSteps}
              labels={weekLabels}
              gradient={["#22d3ee", "#ec4899"]}
            />
            <div className="cc-week-summary cc-tracker-week-summary">
              <div>
                <strong>{week.summary?.avgSteps?.toLocaleString?.() ?? "—"}</strong>
                <span>avg steps</span>
              </div>
              <div>
                <strong>{week.summary?.avgSleepHours ?? "—"}</strong>
                <span>avg sleep (h)</span>
              </div>
              <div>
                <strong>{week.summary?.totalCalories ?? "—"}</strong>
                <span>kcal burned</span>
              </div>
              <div>
                <strong>{dietSnapshot.activePlan ? `${dietSnapshot.overallProgress.percent}%` : "—"}</strong>
                <span>nutrition adherence</span>
              </div>
            </div>
          </>
        )}
      </Section>

      <Section title="Recent training log" subtitle="Latest sessions from your workout history">
        {loading ? (
          <div className="cc-loading">Loading…</div>
        ) : workouts.length === 0 ? (
          <Empty
            icon="💪"
            title="No workouts logged"
            hint="Complete a plan session or free workout to populate this feed."
          />
        ) : (
          <ul className="cc-tracker-timeline">
            {workouts.slice(0, 8).map((session, i) => {
              const badge = sessionBadge(session);
              const sets = session.summary?.totalSets ?? session.setsLogged ?? 0;
              const volume = session.summary?.totalVolumeKg ?? session.totalVolume;
              return (
                <li key={session._id} style={{ "--delay": `${i * 40}ms` }}>
                  <div className="cc-tracker-timeline-dot" />
                  <div className="cc-tracker-timeline-card">
                    <div className="cc-tracker-timeline-head">
                      <strong>{session.planDayLabel || session.summary?.focus || "Workout session"}</strong>
                      <Pill tone={badge.tone}>{badge.text}</Pill>
                    </div>
                    <p>
                      {formatRelativeDate(session.performedAt || session.createdAt)} ·{" "}
                      {formatDuration(session.summary?.durationMinutes || session.durationMinutes)} · {sets} sets
                      {volume ? ` · ${Math.round(volume)} kg volume` : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <button
        type="button"
        className="cc-cta cc-cta-ghost cc-tracker-refresh"
        onClick={refresh}
        disabled={loading}
      >
        {loading ? "Refreshing…" : "Refresh dashboard"}
      </button>
    </div>
  );
};
