import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BarChart } from "../components/Sparkline.jsx";
import { ProgressRing } from "../components/ProgressRing.jsx";
import { Section, StatCard, Pill, Icon, Empty } from "../components/Primitives.jsx";

const COMPLETION_LABELS = {
  full: "Completed",
  partial: "Partial",
  skipped: "Ended early",
};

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

function sessionBadge(session) {
  const completion = session?.summary?.completionStatus;
  if (completion && COMPLETION_LABELS[completion]) {
    return { text: COMPLETION_LABELS[completion], tone: completion === "full" ? "success" : completion === "partial" ? "warn" : "neutral" };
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

function computeWellnessIndex({ habitPct, steps, stepGoal, waterMl, waterGoal, workoutsWeek }) {
  const habitScore = habitPct;
  const stepScore = stepGoal > 0 ? Math.min(100, Math.round((steps / stepGoal) * 100)) : 0;
  const waterScore = waterGoal > 0 ? Math.min(100, Math.round((waterMl / waterGoal) * 100)) : 0;
  const activityScore = Math.round((stepScore + waterScore) / 2);
  const workoutScore = Math.min(100, workoutsWeek.length * 34);
  return Math.round(habitScore * 0.35 + activityScore * 0.35 + workoutScore * 0.3);
}

export const TrackerSection = ({ apis, notify, onSwitchTab }) => {
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState(null);
  const [week, setWeek] = useState(null);
  const [habitToday, setHabitToday] = useState(null);
  const [gamification, setGamification] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [prs, setPrs] = useState([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [todayRes, weekRes, habitRes, gameRes, historyRes, prsRes] = await Promise.allSettled([
        apis.activity.today(),
        apis.activity.week(),
        apis.habit.today(),
        apis.habit.gamification(),
        apis.workout.history({ limit: 12, page: 1 }),
        apis.workout.prs({ limit: 4 }),
      ]);

      if (todayRes.status === "fulfilled") setToday(todayRes.value);
      if (weekRes.status === "fulfilled") setWeek(weekRes.value);
      if (habitRes.status === "fulfilled") setHabitToday(habitRes.value);
      if (gameRes.status === "fulfilled") setGamification(gameRes.value);
      if (historyRes.status === "fulfilled") setWorkouts(historyRes.value?.items || []);
      if (prsRes.status === "fulfilled") setPrs(prsRes.value?.prs || prsRes.value?.items || []);
    } catch (e) {
      notify?.(e.response?.data?.error || "Could not load tracker");
    } finally {
      setLoading(false);
    }
  }, [apis, notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const profile = gamification?.profile || gamification;
  const completedToday = habitToday?.completedCount || 0;
  const totalToday = habitToday?.totalCount || 0;
  const habitPct = totalToday ? Math.round((completedToday / totalToday) * 100) : 0;

  const steps = today?.steps || 0;
  const stepGoal = today?.goals?.steps || 10000;
  const waterMl = today?.waterMl || 0;
  const waterGoal = today?.goals?.waterMl || 2500;

  const workoutsWeek = useMemo(() => workoutsInLastDays(workouts, 7), [workouts]);
  const wellnessIndex = useMemo(
    () => computeWellnessIndex({ habitPct, steps, stepGoal, waterMl, waterGoal, workoutsWeek }),
    [habitPct, steps, stepGoal, waterMl, waterGoal, workoutsWeek]
  );

  const totalSetsWeek = useMemo(
    () => workoutsWeek.reduce((sum, s) => sum + (s.summary?.totalSets || s.setsLogged || 0), 0),
    [workoutsWeek]
  );

  const weekSteps = week?.daily?.map((d) => d.steps || 0) || [];
  const weekLabels =
    week?.daily?.map((d) => new Date(d.date).toLocaleDateString(undefined, { weekday: "short" })) || [];

  const pillarClass = (score) => {
    if (score >= 80) return "is-strong";
    if (score >= 50) return "is-mid";
    return "is-low";
  };

  const workoutPillarScore = Math.min(100, workoutsWeek.length * 34);
  const activityPillarScore = Math.round(
    (Math.min(100, (steps / Math.max(1, stepGoal)) * 100) +
      Math.min(100, (waterMl / Math.max(1, waterGoal)) * 100)) /
      2
  );

  return (
    <div className="cc-tracker">
      <div className="cc-tracker-hero">
        <div className="cc-tracker-hero-copy">
          <Pill tone="gold">
            <Icon name="chart" size={14} /> Unified tracker
          </Pill>
          <h2>Your fitness pulse</h2>
          <p>Workouts, daily activity, and habits — one live dashboard so nothing slips through.</p>
          <div className="cc-tracker-hero-chips">
            <span>
              <Icon name="dumbbell" size={14} /> {workoutsWeek.length} workouts · 7d
            </span>
            <span>
              <Icon name="footprints" size={14} /> {steps.toLocaleString()} steps today
            </span>
            <span>
              <Icon name="check-circle" size={14} /> {completedToday}/{totalToday} habits
            </span>
          </div>
        </div>
        <div className="cc-tracker-wellness">
          <ProgressRing
            value={wellnessIndex}
            goal={100}
            size={168}
            stroke={14}
            gradient={["#22d3ee", "#a855f7", "#ec4899"]}
            label="Wellness"
            sublabel="index"
            unit="%"
          />
          <p className="cc-tracker-wellness-hint">
            Blends habits, activity rings, and weekly training volume.
          </p>
        </div>
      </div>

      <div className="cc-tracker-stats">
        <StatCard
          icon={<Icon name="flame" />}
          label="Habit streak"
          value={profile?.overallStreak ?? 0}
          unit="d"
          accent="linear-gradient(135deg, #f97316, #ef4444)"
          sub={`Level ${profile?.level || 1} · ${profile?.totalXP || 0} XP`}
        />
        <StatCard
          icon={<Icon name="footprints" />}
          label="Steps today"
          value={steps.toLocaleString()}
          accent="linear-gradient(135deg, #22d3ee, #6366f1)"
          sub={`Goal ${stepGoal.toLocaleString()}`}
        />
        <StatCard
          icon={<Icon name="dumbbell" />}
          label="Sets this week"
          value={totalSetsWeek}
          accent="linear-gradient(135deg, #a855f7, #ec4899)"
          sub={`${workoutsWeek.length} session${workoutsWeek.length === 1 ? "" : "s"}`}
        />
        <StatCard
          icon={<Icon name="droplet" />}
          label="Water"
          value={Math.round(waterMl / 250)}
          unit="glasses"
          accent="linear-gradient(135deg, #38bdf8, #0ea5e9)"
          sub={`${waterMl} ml / ${waterGoal} ml`}
        />
      </div>

      <div className="cc-tracker-pillars">
        <article className={`cc-tracker-pillar ${pillarClass(workoutPillarScore)}`}>
          <header>
            <div className="cc-tracker-pillar-icon cc-tracker-pillar-icon--workout">
              <Icon name="dumbbell" />
            </div>
            <div>
              <h4>Workout</h4>
              <span>{workoutPillarScore}% weekly momentum</span>
            </div>
            <button type="button" className="cc-tracker-link" onClick={() => onSwitchTab?.("workout")}>
              Open
            </button>
          </header>
          {loading ? (
            <div className="cc-loading">Loading…</div>
          ) : workouts.length === 0 ? (
            <p className="cc-tracker-pillar-empty">No sessions yet — start a plan workout to build history.</p>
          ) : (
            <ul className="cc-tracker-mini-list">
              {workouts.slice(0, 4).map((s) => {
                const badge = sessionBadge(s);
                const title =
                  s.planDayLabel ||
                  s.summary?.focus ||
                  (s.source === "plan" ? "Plan workout" : "Training session");
                return (
                  <li key={s._id}>
                    <div>
                      <strong>{title}</strong>
                      <span>
                        {formatRelativeDate(s.performedAt || s.createdAt)} ·{" "}
                        {formatDuration(s.summary?.durationMinutes || s.durationMinutes)}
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

        <article className={`cc-tracker-pillar ${pillarClass(activityPillarScore)}`}>
          <header>
            <div className="cc-tracker-pillar-icon cc-tracker-pillar-icon--activity">
              <Icon name="footprints" />
            </div>
            <div>
              <h4>Activity</h4>
              <span>{activityPillarScore}% of daily targets</span>
            </div>
            <button type="button" className="cc-tracker-link" onClick={() => onSwitchTab?.("activity")}>
              Open
            </button>
          </header>
          <div className="cc-tracker-rings">
            <ProgressRing
              value={steps}
              goal={stepGoal}
              size={100}
              stroke={10}
              gradient={["#22d3ee", "#6366f1"]}
              label="Steps"
            />
            <ProgressRing
              value={waterMl}
              goal={waterGoal}
              size={100}
              stroke={10}
              gradient={["#38bdf8", "#0ea5e9"]}
              label="Water"
              unit="ml"
            />
            <ProgressRing
              value={Math.round((today?.sleepMinutes || 0) / 60)}
              goal={today?.goals?.sleepHours || 8}
              size={100}
              stroke={10}
              gradient={["#818cf8", "#a855f7"]}
              label="Sleep"
              unit="h"
            />
          </div>
          {weekSteps.length > 0 && (
            <div className="cc-tracker-chart-wrap">
              <BarChart
                width={280}
                height={72}
                points={weekSteps}
                labels={weekLabels}
                gradient={["#22d3ee", "#a855f7"]}
              />
            </div>
          )}
        </article>

        <article className={`cc-tracker-pillar ${pillarClass(habitPct)}`}>
          <header>
            <div className="cc-tracker-pillar-icon cc-tracker-pillar-icon--habit">
              <Icon name="check-circle" />
            </div>
            <div>
              <h4>Habits</h4>
              <span>
                {completedToday}/{totalToday} done today ({habitPct}%)
              </span>
            </div>
            <button type="button" className="cc-tracker-link" onClick={() => onSwitchTab?.("habit")}>
              Open
            </button>
          </header>
          {loading ? (
            <div className="cc-loading">Loading…</div>
          ) : !habitToday?.habits?.length ? (
            <p className="cc-tracker-pillar-empty">Add habits to track streaks and XP here.</p>
          ) : (
            <ul className="cc-tracker-habit-bars">
              {habitToday.habits.map((h) => {
                const weekDone = h.weekProgress?.completed ?? (h.completedToday ? 1 : 0);
                const weekTotal = h.weekProgress?.scheduled ?? 7;
                const pct = weekTotal ? Math.round((weekDone / weekTotal) * 100) : h.completedToday ? 100 : 0;
                return (
                  <li key={h._id}>
                    <div className="cc-tracker-habit-row">
                      <span className="cc-tracker-habit-name">
                        <Icon name={h.icon} size={14} /> {h.name}
                      </span>
                      <span>{h.completedToday ? "✓ Today" : "Pending"}</span>
                    </div>
                    <div className="cc-tracker-habit-track">
                      <div
                        className="cc-tracker-habit-fill"
                        style={{ width: `${pct}%`, background: h.color || "#a855f7" }}
                      />
                    </div>
                    <span className="cc-tracker-habit-meta">🔥 {h.currentStreak || 0}d · +{h.xpPerCheckIn || 0} XP</span>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </div>

      <Section title="7-day activity trend" subtitle="Steps across the week">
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
                <strong>{week.summary?.avgMood ?? "—"}</strong>
                <span>avg mood</span>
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
            {workouts.slice(0, 8).map((s, i) => {
              const badge = sessionBadge(s);
              const sets = s.summary?.totalSets ?? s.setsLogged ?? 0;
              const vol = s.summary?.totalVolumeKg ?? s.totalVolume;
              return (
                <li key={s._id} style={{ "--delay": `${i * 40}ms` }}>
                  <div className="cc-tracker-timeline-dot" />
                  <div className="cc-tracker-timeline-card">
                    <div className="cc-tracker-timeline-head">
                      <strong>
                        {s.planDayLabel || s.summary?.focus || "Workout session"}
                      </strong>
                      <Pill tone={badge.tone}>{badge.text}</Pill>
                    </div>
                    <p>
                      {formatRelativeDate(s.performedAt || s.createdAt)} ·{" "}
                      {formatDuration(s.summary?.durationMinutes || s.durationMinutes)} · {sets} sets
                      {vol ? ` · ${Math.round(vol)} kg volume` : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <button type="button" className="cc-cta cc-cta-ghost cc-tracker-refresh" onClick={refresh} disabled={loading}>
        {loading ? "Refreshing…" : "Refresh dashboard"}
      </button>
    </div>
  );
};
