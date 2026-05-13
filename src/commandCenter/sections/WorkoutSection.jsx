import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Section, StatCard, Empty, Icon, Pill, Modal } from "../components/Primitives.jsx";
import { Sparkline } from "../components/Sparkline.jsx";

export const WorkoutSection = ({ apis, notify }) => {
  const [exercises, setExercises] = useState([]);
  const [history, setHistory] = useState([]);
  const [prs, setPrs] = useState([]);
  const [recovery, setRecovery] = useState(null);
  const [muscleStats, setMuscleStats] = useState([]);
  const [loading, setLoading] = useState(true);

  const [loggerOpen, setLoggerOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPlan, setAiPlan] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [chartExerciseId, setChartExerciseId] = useState("");
  const [chartMetric, setChartMetric] = useState("estimated1RM");
  const [chartData, setChartData] = useState({ points: [], metric: "estimated1RM" });
  const [overload, setOverload] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      apis.workout.listExercises(),
      apis.workout.history({ limit: 10 }),
      apis.workout.prs(),
      apis.workout.recovery(),
      apis.workout.muscleStats({ days: 28 }),
    ]);
    const [ex, hist, pr, rec, ms] = results;

    let exerciseList = ex.status === "fulfilled" ? (ex.value.exercises || []) : [];
    if (ex.status === "fulfilled" && exerciseList.length === 0) {
      try {
        await apis.workout.seedExercises();
        const reload = await apis.workout.listExercises();
        exerciseList = reload.exercises || [];
      } catch {}
    }

    setExercises(exerciseList);
    if (hist.status === "fulfilled") setHistory(hist.value.items || []);
    if (pr.status === "fulfilled") setPrs(pr.value.records || []);
    if (rec.status === "fulfilled") setRecovery(rec.value);
    if (ms.status === "fulfilled") setMuscleStats(ms.value.byMuscleGroup || []);
    if (!chartExerciseId && exerciseList[0]) setChartExerciseId(exerciseList[0]._id);

    const errs = results.filter((r) => r.status === "rejected");
    if (errs.length) {
      const first = errs[0].reason;
      if (first?.response?.status === 429) {
        notify?.("Rate limit hit — please wait a few seconds.", "warn");
      } else {
        notify?.(first?.response?.data?.error || "Some workout data failed to load");
      }
    }
    setLoading(false);
  }, [apis, chartExerciseId, notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!chartExerciseId) return;
    let live = true;
    Promise.all([
      apis.workout.progressChart({ exerciseId: chartExerciseId, metric: chartMetric, days: 180 }),
      apis.workout.overload({ exerciseId: chartExerciseId }),
    ])
      .then(([c, o]) => {
        if (!live) return;
        setChartData(c);
        setOverload(o);
      })
      .catch(() => {});
    return () => { live = false; };
  }, [apis, chartExerciseId, chartMetric]);

  const handleLogged = async (result) => {
    setLoggerOpen(false);
    notify?.(`Workout saved · +${result.xpEarned} XP${result.newPRs?.length ? ` · ${result.newPRs.length} new PR${result.newPRs.length > 1 ? "s" : ""}!` : ""}`, "success");
    await refresh();
  };

  const runRecommend = async () => {
    setAiLoading(true);
    setAiPlan(null);
    try {
      const data = await apis.workout.recommend({
        goals: "general strength and hypertrophy",
        durationMinutes: 60,
        experience: "intermediate",
      });
      setAiPlan(data);
    } catch (e) {
      notify?.(e.response?.data?.error || "Failed to generate workout");
    } finally {
      setAiLoading(false);
    }
  };

  const chartSeries = chartData.points.map((p) => p.value);
  const totalVolume28d = muscleStats.reduce((s, m) => s + (m.totalVolume || 0), 0);

  return (
    <div className="cc-workout">
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-primary" onClick={() => setLoggerOpen(true)}>
          <Icon name="plus" /> Log a Workout
        </button>
        <button
          className="cc-cta cc-cta-ghost"
          onClick={() => { setAiOpen(true); runRecommend(); }}
        >
          <Icon name="sparkles" /> AI Recommend
        </button>
        <div className="cc-action-spacer" />
        <Pill tone={recovery?.recommendation === "train" ? "success" : recovery?.recommendation === "full_rest" ? "danger" : "warn"}>
          {recovery?.recommendation?.replace(/_/g, " ") || "—"}
        </Pill>
      </div>

      <div className="cc-grid-4">
        <StatCard
          icon={<Icon name="dumbbell" />}
          label="Last 28d sessions"
          value={muscleStats.reduce((s, m) => s + (m.sessions || 0), 0)}
          accent="linear-gradient(135deg, #ef4444, #f97316)"
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="28d volume"
          value={Math.round(totalVolume28d / 1000)}
          unit="t"
          accent="linear-gradient(135deg, #f59e0b, #ef4444)"
        />
        <StatCard
          icon={<Icon name="trophy" />}
          label="Personal records"
          value={prs.length}
          accent="linear-gradient(135deg, #eab308, #f59e0b)"
        />
        <StatCard
          icon={<Icon name="target" />}
          label="Exercises tracked"
          value={exercises.filter((e) => e.createdBy).length + " + " + exercises.filter((e) => e.isSystem).length}
          sub="custom + system"
          accent="linear-gradient(135deg, #8b5cf6, #ec4899)"
        />
      </div>

      <Section title="Progress chart" subtitle="Track strength over time">
        <div className="cc-chart-controls">
          <select value={chartExerciseId} onChange={(e) => setChartExerciseId(e.target.value)}>
            {exercises.map((ex) => (
              <option key={ex._id} value={ex._id}>{ex.name}</option>
            ))}
          </select>
          <div className="cc-chart-metrics">
            {[
              { id: "estimated1RM", label: "Est. 1RM" },
              { id: "max_weight", label: "Max weight" },
              { id: "total_volume", label: "Volume" },
              { id: "max_reps", label: "Max reps" },
            ].map((m) => (
              <button
                key={m.id}
                className={`cc-chip${chartMetric === m.id ? " active" : ""}`}
                onClick={() => setChartMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="cc-chart-canvas">
          <Sparkline points={chartSeries} width={620} height={140} showDots stroke="#a855f7" fill="rgba(168,85,247,0.2)" />
        </div>
        {overload?.hasEnoughData && (
          <div className={`cc-overload-card cc-overload-${overload.trend}`}>
            <strong>{overload.trend.toUpperCase()}</strong>
            <span>{overload.message}</span>
          </div>
        )}
      </Section>

      <Section title="Muscle group volume (28d)" subtitle="Make sure you're hitting everything">
        {muscleStats.length === 0 ? (
          <Empty icon="🦾" title="No volume yet" hint="Log a workout to see your muscle balance." />
        ) : (
          <div className="cc-muscle-grid">
            {muscleStats.sort((a, b) => b.totalVolume - a.totalVolume).map((m) => (
              <div key={m.muscleGroup} className="cc-muscle-card">
                <header>
                  <span className="cc-muscle-name">{m.muscleGroup.replace("_", " ")}</span>
                  <span className="cc-muscle-sessions">{m.sessions} sessions</span>
                </header>
                <div className="cc-muscle-vol">{m.totalVolume.toLocaleString()} kg</div>
                <div className="cc-muscle-bar">
                  <div
                    className="cc-muscle-bar-fill"
                    style={{ width: `${Math.min(100, (m.totalVolume / Math.max(1, totalVolume28d)) * 100 * 3)}%` }}
                  />
                </div>
                <div className="cc-muscle-sets">{m.totalSets} sets</div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Personal records" subtitle="Your best lifts">
        {prs.length === 0 ? (
          <Empty icon="🏆" title="No PRs yet" hint="Every PR is automatically detected when you log a workout." />
        ) : (
          <div className="cc-pr-grid">
            {prs.slice(0, 12).map((p) => (
              <div key={p._id} className={`cc-pr-card cc-pr-${p.type}`}>
                <div className="cc-pr-type">{p.type.replace("_", " ")}</div>
                <div className="cc-pr-value">{p.value} <span>{p.unit}</span></div>
                <div className="cc-pr-name">{p.exerciseName}</div>
                <div className="cc-pr-meta">
                  {p.reps > 0 && `${p.reps} reps`}{p.previousValue > 0 && ` · +${(p.value - p.previousValue).toFixed(1)} from last`}
                </div>
                <div className="cc-pr-date">{new Date(p.achievedAt).toLocaleDateString()}</div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Workout history"
        action={<button className="cc-link" onClick={refresh}>Refresh</button>}
      >
        {loading && !history.length ? (
          <div className="cc-loading">Loading…</div>
        ) : history.length === 0 ? (
          <Empty icon="📒" title="No sessions yet" hint="Tap “Log a Workout” to get started." />
        ) : (
          <ul className="cc-history-list">
            {history.map((s) => (
              <li key={s._id} className="cc-history-row">
                <div>
                  <h4>{s.title}</h4>
                  <p>
                    {new Date(s.performedAt).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                    {" · "}{s.exercises.length} exercises · {s.totalSets} sets
                  </p>
                  <div className="cc-history-tags">
                    {(s.muscleGroupsHit || []).map((mg) => <span key={mg} className="cc-tag">{mg}</span>)}
                  </div>
                </div>
                <div className="cc-history-meta">
                  <span>{(s.totalVolume || 0).toLocaleString()} kg</span>
                  {s.durationMinutes > 0 && <span>{s.durationMinutes} min</span>}
                  {s.estimatedCalories > 0 && <span>~{s.estimatedCalories} kcal</span>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <WorkoutLoggerModal
        open={loggerOpen}
        onClose={() => setLoggerOpen(false)}
        exercises={exercises}
        apis={apis}
        onLogged={handleLogged}
      />

      <Modal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title="AI Workout Recommendation"
        size="lg"
        footer={
          <>
            <button className="cc-cta cc-cta-ghost" onClick={runRecommend} disabled={aiLoading}>
              {aiLoading ? "Generating…" : "Regenerate"}
            </button>
            <button className="cc-cta cc-cta-primary" onClick={() => setAiOpen(false)}>Done</button>
          </>
        }
      >
        {aiLoading && <div className="cc-loading">Coach is designing your session…</div>}
        {!aiLoading && aiPlan && (
          <AiPlanView plan={aiPlan.plan} recovery={aiPlan.recoveryStatus} />
        )}
      </Modal>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
const AiPlanView = ({ plan, recovery }) => {
  if (!plan) return null;
  return (
    <div className="cc-ai-plan">
      <div className="cc-ai-plan-head">
        <h3>{plan.title}</h3>
        <Pill tone="gold">{plan.focus}</Pill>
      </div>
      {recovery && (
        <p className="cc-ai-plan-recovery">
          <strong>Recovery:</strong> {recovery.message}
        </p>
      )}
      {plan.warmup && (
        <div className="cc-ai-plan-block">
          <h4>Warm-up</h4>
          <p>{plan.warmup}</p>
        </div>
      )}
      <div className="cc-ai-plan-block">
        <h4>Workout</h4>
        <table className="cc-ai-plan-table">
          <thead>
            <tr>
              <th>Exercise</th><th>Group</th><th>Sets × Reps</th><th>Rest</th>
            </tr>
          </thead>
          <tbody>
            {(plan.exercises || []).map((ex, i) => (
              <tr key={i}>
                <td>{ex.name}</td>
                <td>{ex.muscleGroup}</td>
                <td>{ex.sets} × {ex.repsLow}-{ex.repsHigh}</td>
                <td>{ex.restSeconds}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {plan.cooldown && (
        <div className="cc-ai-plan-block">
          <h4>Cool-down</h4>
          <p>{plan.cooldown}</p>
        </div>
      )}
      {Array.isArray(plan.coachingTips) && plan.coachingTips.length > 0 && (
        <div className="cc-ai-plan-block">
          <h4>Coaching tips</h4>
          <ul>
            {plan.coachingTips.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
const newSet = () => ({ reps: "", weight: "", rpe: "", isWarmup: false });

const WorkoutLoggerModal = ({ open, onClose, exercises, apis, onLogged }) => {
  const [title, setTitle] = useState("Workout");
  const [durationMinutes, setDuration] = useState("");
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      setItems([]); setSearch(""); setTitle("Workout"); setDuration("");
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((e) => {
      if (muscleFilter && e.muscleGroup !== muscleFilter) return false;
      if (!q) return true;
      return e.name.toLowerCase().includes(q);
    }).slice(0, 60);
  }, [exercises, search, muscleFilter]);

  const muscleGroups = useMemo(() => {
    const set = new Set(exercises.map((e) => e.muscleGroup));
    return Array.from(set);
  }, [exercises]);

  const addExercise = (ex) => {
    if (items.find((it) => it.exerciseId === ex._id)) return;
    setItems((prev) => [
      ...prev,
      { exerciseId: ex._id, exerciseName: ex.name, muscleGroup: ex.muscleGroup, sets: [newSet()] },
    ]);
  };

  const updateSet = (exIdx, setIdx, key, value) => {
    setItems((prev) => prev.map((it, i) => {
      if (i !== exIdx) return it;
      const sets = it.sets.map((s, j) => (j === setIdx ? { ...s, [key]: value } : s));
      return { ...it, sets };
    }));
  };

  const addSet = (exIdx) =>
    setItems((prev) => prev.map((it, i) => (i === exIdx ? { ...it, sets: [...it.sets, newSet()] } : it)));

  const removeSet = (exIdx, setIdx) =>
    setItems((prev) => prev.map((it, i) => {
      if (i !== exIdx) return it;
      const sets = it.sets.filter((_, j) => j !== setIdx);
      return { ...it, sets: sets.length ? sets : [newSet()] };
    }));

  const removeExercise = (exIdx) =>
    setItems((prev) => prev.filter((_, i) => i !== exIdx));

  const submit = async () => {
    if (items.length === 0) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim() || "Workout",
        durationMinutes: Number(durationMinutes) || 0,
        exercises: items.map((it) => ({
          exerciseId: it.exerciseId,
          sets: it.sets
            .map((s) => ({
              reps: Number(s.reps) || 0,
              weight: Number(s.weight) || 0,
              rpe: s.rpe ? Number(s.rpe) : null,
              isWarmup: Boolean(s.isWarmup),
            }))
            .filter((s) => s.reps > 0),
        })).filter((ex) => ex.sets.length > 0),
      };
      if (payload.exercises.length === 0) {
        setSaving(false);
        return;
      }
      const result = await apis.workout.logWorkout(payload);
      onLogged(result);
    } catch (e) {
      alert(e.response?.data?.error || "Failed to save workout");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log a workout"
      size="lg"
      footer={
        <>
          <button className="cc-cta cc-cta-ghost" onClick={onClose}>Cancel</button>
          <button
            className="cc-cta cc-cta-primary"
            onClick={submit}
            disabled={saving || items.length === 0}
          >
            {saving ? "Saving…" : `Save workout${items.length ? ` (${items.length} ex)` : ""}`}
          </button>
        </>
      }
    >
      <div className="cc-logger">
        <div className="cc-logger-meta">
          <label>
            <span>Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Push Day" />
          </label>
          <label>
            <span>Duration (min)</span>
            <input type="number" value={durationMinutes} onChange={(e) => setDuration(e.target.value)} placeholder="60" />
          </label>
        </div>

        <div className="cc-logger-picker">
          <div className="cc-logger-search">
            <input
              placeholder="Search exercise…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={muscleFilter} onChange={(e) => setMuscleFilter(e.target.value)}>
              <option value="">All muscles</option>
              {muscleGroups.map((mg) => <option key={mg} value={mg}>{mg}</option>)}
            </select>
          </div>
          <div className="cc-logger-suggestions">
            {filtered.map((ex) => (
              <button
                key={ex._id}
                className="cc-logger-suggest"
                onClick={() => addExercise(ex)}
                disabled={Boolean(items.find((it) => it.exerciseId === ex._id))}
              >
                <span>{ex.name}</span>
                <span className="cc-tag">{ex.muscleGroup}</span>
              </button>
            ))}
            {filtered.length === 0 && <p className="cc-empty-inline">No matches.</p>}
          </div>
        </div>

        <div className="cc-logger-items">
          {items.length === 0 && (
            <Empty icon="➕" title="Add an exercise" hint="Pick from the list above to start building your workout." />
          )}
          {items.map((it, exIdx) => (
            <div key={it.exerciseId} className="cc-logger-item">
              <header>
                <div>
                  <h4>{it.exerciseName}</h4>
                  <span className="cc-tag">{it.muscleGroup}</span>
                </div>
                <button className="cc-icon-btn" onClick={() => removeExercise(exIdx)} aria-label="Remove exercise">×</button>
              </header>
              <table className="cc-logger-sets">
                <thead>
                  <tr><th>Set</th><th>Reps</th><th>Weight (kg)</th><th>RPE</th><th>Warm-up</th><th></th></tr>
                </thead>
                <tbody>
                  {it.sets.map((s, setIdx) => (
                    <tr key={setIdx}>
                      <td>{setIdx + 1}</td>
                      <td><input type="number" inputMode="numeric" value={s.reps} onChange={(e) => updateSet(exIdx, setIdx, "reps", e.target.value)} /></td>
                      <td><input type="number" inputMode="decimal" value={s.weight} onChange={(e) => updateSet(exIdx, setIdx, "weight", e.target.value)} /></td>
                      <td><input type="number" inputMode="decimal" min="1" max="10" value={s.rpe} onChange={(e) => updateSet(exIdx, setIdx, "rpe", e.target.value)} placeholder="–" /></td>
                      <td>
                        <input
                          type="checkbox"
                          checked={s.isWarmup}
                          onChange={(e) => updateSet(exIdx, setIdx, "isWarmup", e.target.checked)}
                        />
                      </td>
                      <td><button className="cc-icon-btn" onClick={() => removeSet(exIdx, setIdx)}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button className="cc-link" onClick={() => addSet(exIdx)}>+ Add set</button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
