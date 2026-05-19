import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createApiClient } from "../api/client.js";
import { dietApi } from "../api/diet.js";
import PageShell, { useToast } from "../commandCenter/PageShell.jsx";
import { Section, StatCard, Empty, Icon, Pill, Modal } from "../commandCenter/components/Primitives.jsx";

const GENDER_OPTS = ["male", "female"];
const ACTIVITY_OPTS = ["sedentary", "light", "moderate", "active", "very_active"];

const DEFAULT_FORM = {
  age: "", heightCm: "", weightKg: "", gender: "",
  activityLevel: "", goals: "", preferences: "", targetCalories: "",
};

export const DietPage = ({ token, onBack, onLogout, embedded = false }) => {
  const { toast, notify } = useToast();
  const client = useMemo(() => createApiClient(() => token), [token]);
  const diet = useMemo(() => dietApi(client), [client]);

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [generating, setGenerating] = useState(false);
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setLoading(true);
    try {
      const data = await diet.myPlans();
      setPlans(data.plans || []);
    } catch (e) {
      if (e.response?.status !== 429) {
        notify(e.response?.data?.msg || "Failed to load plans");
      }
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
  }, [diet, notify]);

  useEffect(() => { refresh(); }, [refresh]);

  const update = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const generate = async (e) => {
    e?.preventDefault?.();
    const goals = form.goals.trim();
    if (goals.length < 2) {
      notify("Please enter a clear goal (at least 2 characters).", "warn");
      return;
    }
    setGenerating(true);
    try {
      await diet.generate({
        profile: {
          age: Number(form.age) || null,
          heightCm: Number(form.heightCm) || null,
          weightKg: Number(form.weightKg) || null,
          gender: form.gender,
          activityLevel: form.activityLevel,
        },
        goals,
        preferences: form.preferences.trim(),
        targetCalories: Number(form.targetCalories) || 2000,
      });
      notify("Diet plan generated!", "success");
      setGenerateOpen(false);
      setForm(DEFAULT_FORM);
      refresh();
    } catch (err) {
      const m = err.response?.data?.msg || err.message;
      const e2 = err.response?.data?.error;
      notify([m, e2].filter(Boolean).join(": ") || "Failed to generate diet plan.");
    } finally {
      setGenerating(false);
    }
  };

  const latestPlan = plans[0];
  const totalKcal = plans.reduce((s, p) => s + (p.targetCalories || 0), 0);

  return (
    <PageShell
      title="AI Diet Dashboard"
      subtitle="Personalized meal plans powered by AI"
      emoji="🥗"
      brandGradient="linear-gradient(135deg, #84cc16, #22c55e, #06b6d4)"
      onBack={embedded ? undefined : onBack}
      onLogout={embedded ? undefined : onLogout}
      embedded={embedded}
      toast={toast}
    >
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-primary" onClick={() => setGenerateOpen(true)}>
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
          label="Latest protein"
          value={latestPlan?.totals?.protein || 0}
          unit="g"
          accent="linear-gradient(135deg, #ec4899, #a855f7)"
        />
        <StatCard
          icon={<Icon name="zap" />}
          label="Avg kcal target"
          value={plans.length ? Math.round(totalKcal / plans.length) : "—"}
          unit="kcal"
          accent="linear-gradient(135deg, #06b6d4, #6366f1)"
        />
      </div>

      <Section
        title="Your meal plans"
        subtitle={plans.length ? "Tap a plan to expand the meals." : "Generate your first plan above."}
      >
        {loading && !plans.length ? (
          <div className="cc-loading">Loading…</div>
        ) : !plans.length ? (
          <Empty icon="🍽️" title="No plans yet" hint="Tap “Generate AI Plan” and tell us your goals to get started." />
        ) : (
          <div className="cc-diet-grid">
            {plans.map((plan) => (
              <PlanCard key={plan._id} plan={plan} />
            ))}
          </div>
        )}
      </Section>

      <Modal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        title="Generate AI diet plan"
        size="lg"
        footer={
          <>
            <button className="cc-cta cc-cta-ghost" onClick={() => setGenerateOpen(false)}>Cancel</button>
            <button className="cc-cta cc-cta-primary" onClick={generate} disabled={generating}>
              {generating ? "Generating…" : "Generate"}
            </button>
          </>
        }
      >
        <form className="cc-diet-form" onSubmit={generate}>
          <div className="cc-quick-form">
            <label><span>Age</span><input type="number" value={form.age} onChange={(e) => update("age", e.target.value)} placeholder="25" /></label>
            <label><span>Height (cm)</span><input type="number" value={form.heightCm} onChange={(e) => update("heightCm", e.target.value)} placeholder="175" /></label>
            <label><span>Weight (kg)</span><input type="number" value={form.weightKg} onChange={(e) => update("weightKg", e.target.value)} placeholder="72" /></label>
            <label><span>Target calories</span><input type="number" value={form.targetCalories} onChange={(e) => update("targetCalories", e.target.value)} placeholder="2000" /></label>
            <label>
              <span>Gender</span>
              <select value={form.gender} onChange={(e) => update("gender", e.target.value)}>
                <option value="">Select</option>
                {GENDER_OPTS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            <label>
              <span>Activity level</span>
              <select value={form.activityLevel} onChange={(e) => update("activityLevel", e.target.value)}>
                <option value="">Select</option>
                {ACTIVITY_OPTS.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
              </select>
            </label>
          </div>
          <label className="cc-textarea-label">
            <span>Your goals *</span>
            <textarea
              value={form.goals}
              onChange={(e) => update("goals", e.target.value)}
              placeholder="e.g. fat loss with muscle retention"
              minLength={2}
              required
            />
          </label>
          <label className="cc-textarea-label">
            <span>Preferences / allergies</span>
            <textarea
              value={form.preferences}
              onChange={(e) => update("preferences", e.target.value)}
              placeholder="e.g. vegetarian, no dairy, high protein"
            />
          </label>
        </form>
      </Modal>
    </PageShell>
  );
};

const PlanCard = ({ plan }) => {
  const [open, setOpen] = useState(false);
  return (
    <article className={`cc-diet-card${open ? " expanded" : ""}`}>
      <header onClick={() => setOpen((o) => !o)}>
        <div>
          <h3>{plan.title}</h3>
          <p>{plan.summary}</p>
        </div>
        <span className="cc-diet-caret">{open ? "−" : "+"}</span>
      </header>
      <div className="cc-diet-totals">
        <div><strong>{plan.targetCalories}</strong><span>target kcal</span></div>
        <div><strong>{plan.totals?.calories || 0}</strong><span>actual kcal</span></div>
        <div><strong>{plan.totals?.protein || 0}g</strong><span>protein</span></div>
        <div><strong>{plan.totals?.carbs || 0}g</strong><span>carbs</span></div>
        <div><strong>{plan.totals?.fat || 0}g</strong><span>fat</span></div>
      </div>
      {open && Array.isArray(plan.meals) && (
        <div className="cc-diet-meals">
          {plan.meals.map((meal, idx) => (
            <div key={`${plan._id}-${idx}`} className="cc-diet-meal">
              <div className="cc-diet-meal-head">
                <h4>{meal.mealName}</h4>
                <span>{meal.calories} kcal</span>
              </div>
              <ul>
                {meal.items.map((it, i) => <li key={i}>{it}</li>)}
              </ul>
              <div className="cc-diet-meal-macros">
                <span>P{meal.protein}</span>
                <span>C{meal.carbs}</span>
                <span>F{meal.fat}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <footer>
        <span className="cc-diet-meta">{plan.goals}</span>
        <span className="cc-diet-date">{new Date(plan.createdAt).toLocaleDateString()}</span>
      </footer>
    </article>
  );
};

export default DietPage;
