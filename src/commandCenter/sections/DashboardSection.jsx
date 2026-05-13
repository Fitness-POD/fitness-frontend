import React, { useEffect, useState } from "react";
import { StatCard, XpBar, BadgeChip, Section, Empty, Icon, Pill } from "../components/Primitives.jsx";

export const DashboardSection = ({ apis, onSwitchTab }) => {
  const [profile, setProfile] = useState(null);
  const [habitsToday, setHabitsToday] = useState(null);
  const [activityToday, setActivityToday] = useState(null);
  const [recovery, setRecovery] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    const load = async () => {
      setLoading(true);
      const results = await Promise.allSettled([
        apis.habit.gamification(),
        apis.habit.today(),
        apis.activity.today(),
        apis.workout.recovery(),
        apis.workout.history({ limit: 3 }),
      ]);
      if (!live) return;
      const [g, ht, at, rec, hist] = results;
      if (g.status === "fulfilled") setProfile(g.value.profile);
      if (ht.status === "fulfilled") setHabitsToday(ht.value);
      if (at.status === "fulfilled") setActivityToday(at.value.activity);
      if (rec.status === "fulfilled") setRecovery(rec.value);
      if (hist.status === "fulfilled") setHistory(hist.value.items || []);
      setLoading(false);
    };
    load();
    return () => { live = false; };
  }, [apis]);

  if (loading && !profile) {
    return <div className="cc-loading">Loading your fitness HQ…</div>;
  }

  const recentBadges = (profile?.badges || []).slice(-6).reverse();

  return (
    <div className="cc-dashboard">
      <div className="cc-hero">
        <div className="cc-hero-left">
          <Pill tone="gold"><Icon name="sparkles" size={14} /> Fitness Command Center</Pill>
          <h2>
            Level <span className="cc-hero-level">{profile?.level || 1}</span>
          </h2>
          <p>{streakTagline(profile?.overallStreak)}</p>
          <XpBar
            current={profile?.xpInCurrentLevel || 0}
            total={(profile?.xpInCurrentLevel || 0) + (profile?.xpToNextLevel || 100)}
            level={profile?.level || 1}
          />
          <div className="cc-hero-stats">
            <div>
              <div className="cc-hero-stat-value">{profile?.totalXP || 0}</div>
              <div className="cc-hero-stat-label">Total XP</div>
            </div>
            <div>
              <div className="cc-hero-stat-value">
                {profile?.overallStreak || 0}<span className="cc-hero-stat-suffix">d</span>
              </div>
              <div className="cc-hero-stat-label">Current Streak</div>
            </div>
            <div>
              <div className="cc-hero-stat-value">{profile?.badges?.length || 0}</div>
              <div className="cc-hero-stat-label">Badges</div>
            </div>
            <div>
              <div className="cc-hero-stat-value">{profile?.stats?.totalWorkouts || 0}</div>
              <div className="cc-hero-stat-label">Workouts</div>
            </div>
          </div>
        </div>
        <div className="cc-hero-right">
          <div className="cc-flame">
            <div className="cc-flame-emoji">🔥</div>
            <div className="cc-flame-count">{profile?.overallStreak || 0}</div>
            <div className="cc-flame-label">day streak</div>
          </div>
        </div>
      </div>

      <div className="cc-grid-4">
        <StatCard
          icon={<Icon name="footprints" />}
          label="Steps today"
          value={(activityToday?.steps || 0).toLocaleString()}
          sub={`${activityToday?.distanceKm || 0} km · ${activityToday?.caloriesBurned || 0} kcal`}
          accent="linear-gradient(135deg, #22d3ee, #6366f1)"
          onClick={() => onSwitchTab?.("activity")}
        />
        <StatCard
          icon={<Icon name="droplet" />}
          label="Water"
          value={Math.round((activityToday?.waterIntake?.totalMl || 0) / 100) / 10}
          unit="L"
          sub={`Goal ${Math.round((activityToday?.waterIntake?.goalMl || 3000) / 100) / 10} L`}
          accent="linear-gradient(135deg, #06b6d4, #3b82f6)"
          onClick={() => onSwitchTab?.("activity")}
        />
        <StatCard
          icon={<Icon name="moon" />}
          label="Sleep"
          value={fmtHrs(activityToday?.sleep?.durationMinutes)}
          unit="h"
          sub={activityToday?.sleep?.quality && activityToday.sleep.quality !== "unknown" ? activityToday.sleep.quality : "Log tonight"}
          accent="linear-gradient(135deg, #6366f1, #a855f7)"
          onClick={() => onSwitchTab?.("activity")}
        />
        <StatCard
          icon={<Icon name="check-circle" />}
          label="Habits today"
          value={`${habitsToday?.completedCount || 0}/${habitsToday?.totalCount || 0}`}
          sub={habitsToday?.totalCount
            ? `${Math.round(((habitsToday.completedCount || 0) / habitsToday.totalCount) * 100)}% complete`
            : "Add your first habit"}
          accent="linear-gradient(135deg, #22c55e, #84cc16)"
          onClick={() => onSwitchTab?.("habit")}
        />
      </div>

      <Section
        title="Recovery status"
        subtitle="From your recent training load"
        action={<Pill tone={recoveryTone(recovery?.recommendation)}>{recovery?.recommendation?.replace(/_/g, " ") || "—"}</Pill>}
      >
        <p className="cc-recovery-msg">{recovery?.message}</p>
        {recovery?.fatiguedMuscleGroups?.length > 0 && (
          <div className="cc-recovery-tags">
            {recovery.fatiguedMuscleGroups.map((mg) => (
              <span key={mg} className="cc-tag">{mg}</span>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Recent badges"
        subtitle="Your fitness achievements"
        action={profile?.badges?.length > 6 ? <button className="cc-link" onClick={() => onSwitchTab?.("habit")}>View all</button> : null}
      >
        {recentBadges.length === 0 ? (
          <Empty
            icon="🏅"
            title="No badges yet"
            hint="Log a workout or check in a habit to earn your first badge."
          />
        ) : (
          <div className="cc-badges-row">
            {recentBadges.map((b, i) => <BadgeChip key={`${b.code}-${i}`} badge={b} />)}
          </div>
        )}
      </Section>

      <Section
        title="Recent workouts"
        subtitle="Your last sessions"
        action={<button className="cc-link" onClick={() => onSwitchTab?.("workout")}>Open workouts</button>}
      >
        {history.length === 0 ? (
          <Empty icon="🏋️" title="No workouts logged" hint="Start with a quick workout from the Workouts tab." />
        ) : (
          <ul className="cc-history-list">
            {history.map((s) => (
              <li key={s._id} className="cc-history-row">
                <div>
                  <h4>{s.title}</h4>
                  <p>{new Date(s.performedAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {s.exercises.length} exercises</p>
                </div>
                <div className="cc-history-meta">
                  <span>{(s.totalVolume || 0).toLocaleString()} kg vol</span>
                  <span>{s.totalSets} sets</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
};

const fmtHrs = (mins) => (mins ? (mins / 60).toFixed(1) : "—");

const streakTagline = (s) => {
  if (!s || s < 1) return "Get a streak going — every action counts.";
  if (s < 3) return "You're building momentum. Keep it up.";
  if (s < 7) return "Great rhythm. Don't miss a beat.";
  if (s < 30) return "On fire — this is what consistency looks like.";
  return "You're a machine. Legendary streak.";
};

const recoveryTone = (rec) => {
  if (rec === "train") return "success";
  if (rec === "full_rest") return "danger";
  return "warn";
};
