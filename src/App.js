import { useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";
import "./App.css";
import CommandCenter from "./commandCenter/CommandCenter.jsx";
import ServicesPage from "./pages/ServicesPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import FitVerseLogo from "./components/FitVerseLogo.jsx";
import AppShell from "./layout/AppShell.jsx";
import HomeTab from "./pages/HomeTab.jsx";
import NutritionHub from "./pages/NutritionHub.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import { FeatureFlagsProvider } from "./features/FeatureFlagsContext.jsx";
import { HABITS_FEATURE_ENABLED } from "./features/featureCatalog.js";
import { TabHeroBanner } from "./components/ImmersivePanel.jsx";
import { THEME_IMAGES } from "./constants/themeImages.js";

const MAIN_TABS = ["home", "fitness", "nutrition", "services", "profile"];

function App() {
  const apiBaseUrl = useMemo(
    () => process.env.REACT_APP_API_BASE_URL || "http://localhost:8000",
    []
  );

  const [form, setForm] = useState({ email: "", password: "" });
  const [regForm, setRegForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [currentPage, setCurrentPage] = useState(
    localStorage.getItem("token") ? "home" : "landing"
  );

  const [plans, setPlans] = useState([]);
  const [orders, setOrders] = useState([]);
  const [dailySnapshot, setDailySnapshot] = useState(null);
  const [fitnessAutoStart, setFitnessAutoStart] = useState(false);
  const [pageTransition, setPageTransition] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I am FitBuddy AI. Ask me anything about workouts, diet plans, or your fitness goals.",
    },
  ]);

  const authHeaders = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const updateForm = (key, value) => setForm((p) => ({ ...p, [key]: value }));
  const updateRegForm = (key, value) => setRegForm((p) => ({ ...p, [key]: value }));

  const navigate = useCallback((page) => {
    if (page === currentPage && page !== "home") return;
    setPageTransition(true);
    setTimeout(() => {
      setCurrentPage(page);
      setMessage("");
      setPageTransition(false);
    }, 200);
  }, [currentPage]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const { data } = await axios.post(`${apiBaseUrl}/api/auth/login`, form);
      if (data.token) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setCurrentPage("home");
        setMessage("");
      } else {
        setMessage("Login failed — no token received.");
      }
    } catch (err) {
      setMessage(err.response?.data?.msg || "Invalid login details.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const { data } = await axios.post(`${apiBaseUrl}/api/auth/register`, regForm);
      if (data.token) {
        localStorage.setItem("token", data.token);
        setToken(data.token);
        setCurrentPage("home");
        setMessage("");
      } else {
        setMessage(data.msg || "Registered! Please log in.");
        setCurrentPage("login");
      }
    } catch (err) {
      setMessage(err.response?.data?.msg || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token"); setToken(""); setPlans([]); setOrders([]);
    setCurrentPage("landing"); setMessage("");
    setChatInput(""); setChatLoading(false);
    setChatMessages([
      {
        role: "assistant",
        text: "Hi! I am FitBuddy AI. Ask me anything about workouts, diet plans, or your fitness goals.",
      },
    ]);
  };

  const loadDietPlans = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/diet-plans/my-plans`, { headers: authHeaders });
      setPlans(data.plans || []);
    } catch (err) { setMessage(err.response?.data?.msg || "Unable to load diet plans."); }
  }, [apiBaseUrl, token, authHeaders]);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/orders/my-orders`, { headers: authHeaders });
      setOrders(data.orders || []);
    } catch (err) { setMessage(err.response?.data?.msg || "Failed to load orders."); }
  }, [apiBaseUrl, token, authHeaders]);

  const loadDailySnapshot = useCallback(async () => {
    if (!token) return;
    const cfg = { headers: authHeaders };
    const todayStr = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local tz
    const safe = (p) => p.then((r) => r.data).catch(() => null);

    const [act, sessions, recovery] = await Promise.all([
      safe(axios.get(`${apiBaseUrl}/api/activity/today`, cfg)),
      safe(axios.get(`${apiBaseUrl}/api/workouts/sessions`, { ...cfg, params: { limit: 20 } })),
      safe(axios.get(`${apiBaseUrl}/api/workouts/ai/recovery`, cfg)),
    ]);

    const gam = HABITS_FEATURE_ENABLED
      ? await safe(axios.get(`${apiBaseUrl}/api/habits/gamification`, cfg))
      : null;

    const activity = act?.activity || null;
    const items = sessions?.items || [];
    const todaysWorkouts = items.filter((s) => {
      const d = new Date(s.performedAt);
      return d.toLocaleDateString("en-CA") === todayStr;
    });
    const workoutMinutes = todaysWorkouts.reduce(
      (sum, s) => sum + (Number(s.durationMinutes) || 0),
      0
    );

    let sleepScore = null;
    const sleepMins = activity?.sleep?.durationMinutes || 0;
    if (sleepMins > 0) {
      const durationScore = Math.min(70, (sleepMins / 480) * 70);
      const qualityBonus =
        { excellent: 30, good: 22, fair: 14, poor: 6, unknown: 10 }[
          activity.sleep.quality || "unknown"
        ] ?? 10;
      sleepScore = Math.min(100, Math.round(durationScore + qualityBonus));
    }

    const recoveryPctMap = {
      train: 90,
      rest_optional: 75,
      active_recovery: 55,
      full_rest: 30,
    };
    const recoveryPct =
      recovery?.recommendation != null
        ? recoveryPctMap[recovery.recommendation] ?? null
        : null;

    setDailySnapshot({
      streak: HABITS_FEATURE_ENABLED ? gam?.profile?.overallStreak ?? null : null,
      caloriesBurned: activity?.caloriesBurned ?? null,
      waterL:
        activity?.waterIntake?.totalMl != null
          ? Math.round(activity.waterIntake.totalMl / 100) / 10
          : null,
      workoutMinutes: todaysWorkouts.length ? workoutMinutes : null,
      sleepScore,
      recoveryPct,
    });
  }, [apiBaseUrl, token, authHeaders]);

  const extractFitBuddyText = (answer) => {
    if (typeof answer === "string") return answer.trim();
    if (Array.isArray(answer)) return answer.map((item) => String(item)).join("\n").trim();
    if (answer && typeof answer === "object") {
      if (typeof answer.text === "string") return answer.text.trim();
      return JSON.stringify(answer, null, 2);
    }
    return "";
  };

  const cleanInlineMarkdown = (text) =>
    String(text || "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/__(.*?)__/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .trim();

  const formatAssistantResponse = (text) => {
    const lines = String(text || "").replace(/\r/g, "").split("\n");
    const blocks = [];

    lines.forEach((rawLine) => {
      const line = rawLine.trimEnd();
      const trimmed = line.trim();

      if (!trimmed) {
        blocks.push({ type: "spacer" });
        return;
      }

      const headingMatch = trimmed.match(/^\*\*(.+?)\*\*:?\s*$/) || trimmed.match(/^#{1,6}\s+(.+)$/);
      if (headingMatch) {
        blocks.push({ type: "heading", text: cleanInlineMarkdown(headingMatch[1]) });
        return;
      }

      const numberedMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
      if (numberedMatch) {
        blocks.push({
          type: "numbered",
          number: numberedMatch[1],
          text: cleanInlineMarkdown(numberedMatch[2]),
        });
        return;
      }

      const bulletMatch = trimmed.match(/^[-*+]\s+(.+)$/);
      if (bulletMatch) {
        blocks.push({
          type: "bullet",
          text: cleanInlineMarkdown(bulletMatch[1]),
          nested: /^\s{2,}|\t/.test(rawLine),
        });
        return;
      }

      blocks.push({ type: "paragraph", text: cleanInlineMarkdown(trimmed.replace(/^-{3,}\s*/, "")) });
    });

    return blocks.filter((block) => !(block.type === "paragraph" && !block.text));
  };

  const renderAssistantResponse = (text) => {
    const blocks = formatAssistantResponse(text);
    return (
      <div className="chat-rich-message">
        {blocks.map((block, index) => {
          if (block.type === "spacer") return <div key={`sp-${index}`} className="chat-spacer" />;
          if (block.type === "heading") return <h4 key={`h-${index}`} className="chat-rich-heading">{block.text}</h4>;
          if (block.type === "numbered") {
            return (
              <div key={`n-${index}`} className="chat-rich-row">
                <span className="chat-rich-index">{block.number}.</span>
                <p>{block.text}</p>
              </div>
            );
          }
          if (block.type === "bullet") {
            return (
              <div key={`b-${index}`} className={`chat-rich-row bullet ${block.nested ? "nested" : ""}`}>
                <span className="chat-rich-dot" />
                <p>{block.text}</p>
              </div>
            );
          }
          return <p key={`p-${index}`} className="chat-rich-paragraph">{block.text}</p>;
        })}
      </div>
    );
  };

  const askFitBuddy = async (e) => {
    e.preventDefault();
    const query = chatInput.trim();
    if (query.length < 2 || chatLoading) return;

    setMessage("");
    setChatInput("");
    setChatLoading(true);
    setChatMessages((prev) => [...prev, { role: "user", text: query }]);

    try {
      const { data } = await axios.post(`${apiBaseUrl}/api/fitness-talk/ask`, { query });
      const answer = extractFitBuddyText(data?.answer) || "I could not generate a response. Please try again.";
      setChatMessages((prev) => [...prev, { role: "assistant", text: answer }]);
    } catch (err) {
      const fallback =
        err.response?.data?.error ||
        err.response?.data?.msg ||
        "I am having trouble right now. Please try again in a moment.";
      setChatMessages((prev) => [...prev, { role: "assistant", text: fallback }]);
    } finally {
      setChatLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    loadDietPlans();
    loadOrders();
    loadDailySnapshot();
  }, [token, loadDietPlans, loadOrders, loadDailySnapshot]);

  const homeKcalTarget = plans[0]?.targetCalories ?? "--";

  const fmt = (v) => (v == null || Number.isNaN(v) ? "—" : v);
  const proteinTarget = plans[0]?.totals?.protein ?? null;
  const dailyStats = [
    ...(HABITS_FEATURE_ENABLED
      ? [{ id: "streak", emoji: "🔥", value: fmt(dailySnapshot?.streak), unit: dailySnapshot?.streak != null ? "day" : "", label: "Streak", accent: "linear-gradient(135deg, #ff6b6b, #ff8e53)" }]
      : []),
    { id: "calories", emoji: "💪", value: fmt(dailySnapshot?.caloriesBurned), unit: dailySnapshot?.caloriesBurned != null ? "kcal" : "", label: "Burned", accent: "linear-gradient(135deg, #f5576c, #f093fb)" },
    { id: "protein", emoji: "🥩", value: fmt(proteinTarget), unit: proteinTarget != null ? "g" : "", label: "Protein", accent: "linear-gradient(135deg, #fa709a, #fee140)" },
    { id: "water", emoji: "💧", value: fmt(dailySnapshot?.waterL), unit: dailySnapshot?.waterL != null ? "L" : "", label: "Water", accent: "linear-gradient(135deg, #4facfe, #00f2fe)" },
    { id: "workout", emoji: "⏱", value: fmt(dailySnapshot?.workoutMinutes), unit: dailySnapshot?.workoutMinutes != null ? "min" : "", label: "Workout", accent: "linear-gradient(135deg, #667eea, #764ba2)" },
    { id: "sleep", emoji: "😴", value: fmt(dailySnapshot?.sleepScore), unit: dailySnapshot?.sleepScore != null ? "/100" : "", label: "Sleep Score", accent: "linear-gradient(135deg, #5ee7df, #b490ca)" },
    { id: "recovery", emoji: "🌿", value: fmt(dailySnapshot?.recoveryPct), unit: dailySnapshot?.recoveryPct != null ? "%" : "", label: "Recovery", accent: "linear-gradient(135deg, #43e97b, #38f9d7)" },
  ];

  const mainTab = MAIN_TABS.includes(currentPage) ? currentPage : "home";
  const lastAssistantMsg = [...chatMessages].reverse().find((m) => m.role === "assistant")?.text;

  /* ══════════════ AUTHENTICATED APP (bottom nav) ══════════════ */
  if (token) {
    const openChat = () => navigate("chatbot");

    if (currentPage === "chatbot") {
      return (
        <FeatureFlagsProvider token={token}>
        <AppShell activeTab="home" onTabChange={navigate} onLogout={handleLogout} hideNav title="FitBuddy AI">
          <div className="chatbot-page-embedded">
            <button type="button" className="chatbot-back-btn" onClick={() => navigate("home")}>← Back to Home</button>
            <div className="chatbot-window">
              <div className="chatbot-window-header">
                <h2>Chat with FitBuddy AI</h2>
                <p>Your personal fitness and nutrition assistant</p>
              </div>
              <div className="chatbot-thread">
                {chatMessages.map((item, idx) => (
                  <div key={`${item.role}-${idx}`} className={`chat-row ${item.role === "user" ? "user" : "assistant"}`}>
                    <div className="chat-bubble">
                      {item.role === "assistant" ? renderAssistantResponse(item.text) : item.text}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="chat-row assistant">
                    <div className="chat-bubble typing">FitBuddy AI is thinking...</div>
                  </div>
                )}
              </div>
              <form className="chatbot-input-bar" onSubmit={askFitBuddy}>
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask FitBuddy AI anything..."
                />
                <button type="submit" disabled={chatLoading || chatInput.trim().length < 2}>
                  {chatLoading ? "Sending..." : "Send"}
                </button>
              </form>
            </div>
          </div>
        </AppShell>
        </FeatureFlagsProvider>
      );
    }

    return (
      <FeatureFlagsProvider token={token}>
      <AppShell
        activeTab={mainTab}
        onTabChange={navigate}
        onLogout={handleLogout}
        onOpenChat={mainTab !== "home" ? openChat : undefined}
        immersive={mainTab === "home"}
      >
        {mainTab === "home" && (
          <HomeTab
            dailyStats={dailyStats}
            dailySnapshot={dailySnapshot}
            plansCount={plans.length}
            ordersCount={orders.length}
            kcalTarget={homeKcalTarget}
            aiSummary={lastAssistantMsg}
            onOpenChat={openChat}
            onNavigateTab={navigate}
            onStartWorkout={() => {
              setFitnessAutoStart(true);
              navigate("fitness");
            }}
            pageTransition={pageTransition}
          />
        )}
        {mainTab === "fitness" && (
          <div className="tab-immersive-wrap">
            <TabHeroBanner
              eyebrow="Workout"
              title="START. LOG. DONE."
              subtitle="Two taps to train — AI handles the rest"
              image={THEME_IMAGES.gymRack}
            />
            <div className="tab-immersive-body">
              <CommandCenter
                token={token}
                embedded
                autoStartWorkout={fitnessAutoStart}
                onAutoStartConsumed={() => setFitnessAutoStart(false)}
              />
            </div>
          </div>
        )}
        {mainTab === "nutrition" && (
          <NutritionHub token={token} />
        )}
        {mainTab === "services" && (
          <div className="tab-immersive-wrap">
            <TabHeroBanner
              eyebrow="Services"
              title="COACHES · PHYSIO · YOGA"
              subtitle="Book experts that match your goals"
              image={THEME_IMAGES.yogaMeditation}
            />
            <div className="tab-immersive-body">
              <ServicesPage token={token} embedded />
            </div>
          </div>
        )}
        {mainTab === "profile" && (
          <div className="tab-immersive-wrap">
            <TabHeroBanner
              eyebrow="Profile"
              title="YOUR PROGRESS"
              subtitle="Stats · subscriptions · settings"
              image={THEME_IMAGES.wellness}
            />
            <div className="tab-immersive-body">
              <ProfilePage
                dailySnapshot={dailySnapshot}
                plansCount={plans.length}
                ordersCount={orders.length}
                kcalTarget={homeKcalTarget}
                onLogout={handleLogout}
                onNavigateTab={navigate}
              />
            </div>
          </div>
        )}
      </AppShell>
      </FeatureFlagsProvider>
    );
  }
  /* ══════════════ LANDING PAGE (public) ══════════════ */
  if (!token && currentPage === "landing") {
    return (
      <LandingPage
        onLogin={() => { setCurrentPage("login"); setMessage(""); }}
        onSignup={() => { setCurrentPage("register"); setMessage(""); }}
      />
    );
  }

  /* ══════════════ AUTH PAGES ══════════════ */
  return (
    <div className="auth-page">
      <div className="auth-bg-grid" aria-hidden="true" />
      <div className="auth-glow auth-glow--1" />
      <div className="auth-glow auth-glow--2" />

      <div className="auth-container">
        {/* LEFT — Brand + Collage */}
        <div className="auth-hero-side">
          <div className="auth-hero-inner">
            <FitVerseLogo
              className="auth-hero-logo"
              onNavigate={() => { setCurrentPage("landing"); setMessage(""); }}
            />
            <h1 className="auth-hero-headline">
              Train smarter.<br />
              <span>Live stronger.</span>
            </h1>

            <div className="auth-collage" aria-hidden="true">
              <div className="auth-collage-card auth-collage-card--1">
                <img src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=400&h=280&q=80" alt="" />
              </div>
              <div className="auth-collage-card auth-collage-card--2">
                <img src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=280&h=340&q=80" alt="" />
              </div>
              <div className="auth-collage-card auth-collage-card--3">
                <img src="https://images.unsplash.com/photo-1549060279-7e168fcee0c2?auto=format&fit=crop&w=280&h=220&q=80" alt="" />
              </div>
              <div className="auth-collage-badge auth-collage-badge--ai">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M12 2L2 7l10 5 10-5-10-5z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>
                AI Coach
              </div>
              <div className="auth-collage-badge auth-collage-badge--streak">🔥 8-day streak</div>
              <div className="auth-collage-badge auth-collage-badge--cal">💪 540 kcal</div>
            </div>

            <div className="auth-hero-features">
              <span>✦ AI Workout Plans</span>
              <span>✦ Nutrition Tracking</span>
              <span>✦ Book Trainers</span>
            </div>
          </div>
        </div>

        {/* RIGHT — Form */}
        <div className="auth-form-side">
          <div className="auth-form-card">
            <h2>{currentPage === "register" ? "Create Account" : "Log in to FitVerse AI"}</h2>
            <p className="auth-form-sub">
              {currentPage === "register"
                ? "Join 1000+ fitness enthusiasts building better habits"
                : "Your personalized dashboard awaits"}
            </p>

            {currentPage === "register" ? (
              <form onSubmit={handleRegister} className="auth-fields">
                <div className="auth-input-wrap">
                  <input value={regForm.name} placeholder="Full name" type="text" onChange={(e) => updateRegForm("name", e.target.value)} required />
                </div>
                <div className="auth-input-wrap">
                  <input value={regForm.email} placeholder="Email address" type="email" onChange={(e) => updateRegForm("email", e.target.value)} required />
                </div>
                <div className="auth-input-wrap">
                  <input value={regForm.password} placeholder="New password" type="password" minLength={6} onChange={(e) => updateRegForm("password", e.target.value)} required />
                </div>
                <button type="submit" className="auth-submit-btn" disabled={loading}>{loading ? "Please wait..." : "Sign Up"}</button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="auth-fields">
                <div className="auth-input-wrap">
                  <input value={form.email} placeholder="Email address" type="email" onChange={(e) => updateForm("email", e.target.value)} required />
                </div>
                <div className="auth-input-wrap">
                  <input value={form.password} placeholder="Password" type="password" minLength={6} onChange={(e) => updateForm("password", e.target.value)} required />
                </div>
                <button type="submit" className="auth-submit-btn" disabled={loading}>{loading ? "Please wait..." : "Log In"}</button>
              </form>
            )}

            {currentPage === "login" && (
              <button type="button" className="auth-forgot" onClick={() => setMessage("Password reset coming soon!")}>Forgotten password?</button>
            )}

            {message && <p className="auth-message">{message}</p>}

            <div className="auth-divider"><span>or</span></div>

            {currentPage === "login" ? (
              <button type="button" className="auth-alt-btn" onClick={() => { setCurrentPage("register"); setMessage(""); }}>Create new account</button>
            ) : (
              <button type="button" className="auth-alt-btn" onClick={() => { setCurrentPage("login"); setMessage(""); }}>Already have an account? Log in</button>
            )}
          </div>

          <p className="auth-footer-brand">
            <img src={`${process.env.PUBLIC_URL}/fitverse-ai-icon.png`} alt="" width="24" height="24" />
            FitVerse AI — Powered by AI Fitness Intelligence
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;
