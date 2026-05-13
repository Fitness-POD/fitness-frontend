import React, { useCallback, useEffect, useState } from "react";
import { Section, Icon, Empty, Pill, Modal } from "../components/Primitives.jsx";
import { ProgressRing } from "../components/ProgressRing.jsx";
import { BarChart } from "../components/Sparkline.jsx";

const moodOptions = [
  { score: 1, label: "terrible", emoji: "😢" },
  { score: 2, label: "bad", emoji: "😕" },
  { score: 3, label: "okay", emoji: "😐" },
  { score: 4, label: "good", emoji: "🙂" },
  { score: 5, label: "great", emoji: "🤩" },
];

export const ActivitySection = ({ apis, notify }) => {
  const [today, setToday] = useState(null);
  const [week, setWeek] = useState(null);
  const [, setLoading] = useState(true);

  const [stepInput, setStepInput] = useState("");
  const [caloriesInput, setCaloriesInput] = useState("");
  const [distanceInput, setDistanceInput] = useState("");
  const [sleepHours, setSleepHours] = useState("");
  const [sleepQuality, setSleepQuality] = useState("good");
  const [hrInput, setHrInput] = useState("");
  const [hrContext, setHrContext] = useState("resting");

  const [syncOpen, setSyncOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [t, w] = await Promise.allSettled([
      apis.activity.today(),
      apis.activity.week(),
    ]);
    if (t.status === "fulfilled") {
      setToday(t.value.activity?.empty ? null : t.value.activity);
    }
    if (w.status === "fulfilled") setWeek(w.value);
    const firstErr = [t, w].find((r) => r.status === "rejected");
    if (firstErr) {
      if (firstErr.reason?.response?.status === 429) {
        notify?.("Rate limit hit — please wait a few seconds.", "warn");
      } else {
        notify?.(firstErr.reason?.response?.data?.error || "Some activity data failed to load");
      }
    }
    setLoading(false);
  }, [apis, notify]);

  useEffect(() => { refresh(); }, [refresh]);

  const saveMetrics = async () => {
    const body = {};
    if (stepInput) body.steps = Number(stepInput);
    if (caloriesInput) body.caloriesBurned = Number(caloriesInput);
    if (distanceInput) body.distanceKm = Number(distanceInput);
    if (Object.keys(body).length === 0) return;
    await apis.activity.updateMetrics(body);
    notify?.("Metrics saved", "success");
    setStepInput(""); setCaloriesInput(""); setDistanceInput("");
    refresh();
  };

  const addWater = async (ml) => {
    await apis.activity.logWater({ ml });
    notify?.(`+${ml}ml water logged`, "success");
    refresh();
  };

  const saveSleep = async () => {
    const mins = Math.round((Number(sleepHours) || 0) * 60);
    if (mins <= 0) return;
    await apis.activity.logSleep({ durationMinutes: mins, quality: sleepQuality });
    notify?.("Sleep logged · +10 XP", "success");
    setSleepHours("");
    refresh();
  };

  const saveMood = async (opt) => {
    await apis.activity.logMood({ score: opt.score, label: opt.label });
    notify?.(`Mood: ${opt.label} · +5 XP`, "success");
    refresh();
  };

  const saveHr = async () => {
    if (!hrInput) return;
    await apis.activity.logHeartRate({ bpm: Number(hrInput), context: hrContext });
    notify?.("Heart rate logged", "success");
    setHrInput("");
    refresh();
  };

  const steps = today?.steps || 0;
  const calories = today?.caloriesBurned || 0;
  const distance = today?.distanceKm || 0;
  const waterMl = today?.waterIntake?.totalMl || 0;
  const waterGoal = today?.waterIntake?.goalMl || 3000;
  const sleepMin = today?.sleep?.durationMinutes || 0;

  return (
    <div className="cc-activity">
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-ghost" onClick={() => setSyncOpen(true)}>
          <Icon name="sparkles" /> Sync device
        </button>
        <div className="cc-action-spacer" />
        <Pill tone="neutral">{today?.source ? `Source: ${today.source.replace("_", " ")}` : "Manual"}</Pill>
      </div>

      <Section title="Today's rings" subtitle="Goals reset at midnight">
        <div className="cc-rings-row">
          <ProgressRing
            value={steps}
            goal={10000}
            label="Steps"
            sublabel={`${distance.toFixed(1)} km`}
            gradient={["#22d3ee", "#3b82f6"]}
            size={150}
          />
          <ProgressRing
            value={calories}
            goal={today?.caloriesGoal || 600}
            label="Calories"
            unit="kcal"
            sublabel="active"
            gradient={["#f97316", "#ef4444"]}
            size={150}
          />
          <ProgressRing
            value={waterMl}
            goal={waterGoal}
            label="Water"
            unit="ml"
            sublabel={`${(waterMl / 1000).toFixed(1)}L / ${(waterGoal / 1000).toFixed(1)}L`}
            gradient={["#06b6d4", "#3b82f6"]}
            size={150}
          />
          <ProgressRing
            value={Math.round((sleepMin / 60) * 10) / 10}
            goal={8}
            label="Sleep"
            unit="h"
            sublabel={today?.sleep?.quality || "—"}
            gradient={["#6366f1", "#a855f7"]}
            size={150}
          />
        </div>
      </Section>

      <div className="cc-grid-2">
        <Section title="Log metrics" subtitle="Steps · calories · distance">
          <div className="cc-quick-form">
            <label><span>Steps</span><input type="number" value={stepInput} onChange={(e) => setStepInput(e.target.value)} placeholder={String(steps)} /></label>
            <label><span>Calories burned</span><input type="number" value={caloriesInput} onChange={(e) => setCaloriesInput(e.target.value)} placeholder={String(calories)} /></label>
            <label><span>Distance (km)</span><input type="number" step="0.1" value={distanceInput} onChange={(e) => setDistanceInput(e.target.value)} placeholder={String(distance)} /></label>
            <button className="cc-cta cc-cta-primary" onClick={saveMetrics}>Save metrics</button>
          </div>
        </Section>

        <Section title="Water" subtitle="Quick log">
          <div className="cc-water-actions">
            {[250, 500, 750].map((ml) => (
              <button key={ml} className="cc-water-btn" onClick={() => addWater(ml)}>
                <Icon name="droplet" />
                <span>+{ml}ml</span>
              </button>
            ))}
          </div>
          {today?.waterIntake?.logs?.length > 0 && (
            <div className="cc-water-log">
              {today.waterIntake.logs.slice(-6).reverse().map((l, i) => (
                <span key={i} className="cc-water-chip">
                  +{l.ml}ml · {new Date(l.loggedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              ))}
            </div>
          )}
        </Section>
      </div>

      <div className="cc-grid-2">
        <Section title="Sleep" subtitle="Last night">
          <div className="cc-quick-form">
            <label><span>Hours slept</span><input type="number" step="0.25" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} placeholder="7.5" /></label>
            <label>
              <span>Quality</span>
              <select value={sleepQuality} onChange={(e) => setSleepQuality(e.target.value)}>
                {["poor", "fair", "good", "excellent"].map((q) => <option key={q}>{q}</option>)}
              </select>
            </label>
            <button className="cc-cta cc-cta-primary" onClick={saveSleep}>Log sleep</button>
          </div>
        </Section>

        <Section title="Mood" subtitle="How are you feeling today?">
          <div className="cc-mood-row">
            {moodOptions.map((m) => (
              <button
                key={m.score}
                className={`cc-mood-btn${today?.mood?.score === m.score ? " active" : ""}`}
                onClick={() => saveMood(m)}
              >
                <span className="cc-mood-emoji">{m.emoji}</span>
                <span className="cc-mood-label">{m.label}</span>
              </button>
            ))}
          </div>
        </Section>
      </div>

      <Section title="Heart rate" subtitle="Quick sample">
        <div className="cc-hr-row">
          <input type="number" value={hrInput} onChange={(e) => setHrInput(e.target.value)} placeholder="BPM e.g. 68" />
          <select value={hrContext} onChange={(e) => setHrContext(e.target.value)}>
            {["resting", "active", "workout", "sleep", "manual"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className="cc-cta cc-cta-primary" onClick={saveHr}><Icon name="heart" /> Log</button>
          <div className="cc-hr-stats">
            <span><strong>{today?.heartRate?.resting || "—"}</strong> rest</span>
            <span><strong>{today?.heartRate?.avg || "—"}</strong> avg</span>
            <span><strong>{today?.heartRate?.max || "—"}</strong> max</span>
          </div>
        </div>
      </Section>

      <Section title="Weekly steps" subtitle="Last 7 days">
        {!week || !week.daily?.length ? (
          <Empty icon="📈" title="No weekly data yet" hint="Log activity for a few days to see your trends." />
        ) : (
          <>
            <BarChart
              width={620}
              height={140}
              points={week.daily.map((d) => d.steps || 0)}
              labels={week.daily.map((d) => new Date(d.date).toLocaleDateString(undefined, { weekday: "short" }))}
              gradient={["#22d3ee", "#6366f1"]}
            />
            <div className="cc-week-summary">
              <div><strong>{week.summary.avgSteps?.toLocaleString()}</strong><span>avg steps</span></div>
              <div><strong>{week.summary.avgSleepHours}</strong><span>avg sleep (h)</span></div>
              <div><strong>{week.summary.totalCalories}</strong><span>kcal burned</span></div>
              <div><strong>{week.summary.avgMood ?? "—"}</strong><span>avg mood</span></div>
            </div>
          </>
        )}
      </Section>

      <DeviceSyncModal open={syncOpen} onClose={() => setSyncOpen(false)} apis={apis} onSynced={refresh} notify={notify} />
    </div>
  );
};

const DeviceSyncModal = ({ open, onClose, apis, onSynced, notify }) => {
  const [provider, setProvider] = useState("google_fit");
  const [payload, setPayload] = useState({ steps: "8500", caloriesBurned: "450", distanceKm: "5.6", activeMinutes: "45" });
  const [saving, setSaving] = useState(false);

  const update = (k, v) => setPayload((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    setSaving(true);
    try {
      const body = {
        steps: Number(payload.steps) || 0,
        caloriesBurned: Number(payload.caloriesBurned) || 0,
        distanceKm: Number(payload.distanceKm) || 0,
        activeMinutes: Number(payload.activeMinutes) || 0,
      };
      const fn = provider === "google_fit" ? apis.activity.syncGoogleFit
        : provider === "apple_health" ? apis.activity.syncAppleHealth
        : apis.activity.syncSmartwatch;
      await fn(body);
      notify?.(`Synced from ${provider.replace("_", " ")}`, "success");
      onClose();
      onSynced?.();
    } catch (e) {
      notify?.(e.response?.data?.error || "Sync failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sync from device"
      footer={
        <>
          <button className="cc-cta cc-cta-ghost" onClick={onClose}>Cancel</button>
          <button className="cc-cta cc-cta-primary" onClick={submit} disabled={saving}>{saving ? "Syncing…" : "Sync now"}</button>
        </>
      }
    >
      <div className="cc-sync">
        <p>Simulate a sync from your wearable. On a real device, your mobile app pulls data via the platform SDK and posts it here.</p>
        <div className="cc-sync-providers">
          {[
            { id: "google_fit", label: "Google Fit", emoji: "🟢" },
            { id: "apple_health", label: "Apple Health", emoji: "" },
            { id: "smartwatch", label: "Smartwatch", emoji: "⌚" },
          ].map((p) => (
            <button
              key={p.id}
              className={`cc-sync-btn${provider === p.id ? " active" : ""}`}
              onClick={() => setProvider(p.id)}
            >
              <span>{p.emoji}</span> {p.label}
            </button>
          ))}
        </div>
        <div className="cc-quick-form">
          <label><span>Steps</span><input type="number" value={payload.steps} onChange={(e) => update("steps", e.target.value)} /></label>
          <label><span>Calories</span><input type="number" value={payload.caloriesBurned} onChange={(e) => update("caloriesBurned", e.target.value)} /></label>
          <label><span>Distance (km)</span><input type="number" step="0.1" value={payload.distanceKm} onChange={(e) => update("distanceKm", e.target.value)} /></label>
          <label><span>Active minutes</span><input type="number" value={payload.activeMinutes} onChange={(e) => update("activeMinutes", e.target.value)} /></label>
        </div>
      </div>
    </Modal>
  );
};
