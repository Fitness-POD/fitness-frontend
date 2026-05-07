import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "./App.css";

function App() {
  const apiBaseUrl = useMemo(
    () => process.env.REACT_APP_API_BASE_URL || "http://localhost:8000",
    []
  );
  const [mode, setMode] = useState("register");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [profile, setProfile] = useState(null);
  const [planForm, setPlanForm] = useState({
    age: "",
    heightCm: "",
    weightKg: "",
    gender: "",
    activityLevel: "",
    goals: "",
    preferences: "",
    targetCalories: "2000",
  });
  const [planLoading, setPlanLoading] = useState(false);
  const [plans, setPlans] = useState([]);

  const updateForm = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAuth = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const payload = mode === "register"
        ? form
        : { email: form.email, password: form.password };
      const { data } = await axios.post(`${apiBaseUrl}/api/auth/${mode}`, payload);

      if (data.token) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
      }

      setMessage(
        mode === "register"
          ? "Registered successfully. You are now logged in."
          : "Login successful."
      );
    } catch (error) {
      const apiMsg = error.response?.data?.msg;
      setMessage(apiMsg || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const loadProfile = async () => {
    if (!token) {
      setMessage("Login first to fetch your profile.");
      return;
    }

    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProfile(data.user);
      setMessage("Authenticated request success.");
    } catch (error) {
      setProfile(null);
      setMessage(error.response?.data?.msg || "Session is invalid. Please login again.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setProfile(null);
    setPlans([]);
    setMessage("Logged out.");
  };

  const updatePlanForm = (key, value) => {
    setPlanForm((prev) => ({ ...prev, [key]: value }));
  };

  const loadDietPlans = async () => {
    if (!token) return;

    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/diet-plans/my-plans`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPlans(data.plans || []);
    } catch (error) {
      setMessage(error.response?.data?.msg || "Unable to load diet plans.");
    }
  };

  const generateDietPlan = async (event) => {
    event.preventDefault();
    if (!token) {
      setMessage("Please login before generating a diet plan.");
      return;
    }

    setPlanLoading(true);
    setMessage("");

    try {
      await axios.post(
        `${apiBaseUrl}/api/diet-plans/generate`,
        {
          profile: {
            age: Number(planForm.age) || null,
            heightCm: Number(planForm.heightCm) || null,
            weightKg: Number(planForm.weightKg) || null,
            gender: planForm.gender,
            activityLevel: planForm.activityLevel,
          },
          goals: planForm.goals,
          preferences: planForm.preferences,
          targetCalories: Number(planForm.targetCalories) || 2000,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setMessage("Diet plan generated and saved.");
      await loadDietPlans();
    } catch (error) {
      const apiMsg = error.response?.data?.msg;
      const apiError = error.response?.data?.error;
      setMessage([apiMsg, apiError].filter(Boolean).join(": ") || "Failed to generate diet plan.");
    } finally {
      setPlanLoading(false);
    }
  };

  useEffect(() => {
    loadDietPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-visual">
          <div className="auth-visual-content">
            <p className="visual-kicker">Fitness POD</p>
            <h2>Train Hard. Eat Smart. Stay Consistent.</h2>
            <p>
              Personalized AI meal planning with one clean dashboard for your
              workouts, nutrition goals, and progress.
            </p>
          </div>
        </section>
        <div className="auth-card">
          <h1>Fitness POD Onboarding</h1>
          <p>Sign in to generate personalized diet plans.</p>

        <div className="mode-toggle">
          <button
            className={mode === "register" ? "active" : ""}
            onClick={() => setMode("register")}
            type="button"
          >
            Register
          </button>
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => setMode("login")}
            type="button"
          >
            Login
          </button>
        </div>

        <form onSubmit={handleAuth} className="auth-form">
          {mode === "register" && (
            <input
              value={form.name}
              placeholder="Name"
              onChange={(e) => updateForm("name", e.target.value)}
              required
            />
          )}
          <input
            value={form.email}
            placeholder="Email"
            type="email"
            onChange={(e) => updateForm("email", e.target.value)}
            required
          />
          <input
            value={form.password}
            placeholder="Password"
            type="password"
            minLength={6}
            onChange={(e) => updateForm("password", e.target.value)}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : mode === "register" ? "Create account" : "Login"}
          </button>
        </form>

        <div className="auth-actions">
          <button type="button" onClick={loadProfile}>
            Test Protected API (/me)
          </button>
          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>

        {message && <p className="status-message">{message}</p>}
        {token && <p className="token-state">Token saved in localStorage.</p>}
        {profile && (
          <pre className="profile-box">
            {JSON.stringify(profile, null, 2)}
          </pre>
        )}

          {token && (
            <div className="diet-dashboard">
              <h2>Phase 2: AI Diet Dashboard</h2>
              <form className="diet-form" onSubmit={generateDietPlan}>
                <input
                  placeholder="Age"
                  value={planForm.age}
                  onChange={(e) => updatePlanForm("age", e.target.value)}
                />
                <input
                  placeholder="Height (cm)"
                  value={planForm.heightCm}
                  onChange={(e) => updatePlanForm("heightCm", e.target.value)}
                />
                <input
                  placeholder="Weight (kg)"
                  value={planForm.weightKg}
                  onChange={(e) => updatePlanForm("weightKg", e.target.value)}
                />
                <input
                  placeholder="Gender"
                  value={planForm.gender}
                  onChange={(e) => updatePlanForm("gender", e.target.value)}
                />
                <input
                  placeholder="Activity level"
                  value={planForm.activityLevel}
                  onChange={(e) => updatePlanForm("activityLevel", e.target.value)}
                />
                <input
                  placeholder="Target calories"
                  value={planForm.targetCalories}
                  onChange={(e) => updatePlanForm("targetCalories", e.target.value)}
                />
                <textarea
                  placeholder="Goal (e.g. fat loss, muscle gain)"
                  value={planForm.goals}
                  onChange={(e) => updatePlanForm("goals", e.target.value)}
                />
                <textarea
                  placeholder="Preferences / allergies"
                  value={planForm.preferences}
                  onChange={(e) => updatePlanForm("preferences", e.target.value)}
                />
                <button type="submit" disabled={planLoading}>
                  {planLoading ? "Generating plan..." : "Generate AI Diet Plan"}
                </button>
              </form>

              <button type="button" className="refresh-button" onClick={loadDietPlans}>
                Refresh Saved Plans
              </button>

              <div className="plans-list">
                {plans.map((plan) => (
                  <div key={plan._id} className="plan-card">
                    <h3>{plan.title}</h3>
                    <p>{plan.summary}</p>
                    <p>
                      <strong>Target:</strong> {plan.targetCalories} kcal |{" "}
                      <strong>Total:</strong> {plan.totals?.calories || 0} kcal
                    </p>
                    {Array.isArray(plan.meals) &&
                      plan.meals.map((meal, idx) => (
                        <div key={`${plan._id}-${idx}`} className="meal-row">
                          <span>{meal.mealName}</span>
                          <span>
                            {meal.calories} kcal / P {meal.protein} / C {meal.carbs} / F {meal.fat}
                          </span>
                        </div>
                      ))}
                  </div>
                ))}
                {!plans.length && <p className="empty-text">No generated plans yet.</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
