import React, { useMemo, useState } from "react";
import { createApiClient } from "../api/client.js";
import { nutritionApi } from "../api/nutrition.js";
import PageShell, { useToast } from "../commandCenter/PageShell.jsx";
import { Section, Icon, Empty, Pill } from "../commandCenter/components/Primitives.jsx";

const GENDER_OPTS = ["male", "female"];
const ACTIVITY_OPTS = ["sedentary", "light", "moderate", "active", "very_active"];

const parseFoods = (input) =>
  input.split(",").map((part) => part.trim()).filter(Boolean).map((tok) => {
    const [name, gramsText] = tok.split(":").map((v) => v.trim());
    const grams = Number(gramsText);
    if (gramsText && Number.isFinite(grams) && grams > 0) return { name, servingGrams: grams };
    return name;
  });

export const NutritionPage = ({ token, onBack, onLogout, embedded = false }) => {
  const { toast, notify } = useToast();
  const client = useMemo(() => createApiClient(() => token), [token]);
  const nutrition = useMemo(() => nutritionApi(client), [client]);

  const [busyAction, setBusyAction] = useState(null);
  const [lookupFood, setLookupFood] = useState("");
  const [lookupResults, setLookupResults] = useState([]);
  const [caloriesForm, setCaloriesForm] = useState({ food: "", servingGrams: "100" });
  const [caloriesResult, setCaloriesResult] = useState(null);
  const [macrosInput, setMacrosInput] = useState("");
  const [macrosResult, setMacrosResult] = useState(null);
  const [dailyForm, setDailyForm] = useState({
    weightKg: "70", heightCm: "170", age: "30", gender: "", activityLevel: "",
  });
  const [dailyResult, setDailyResult] = useState(null);

  const wrap = (action, fn) => async (...args) => {
    setBusyAction(action);
    try {
      await fn(...args);
    } catch (err) {
      notify(err.response?.data?.error || err.response?.data?.msg || "Request failed");
    } finally {
      setBusyAction(null);
    }
  };

  const runLookup = wrap("lookup", async (e) => {
    e?.preventDefault?.();
    const food = lookupFood.trim();
    if (!food) return notify("Enter a food name.", "warn");
    const data = await nutrition.lookup(food);
    setLookupResults(data.results || []);
    notify(`Found ${(data.results || []).length} match(es)`, "success");
  });

  const runCalories = wrap("calories", async (e) => {
    e?.preventDefault?.();
    const food = caloriesForm.food.trim();
    if (!food) return notify("Enter a food name.", "warn");
    const data = await nutrition.calories(food, Number(caloriesForm.servingGrams) || 100);
    setCaloriesResult(data);
  });

  const runMacros = wrap("macros", async (e) => {
    e?.preventDefault?.();
    const foods = parseFoods(macrosInput);
    if (!foods.length) return notify("Enter foods like: banana, oats:50, milk:200", "warn");
    const data = await nutrition.macros(foods);
    setMacrosResult(data);
  });

  const runDaily = wrap("daily", async (e) => {
    e?.preventDefault?.();
    const data = await nutrition.dailyNeeds({
      weightKg: Number(dailyForm.weightKg) || 70,
      heightCm: Number(dailyForm.heightCm) || 170,
      age: Number(dailyForm.age) || 30,
      gender: dailyForm.gender,
      activityLevel: dailyForm.activityLevel,
    });
    setDailyResult(data);
  });

  return (
    <PageShell
      title="Nutrition Tools"
      subtitle="Lookup · calories · macros · daily targets"
      emoji="🍎"
      brandGradient="linear-gradient(135deg, #ec4899, #f97316, #facc15)"
      onBack={embedded ? undefined : onBack}
      onLogout={embedded ? undefined : onLogout}
      embedded={embedded}
      toast={toast}
    >
      <div className="cc-grid-2">
        <Section title="Food lookup" subtitle="Search the nutrition database">
          <form className="cc-quick-form" onSubmit={runLookup}>
            <label className="cc-form-fullspan"><span>Food</span><input value={lookupFood} onChange={(e) => setLookupFood(e.target.value)} placeholder="banana" required /></label>
            <button type="submit" className="cc-cta cc-cta-primary" disabled={busyAction === "lookup"}>
              <Icon name="sparkles" /> {busyAction === "lookup" ? "Looking up…" : "Lookup"}
            </button>
          </form>
          <div className="cc-tool-results">
            {lookupResults.slice(0, 6).map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="cc-result-row">
                <div>
                  <div className="cc-result-name">{item.name}</div>
                  <div className="cc-result-macros">P{item.protein} · C{item.carbs} · F{item.fat}</div>
                </div>
                <Pill tone="gold">{item.calories} kcal</Pill>
              </div>
            ))}
            {lookupResults.length === 0 && <p className="cc-empty-inline">No lookups yet.</p>}
          </div>
        </Section>

        <Section title="Calorie calculator" subtitle="By food + serving size">
          <form className="cc-quick-form" onSubmit={runCalories}>
            <label><span>Food</span><input value={caloriesForm.food} onChange={(e) => setCaloriesForm((p) => ({ ...p, food: e.target.value }))} placeholder="oats" required /></label>
            <label><span>Serving (g)</span><input type="number" value={caloriesForm.servingGrams} onChange={(e) => setCaloriesForm((p) => ({ ...p, servingGrams: e.target.value }))} placeholder="100" /></label>
            <button type="submit" className="cc-cta cc-cta-primary" disabled={busyAction === "calories"}>
              <Icon name="zap" /> {busyAction === "calories" ? "Calculating…" : "Calculate"}
            </button>
          </form>
          {caloriesResult && (
            <div className="cc-calc-result">
              <div className="cc-calc-head">
                <strong>{caloriesResult.food}</strong>
                <span>{caloriesResult.servingGrams}g serving</span>
              </div>
              <div className="cc-calc-big">{caloriesResult.calories}<span>kcal</span></div>
              <div className="cc-calc-macros">
                <span>P {caloriesResult.protein}g</span>
                <span>C {caloriesResult.carbs}g</span>
                <span>F {caloriesResult.fat}g</span>
              </div>
            </div>
          )}
        </Section>
      </div>

      <Section title="Multi-food macros" subtitle="Calculate totals across several foods at once">
        <form className="cc-macros-form" onSubmit={runMacros}>
          <textarea
            value={macrosInput}
            onChange={(e) => setMacrosInput(e.target.value)}
            placeholder="banana, oats:50, milk:200, chicken breast:150"
            rows={2}
          />
          <button type="submit" className="cc-cta cc-cta-primary" disabled={busyAction === "macros"}>
            <Icon name="target" /> {busyAction === "macros" ? "Calculating…" : "Calculate Macros"}
          </button>
        </form>
        {macrosResult?.totals ? (
          <div className="cc-macros-bars">
            {[
              { key: "calories", label: "Calories", unit: "kcal", color: "linear-gradient(90deg, #f97316, #ef4444)" },
              { key: "protein", label: "Protein", unit: "g", color: "linear-gradient(90deg, #ec4899, #a855f7)" },
              { key: "carbs", label: "Carbs", unit: "g", color: "linear-gradient(90deg, #facc15, #f97316)" },
              { key: "fat", label: "Fat", unit: "g", color: "linear-gradient(90deg, #06b6d4, #3b82f6)" },
            ].map((m) => (
              <div key={m.key} className="cc-macro-bar">
                <div className="cc-macro-head">
                  <span>{m.label}</span>
                  <strong>{macrosResult.totals[m.key]}{m.unit}</strong>
                </div>
                <div className="cc-macro-track">
                  <div
                    className="cc-macro-fill"
                    style={{
                      width: `${Math.min(100, (macrosResult.totals[m.key] / Math.max(1, m.key === "calories" ? 2500 : 300)) * 100)}%`,
                      background: m.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty icon="🥑" title="No totals yet" hint="Enter foods comma-separated. Use name:grams for portions." />
        )}
      </Section>

      <Section title="Daily targets (BMR + TDEE)" subtitle="Your daily calorie + macro needs">
        <form className="cc-quick-form" onSubmit={runDaily}>
          <label><span>Weight (kg)</span><input type="number" value={dailyForm.weightKg} onChange={(e) => setDailyForm((p) => ({ ...p, weightKg: e.target.value }))} /></label>
          <label><span>Height (cm)</span><input type="number" value={dailyForm.heightCm} onChange={(e) => setDailyForm((p) => ({ ...p, heightCm: e.target.value }))} /></label>
          <label><span>Age</span><input type="number" value={dailyForm.age} onChange={(e) => setDailyForm((p) => ({ ...p, age: e.target.value }))} /></label>
          <label>
            <span>Gender</span>
            <select value={dailyForm.gender} onChange={(e) => setDailyForm((p) => ({ ...p, gender: e.target.value }))}>
              <option value="">Select</option>
              {GENDER_OPTS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="cc-form-fullspan">
            <span>Activity level</span>
            <select value={dailyForm.activityLevel} onChange={(e) => setDailyForm((p) => ({ ...p, activityLevel: e.target.value }))}>
              <option value="">Select</option>
              {ACTIVITY_OPTS.map((o) => <option key={o} value={o}>{o.replace("_", " ")}</option>)}
            </select>
          </label>
          <button type="submit" className="cc-cta cc-cta-primary" disabled={busyAction === "daily"}>
            <Icon name="sparkles" /> {busyAction === "daily" ? "Calculating…" : "Calculate Daily Targets"}
          </button>
        </form>
        {dailyResult?.macros && (
          <div className="cc-daily-result">
            <div className="cc-daily-big">
              <div>
                <div className="cc-daily-num">{dailyResult.bmr}</div>
                <div className="cc-daily-label">BMR</div>
              </div>
              <div>
                <div className="cc-daily-num">{dailyResult.tdee}</div>
                <div className="cc-daily-label">TDEE (kcal/day)</div>
              </div>
            </div>
            <div className="cc-daily-macros">
              <div><strong>{dailyResult.macros.protein}g</strong><span>Protein</span></div>
              <div><strong>{dailyResult.macros.carbs}g</strong><span>Carbs</span></div>
              <div><strong>{dailyResult.macros.fat}g</strong><span>Fat</span></div>
            </div>
          </div>
        )}
      </Section>
    </PageShell>
  );
};

export default NutritionPage;
