import { useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";
import "./App.css";
import CommandCenter from "./commandCenter/CommandCenter.jsx";
import DietPage from "./pages/DietPage.jsx";
import NutritionPage from "./pages/NutritionPage.jsx";
import OrderPage from "./pages/OrderPage.jsx";
import MyOrdersPage from "./pages/MyOrdersPage.jsx";

function App() {
  const genderOptions = ["male", "female"];
  const activityLevelOptions = ["sedentary", "light", "moderate", "active", "very_active"];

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
    localStorage.getItem("token") ? "home" : "login"
  );

  const [planForm, setPlanForm] = useState({
    age: "", heightCm: "", weightKg: "", gender: "",
    activityLevel: "", goals: "", preferences: "", targetCalories: "",
  });
  const [planLoading, setPlanLoading] = useState(false);
  const [plans, setPlans] = useState([]);

  const [restaurants, setRestaurants] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [cart, setCart] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [nutritionLoading, setNutritionLoading] = useState(false);
  const [nutritionLookupFood, setNutritionLookupFood] = useState("");
  const [nutritionLookupResults, setNutritionLookupResults] = useState([]);
  const [nutritionCaloriesForm, setNutritionCaloriesForm] = useState({ food: "", servingGrams: "100" });
  const [nutritionCaloriesResult, setNutritionCaloriesResult] = useState(null);
  const [nutritionMacrosInput, setNutritionMacrosInput] = useState("");
  const [nutritionMacrosResult, setNutritionMacrosResult] = useState(null);
  const [nutritionDailyForm, setNutritionDailyForm] = useState({
    weightKg: "70", heightCm: "170", age: "30", gender: "", activityLevel: "",
  });
  const [nutritionDailyResult, setNutritionDailyResult] = useState(null);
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
  const updatePlanForm = (key, value) => setPlanForm((p) => ({ ...p, [key]: value }));

  const navigate = useCallback((page) => {
    setPageTransition(true);
    setTimeout(() => {
      setCurrentPage(page);
      setMessage("");
      setPageTransition(false);
    }, 300);
  }, []);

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
    setCart([]); setSelectedRestaurant(null); setCurrentPage("login"); setMessage("");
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

  const generateDietPlan = async (e) => {
    e.preventDefault(); setPlanLoading(true); setMessage("");
    try {
      const normalizedGoals = planForm.goals.trim();
      if (normalizedGoals.length < 2) throw new Error("Please enter a clear goal (at least 2 characters).");
      await axios.post(`${apiBaseUrl}/api/diet-plans/generate`, {
        profile: {
          age: Number(planForm.age) || null, heightCm: Number(planForm.heightCm) || null,
          weightKg: Number(planForm.weightKg) || null, gender: planForm.gender, activityLevel: planForm.activityLevel,
        },
        goals: normalizedGoals, preferences: planForm.preferences.trim(),
        targetCalories: Number(planForm.targetCalories) || 2000,
      }, { headers: authHeaders });
      setMessage("Diet plan generated!"); await loadDietPlans();
    } catch (err) {
      const m = err.response?.data?.msg || err.message; const e2 = err.response?.data?.error;
      setMessage([m, e2].filter(Boolean).join(": ") || "Failed to generate diet plan.");
    } finally { setPlanLoading(false); }
  };

  const searchRestaurants = async () => {
    setMessage(""); setOrderLoading(true);
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/orders/restaurants`, { headers: authHeaders, params: { query: searchQuery } });
      setRestaurants(data.restaurants || []); setSelectedRestaurant(null); setMenuItems([]);
    } catch (err) { setMessage(err.response?.data?.msg || "Restaurant search failed."); }
    finally { setOrderLoading(false); }
  };

  const loadMenu = async (restaurant) => {
    setMessage(""); setOrderLoading(true);
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/orders/restaurants/${restaurant.id}/menu`, { headers: authHeaders });
      setSelectedRestaurant(restaurant); setMenuItems(data.items || []);
    } catch (err) { setMessage(err.response?.data?.msg || "Menu load failed."); }
    finally { setOrderLoading(false); }
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === item.itemId);
      if (existing) return prev.map((c) => c.itemId === item.itemId ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { ...item, restaurantId: selectedRestaurant.id, restaurantName: selectedRestaurant.name, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => prev.map((c) => c.itemId === itemId ? { ...c, quantity: c.quantity - 1 } : c).filter((c) => c.quantity > 0));
  };

  const placeOrder = async () => {
    if (!cart.length) { setMessage("Cart is empty."); return; }
    setOrderLoading(true); setMessage("");
    try {
      const items = cart.map((c) => ({ itemId: c.itemId, restaurantId: c.restaurantId, quantity: c.quantity, itemName: c.name }));
      const { data } = await axios.post(`${apiBaseUrl}/api/orders/place`, { items, deliveryAddress }, { headers: authHeaders });
      setMessage(`Order placed! ID: ${data.order?._id || "unknown"}`);
      setCart([]); setDeliveryAddress(""); await loadOrders();
    } catch (err) { setMessage(err.response?.data?.msg || "Order failed."); }
    finally { setOrderLoading(false); }
  };

  const loadOrders = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/orders/my-orders`, { headers: authHeaders });
      setOrders(data.orders || []);
    } catch (err) { setMessage(err.response?.data?.msg || "Failed to load orders."); }
  }, [apiBaseUrl, token, authHeaders]);

  const trackOrder = async (orderId) => {
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/orders/track/${orderId}`, { headers: authHeaders });
      setTrackingOrder(data.order || null);
    } catch (err) { setMessage(err.response?.data?.msg || "Tracking failed."); }
  };

  const parseMacroFoodsInput = (input) =>
    input.split(",").map((part) => part.trim()).filter(Boolean).map((tok) => {
      const [name, gramsText] = tok.split(":").map((v) => v.trim());
      const grams = Number(gramsText);
      if (gramsText && Number.isFinite(grams) && grams > 0) return { name, servingGrams: grams };
      return name;
    });

  const runNutritionLookup = async (e) => {
    e.preventDefault();
    const food = nutritionLookupFood.trim();
    if (!food) { setMessage("Enter a food name for lookup."); return; }
    setNutritionLoading(true); setMessage("");
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/nutrition/lookup`, { params: { food } });
      setNutritionLookupResults(data.results || []); setMessage("Food lookup completed.");
    } catch (err) {
      setMessage(err.response?.data?.error || err.response?.data?.msg || "Nutrition lookup failed.");
      setNutritionLookupResults([]);
    } finally { setNutritionLoading(false); }
  };

  const runCaloriesCalculator = async (e) => {
    e.preventDefault();
    const food = nutritionCaloriesForm.food.trim();
    if (!food) { setMessage("Enter a food name for calorie calculation."); return; }
    setNutritionLoading(true); setMessage("");
    try {
      const { data } = await axios.get(`${apiBaseUrl}/api/nutrition/calories`, {
        params: { food, servingGrams: Number(nutritionCaloriesForm.servingGrams) || 100 },
      });
      setNutritionCaloriesResult(data); setMessage("Calories calculated.");
    } catch (err) {
      setMessage(err.response?.data?.error || err.response?.data?.msg || "Calorie calculation failed.");
      setNutritionCaloriesResult(null);
    } finally { setNutritionLoading(false); }
  };

  const runMacrosCalculator = async (e) => {
    e.preventDefault();
    const foods = parseMacroFoodsInput(nutritionMacrosInput);
    if (!foods.length) { setMessage("Enter foods like banana, oats:50, milk:200."); return; }
    setNutritionLoading(true); setMessage("");
    try {
      const { data } = await axios.post(`${apiBaseUrl}/api/nutrition/macros`, { foods });
      setNutritionMacrosResult(data); setMessage("Macros calculated.");
    } catch (err) {
      setMessage(err.response?.data?.error || err.response?.data?.msg || "Macro calculation failed.");
      setNutritionMacrosResult(null);
    } finally { setNutritionLoading(false); }
  };

  const runDailyNeedsCalculator = async (e) => {
    e.preventDefault();
    setNutritionLoading(true); setMessage("");
    try {
      const { data } = await axios.post(`${apiBaseUrl}/api/nutrition/daily-needs`, {
        weightKg: Number(nutritionDailyForm.weightKg) || 70, heightCm: Number(nutritionDailyForm.heightCm) || 170,
        age: Number(nutritionDailyForm.age) || 30, gender: nutritionDailyForm.gender, activityLevel: nutritionDailyForm.activityLevel,
      });
      setNutritionDailyResult(data); setMessage("Daily needs calculated.");
    } catch (err) {
      setMessage(err.response?.data?.error || err.response?.data?.msg || "Daily needs calculation failed.");
      setNutritionDailyResult(null);
    } finally { setNutritionLoading(false); }
  };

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
  }, [token, loadDietPlans, loadOrders]);

  const cartTotal = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const cartCalories = cart.reduce((s, c) => s + c.calories * c.quantity, 0);
  const homeKcalTarget =
    nutritionDailyResult?.tdee ||
    plans[0]?.targetCalories ||
    planForm.targetCalories ||
    "--";

  const statusSteps = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered"];
  const renderTracker = (order) => {
    const idx = statusSteps.indexOf(order.status);
    return (
      <div className="order-tracker">
        {statusSteps.map((step, i) => (
          <div key={step} className={`tracker-step ${i <= idx ? "done" : ""} ${i === idx ? "current" : ""}`}>
            <div className="tracker-dot" />
            <span>{step.replace(/_/g, " ")}</span>
          </div>
        ))}
      </div>
    );
  };

  const dailyStats = [
    { id: "streak", emoji: "🔥", value: "8", unit: "day", label: "Streak", accent: "linear-gradient(135deg, #ff6b6b, #ff8e53)" },
    { id: "calories", emoji: "💪", value: "540", unit: "kcal", label: "Burned", accent: "linear-gradient(135deg, #f5576c, #f093fb)" },
    { id: "protein", emoji: "🥩", value: "120", unit: "g", label: "Protein", accent: "linear-gradient(135deg, #fa709a, #fee140)" },
    { id: "water", emoji: "💧", value: "3.2", unit: "L", label: "Water", accent: "linear-gradient(135deg, #4facfe, #00f2fe)" },
    { id: "workout", emoji: "⏱", value: "45", unit: "min", label: "Workout", accent: "linear-gradient(135deg, #667eea, #764ba2)" },
    { id: "sleep", emoji: "😴", value: "82", unit: "/100", label: "Sleep Score", accent: "linear-gradient(135deg, #5ee7df, #b490ca)" },
    { id: "recovery", emoji: "🌿", value: "91", unit: "%", label: "Recovery", accent: "linear-gradient(135deg, #43e97b, #38f9d7)" },
  ];

  const navCards = [
    {
      id: "command-center", icon: (
        <svg viewBox="0 0 48 48" fill="none"><path d="M24 4v8M24 36v8M4 24h8M36 24h8M10 10l5.5 5.5M32.5 32.5L38 38M10 38l5.5-5.5M32.5 15.5L38 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="24" cy="24" r="8" stroke="currentColor" strokeWidth="2" /><circle cx="24" cy="24" r="3" fill="currentColor" /></svg>
      ), title: "Command Center", desc: "Workouts, activity, habits & gamification — all in one place", gradient: "linear-gradient(135deg, #a855f7 0%, #ec4899 50%, #f97316 100%)",
    },
    {
      id: "diet", icon: (
        <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="2" /><path d="M16 32c0-6 4-14 8-14s8 8 8 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M24 18V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M20 14l4-4 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ), title: "Diet Plans", desc: "AI-powered personalized meal plans crafted for your goals", gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    },
    {
      id: "nutrition", icon: (
        <svg viewBox="0 0 48 48" fill="none"><rect x="8" y="6" width="32" height="36" rx="4" stroke="currentColor" strokeWidth="2" /><path d="M16 16h16M16 24h12M16 32h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      ), title: "Nutrition Tools", desc: "Analyze macros, calories, and daily nutritional needs", gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    },
    {
      id: "order", icon: (
        <svg viewBox="0 0 48 48" fill="none"><path d="M8 14l4-6h24l4 6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /><rect x="8" y="14" width="32" height="26" rx="3" stroke="currentColor" strokeWidth="2" /><path d="M18 22a6 6 0 0012 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      ), title: "Order Food", desc: "Order healthy meals from curated restaurants near you", gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    },
    {
      id: "orders", icon: (
        <svg viewBox="0 0 48 48" fill="none"><rect x="6" y="8" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="2" /><path d="M6 18h36" stroke="currentColor" strokeWidth="2" /><path d="M16 28l4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      ), title: "My Orders", desc: "Track deliveries and review your order history", gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
    },
  ];

  /* ══════════════ HOME PAGE ══════════════ */
  if (token && currentPage === "home") {
    return (
      <div className="home-page">
        <div className="home-bg" />
        <div className="home-overlay" />
        <div className="home-particles">
          {[...Array(20)].map((_, i) => <div key={i} className="particle" style={{ '--i': i, '--x': `${Math.random() * 100}%`, '--y': `${Math.random() * 100}%`, '--d': `${Math.random() * 40 + 10}s` }} />)}
        </div>

        <header className="home-header">
          <div className="home-brand">
            <div className="brand-icon-wrap">
              <svg viewBox="0 0 36 36" fill="none">
                <circle cx="18" cy="18" r="17" fill="rgba(255,255,255,0.15)" />
                <path d="M10 18h16M8 15.5h3v5H8zM25 15.5h3v5h-3zM5.5 16.5h3v3h-3zM27.5 16.5h3v3h-3z" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="brand-text">FitPod Studio</span>
          </div>
          <button className="logout-btn-home" onClick={handleLogout}>
            <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Logout
          </button>
        </header>

        <main className="home-content">
          <div className="home-hero-text">
            <span className="home-eyebrow">Your Fitness Command Center</span>
            <h1 className="home-title">Fuel Your Body.<br /><span>Crush Your Goals.</span></h1>
            <p className="home-subtitle">AI-powered diet planning, real-time nutrition analysis, and healthy meal delivery — all in one place.</p>
          </div>

          <div className="daily-stats-strip">
            <div className="daily-stats-strip-header">
              <span className="daily-stats-title">Today&apos;s Snapshot</span>
              <span className="daily-stats-date">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</span>
            </div>
            <div className="daily-stats-track">
              {dailyStats.map((stat, idx) => (
                <div
                  key={stat.id}
                  className="daily-stat-chip"
                  style={{ "--chip-delay": `${idx * 0.06}s`, "--chip-accent": stat.accent }}
                >
                  <span className="daily-stat-emoji" aria-hidden="true">{stat.emoji}</span>
                  <div className="daily-stat-meta">
                    <span className="daily-stat-value">
                      {stat.value}
                      <span className="daily-stat-unit">{stat.unit}</span>
                    </span>
                    <span className="daily-stat-label">{stat.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`home-cards-grid ${pageTransition ? "fade-out" : "fade-in"}`}>
            {navCards.map((card, idx) => (
              <button key={card.id} className="home-nav-card" onClick={() => navigate(card.id)} style={{ '--card-delay': `${idx * 0.1}s`, '--card-gradient': card.gradient }}>
                <div className="card-glow" />
                <div className="card-icon">{card.icon}</div>
                <h3>{card.title}</h3>
                <p>{card.desc}</p>
                <div className="card-arrow">
                  <svg viewBox="0 0 24 24" fill="none"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
              </button>
            ))}
          </div>

          <div className="home-stats-bar">
            <div className="home-stat"><span className="home-stat-value">{plans.length}</span><span className="home-stat-label">Saved Plans</span></div>
            <div className="home-stat-divider" />
            <div className="home-stat"><span className="home-stat-value">{orders.length}</span><span className="home-stat-label">Total Orders</span></div>
            <div className="home-stat-divider" />
            <div className="home-stat"><span className="home-stat-value">{homeKcalTarget}</span><span className="home-stat-label">Kcal Target</span></div>
          </div>
        </main>

        <div className="chatbot-fab">
        <div className="chatbot-fab-label">Chat with FitBuddy AI</div>
          <button className="chatbot-fab-btn" aria-label="Chat with FitBuddy AI" onClick={() => navigate("chatbot")}>
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="32" cy="32" r="32" fill="#2979FF" />
              <path d="M17 28c0-7.18 6.72-13 15-13s15 5.82 15 13-6.72 13-15 13c-1.72 0-3.37-.22-4.9-.63L21 44v-7.34C18.46 34.36 17 31.34 17 28z" fill="#fff" />
              <circle cx="26" cy="28" r="2.2" fill="#2979FF" />
              <circle cx="32" cy="28" r="2.2" fill="#2979FF" />
              <circle cx="38" cy="28" r="2.2" fill="#2979FF" />
              <circle cx="32" cy="11" r="2.5" fill="#fff" />
              <rect x="31" y="13" width="2" height="3" rx="1" fill="#fff" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  if (token && currentPage === "command-center") {
    return (
      <CommandCenter
        token={token}
        onBack={() => navigate("home")}
        onLogout={handleLogout}
      />
    );
  }

  if (token && currentPage === "diet") {
    return (
      <DietPage token={token} onBack={() => navigate("home")} onLogout={handleLogout} />
    );
  }
  if (token && currentPage === "nutrition") {
    return (
      <NutritionPage token={token} onBack={() => navigate("home")} onLogout={handleLogout} />
    );
  }
  if (token && currentPage === "order") {
    return (
      <OrderPage token={token} onBack={() => navigate("home")} onLogout={handleLogout} />
    );
  }
  if (token && currentPage === "orders") {
    return (
      <MyOrdersPage token={token} onBack={() => navigate("home")} onLogout={handleLogout} />
    );
  }

  if (token && currentPage === "chatbot") {
    return (
      <div className="inner-page chatbot-page">
        <div className="inner-bg" />
        <header className="inner-header">
          <div className="inner-header-left">
            <button className="back-home-btn" onClick={() => navigate("home")}>
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <div className="inner-brand">
              <span className="inner-brand-name">FitBuddy AI</span>
            </div>
          </div>
          <button className="logout-btn-inner" onClick={handleLogout}>Logout</button>
        </header>

        <main className="inner-main chatbot-main">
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
                placeholder="Ask FitBuddy AI anything about your fitness journey..."
              />
              <button type="submit" disabled={chatLoading || chatInput.trim().length < 2}>
                {chatLoading ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  /* ══════════════ INNER PAGES (diet/nutrition/order/orders) ══════════════ */
  if (token && ["diet", "nutrition", "order", "orders"].includes(currentPage)) {
    let pageContent;

    if (currentPage === "diet") {
      pageContent = (
        <div className={`inner-page-content ${pageTransition ? "fade-out" : "fade-in"}`}>
          <div className="inner-section-header">
            <div>
              <h2>AI Diet Dashboard</h2>
              <p>Generate personalized meal plans powered by artificial intelligence</p>
            </div>
          </div>
          {message && <div className="toast-message">{message}</div>}

          <form className="modern-form" onSubmit={generateDietPlan}>
            <div className="form-grid">
              <div className="form-field">
                <label>Age</label>
                <input placeholder="e.g. 25" value={planForm.age} onChange={(e) => updatePlanForm("age", e.target.value)} />
              </div>
              <div className="form-field">
                <label>Height (cm)</label>
                <input placeholder="e.g. 175" value={planForm.heightCm} onChange={(e) => updatePlanForm("heightCm", e.target.value)} />
              </div>
              <div className="form-field">
                <label>Weight (kg)</label>
                <input placeholder="e.g. 70" value={planForm.weightKg} onChange={(e) => updatePlanForm("weightKg", e.target.value)} />
              </div>
              <div className="form-field">
                <label>Gender</label>
                <select value={planForm.gender} onChange={(e) => updatePlanForm("gender", e.target.value)}>
                  <option value="">Select gender</option>
                  {genderOptions.map((option) => (
                    <option key={option} value={option}>
                      {option.charAt(0).toUpperCase() + option.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Activity Level</label>
                <select value={planForm.activityLevel} onChange={(e) => updatePlanForm("activityLevel", e.target.value)}>
                  <option value="">Select activity level</option>
                  {activityLevelOptions.map((option) => (
                    <option key={option} value={option}>
                      {option.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Target Calories</label>
                <input placeholder="2000" value={planForm.targetCalories} onChange={(e) => updatePlanForm("targetCalories", e.target.value)} />
              </div>
            </div>
            <div className="form-field full-width">
              <label>Your Goal</label>
              <textarea placeholder="e.g. fat loss, muscle gain, maintain weight..." value={planForm.goals} onChange={(e) => updatePlanForm("goals", e.target.value)} minLength={2} required />
            </div>
            <div className="form-field full-width">
              <label>Preferences / Allergies</label>
              <textarea placeholder="e.g. vegetarian, no dairy, high protein..." value={planForm.preferences} onChange={(e) => updatePlanForm("preferences", e.target.value)} />
            </div>
            <button type="submit" className="primary-action-btn" disabled={planLoading}>
              {planLoading ? <><span className="btn-spinner" /> Generating...</> : "Generate AI Diet Plan"}
            </button>
          </form>

          <button type="button" className="secondary-action-btn" onClick={loadDietPlans}>Refresh Saved Plans</button>

          <div className="results-grid">
            {plans.map((plan) => (
              <div key={plan._id} className="result-card">
                <h3>{plan.title}</h3>
                <p className="result-summary">{plan.summary}</p>
                <div className="result-meta">
                  <span>Target: {plan.targetCalories} kcal</span>
                  <span>Total: {plan.totals?.calories || 0} kcal</span>
                </div>
                {Array.isArray(plan.meals) && plan.meals.map((meal, idx) => (
                  <div key={`${plan._id}-${idx}`} className="result-row">
                    <span>{meal.mealName}</span>
                    <span>{meal.calories} kcal / P{meal.protein} / C{meal.carbs} / F{meal.fat}</span>
                  </div>
                ))}
              </div>
            ))}
            {!plans.length && <p className="empty-state">No generated plans yet. Create your first AI diet plan above!</p>}
          </div>
        </div>
      );
    } else if (currentPage === "nutrition") {
      pageContent = (
        <div className={`inner-page-content ${pageTransition ? "fade-out" : "fade-in"}`}>
          <div className="inner-section-header">
            <div>
              <h2>Nutrition Tools</h2>
              <p>Analyze foods, calculate macros, and determine your daily nutritional needs</p>
            </div>
          </div>
          {message && <div className="toast-message">{message}</div>}

          <div className="tools-grid">
            <div className="tool-card">
              <div className="tool-card-header" style={{ '--tool-color': '#667eea' }}>
                <svg viewBox="0 0 24 24" fill="none" width="22" height="22"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" /><path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                <h3>Food Search</h3>
              </div>
              <form className="tool-form" onSubmit={runNutritionLookup}>
                <input placeholder="Food name (e.g. banana)" value={nutritionLookupFood} onChange={(e) => setNutritionLookupFood(e.target.value)} required />
                <button type="submit" disabled={nutritionLoading}>{nutritionLoading ? "Checking..." : "Lookup"}</button>
              </form>
              {!!nutritionLookupResults.length && nutritionLookupResults.slice(0, 5).map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="result-row">
                  <span>{item.name}</span>
                  <span>{item.calories} kcal / P{item.protein} / C{item.carbs} / F{item.fat}</span>
                </div>
              ))}
            </div>

            <div className="tool-card">
              <div className="tool-card-header" style={{ '--tool-color': '#f5576c' }}>
                <svg viewBox="0 0 24 24" fill="none" width="22" height="22"><path d="M12 2v20M2 12h20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" /></svg>
                <h3>Calorie Calculator</h3>
              </div>
              <form className="tool-form" onSubmit={runCaloriesCalculator}>
                <input placeholder="Food name (e.g. oats)" value={nutritionCaloriesForm.food} onChange={(e) => setNutritionCaloriesForm((prev) => ({ ...prev, food: e.target.value }))} required />
                <input placeholder="Serving grams" value={nutritionCaloriesForm.servingGrams} onChange={(e) => setNutritionCaloriesForm((prev) => ({ ...prev, servingGrams: e.target.value }))} />
                <button type="submit" disabled={nutritionLoading}>{nutritionLoading ? "Calculating..." : "Calculate"}</button>
              </form>
              {nutritionCaloriesResult && (
                <div className="tool-result">
                  <strong>{nutritionCaloriesResult.food}</strong> ({nutritionCaloriesResult.servingGrams}g): {nutritionCaloriesResult.calories} kcal | P{nutritionCaloriesResult.protein} / C{nutritionCaloriesResult.carbs} / F{nutritionCaloriesResult.fat}
                </div>
              )}
            </div>

            <div className="tool-card">
              <div className="tool-card-header" style={{ '--tool-color': '#43e97b' }}>
                <svg viewBox="0 0 24 24" fill="none" width="22" height="22"><rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="2" /><path d="M3 9h18M9 3v18" stroke="currentColor" strokeWidth="2" /></svg>
                <h3>Multi-food Macros</h3>
              </div>
              <form className="tool-form" onSubmit={runMacrosCalculator}>
                <textarea placeholder="Example: banana, oats:50, milk:200" value={nutritionMacrosInput} onChange={(e) => setNutritionMacrosInput(e.target.value)} required />
                <button type="submit" disabled={nutritionLoading}>{nutritionLoading ? "Calculating..." : "Calculate Macros"}</button>
              </form>
              {nutritionMacrosResult?.totals && (
                <div className="tool-result">
                  <strong>Totals:</strong> {nutritionMacrosResult.totals.calories} kcal | P{nutritionMacrosResult.totals.protein} / C{nutritionMacrosResult.totals.carbs} / F{nutritionMacrosResult.totals.fat}
                </div>
              )}
            </div>

            <div className="tool-card">
              <div className="tool-card-header" style={{ '--tool-color': '#4facfe' }}>
                <svg viewBox="0 0 24 24" fill="none" width="22" height="22"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" stroke="currentColor" strokeWidth="2" /><path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                <h3>Daily Targets</h3>
              </div>
              <form className="tool-form" onSubmit={runDailyNeedsCalculator}>
                <div className="tool-form-row">
                  <input placeholder="Weight (kg)" value={nutritionDailyForm.weightKg} onChange={(e) => setNutritionDailyForm((prev) => ({ ...prev, weightKg: e.target.value }))} />
                  <input placeholder="Height (cm)" value={nutritionDailyForm.heightCm} onChange={(e) => setNutritionDailyForm((prev) => ({ ...prev, heightCm: e.target.value }))} />
                </div>
                <div className="tool-form-row">
                  <input placeholder="Age" value={nutritionDailyForm.age} onChange={(e) => setNutritionDailyForm((prev) => ({ ...prev, age: e.target.value }))} />
                  <select value={nutritionDailyForm.gender} onChange={(e) => setNutritionDailyForm((prev) => ({ ...prev, gender: e.target.value }))}>
                    <option value="">Select gender</option>
                    {genderOptions.map((option) => (
                      <option key={option} value={option}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <select value={nutritionDailyForm.activityLevel} onChange={(e) => setNutritionDailyForm((prev) => ({ ...prev, activityLevel: e.target.value }))}>
                  <option value="">Select activity level</option>
                  {activityLevelOptions.map((option) => (
                    <option key={option} value={option}>
                      {option.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </option>
                  ))}
                </select>
                <button type="submit" disabled={nutritionLoading}>{nutritionLoading ? "Calculating..." : "Calculate Daily Targets"}</button>
              </form>
              {nutritionDailyResult?.macros && (
                <div className="tool-result">
                  <strong>BMR:</strong> {nutritionDailyResult.bmr} | <strong>TDEE:</strong> {nutritionDailyResult.tdee} | P{nutritionDailyResult.macros.protein} / C{nutritionDailyResult.macros.carbs} / F{nutritionDailyResult.macros.fat}
                </div>
              )}
            </div>
          </div>
        </div>
      );
    } else if (currentPage === "order") {
      pageContent = (
        <div className={`inner-page-content ${pageTransition ? "fade-out" : "fade-in"}`}>
          <div className="inner-section-header">
            <div>
              <h2>Order Healthy Food</h2>
              <p>Discover and order nutritious meals from curated restaurants</p>
            </div>
          </div>
          {message && <div className="toast-message">{message}</div>}

          <div className="search-bar-modern">
            <svg viewBox="0 0 24 24" fill="none" width="20" height="20"><circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" /><path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input placeholder="Search restaurants or cuisine..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && searchRestaurants()} />
            <button onClick={searchRestaurants} disabled={orderLoading}>{orderLoading ? "..." : "Search"}</button>
          </div>

          {!selectedRestaurant && restaurants.length > 0 && (
            <div className="restaurant-grid">
              {restaurants.map((r) => (
                <div key={r.id} className="restaurant-card-modern" onClick={() => loadMenu(r)}>
                  <div className="rest-card-body">
                    <h3>{r.name}</h3>
                    <span className="rest-cuisine-tag">{r.cuisine}</span>
                  </div>
                  <div className="rest-card-meta">
                    <span className="rest-rating-badge">&#9733; {r.rating}</span>
                    <span>{r.deliveryTime} min</span>
                    <span>{r.area}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedRestaurant && (
            <div className="menu-section-modern">
              <div className="menu-header-modern">
                <h3>{selectedRestaurant.name} — Menu</h3>
                <button className="back-btn-modern" onClick={() => { setSelectedRestaurant(null); setMenuItems([]); }}>
                  <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  Back
                </button>
              </div>
              <div className="menu-items-grid">
                {menuItems.map((item) => {
                  const inCart = cart.find((c) => c.itemId === item.itemId);
                  return (
                    <div key={item.itemId} className="menu-item-modern">
                      <div className="menu-item-details">
                        <h4>{item.name}</h4>
                        <p className="menu-macros-text">{item.calories} kcal &middot; P{item.protein} C{item.carbs} F{item.fat}</p>
                        <p className="menu-price-text">&#8377;{item.price}</p>
                      </div>
                      <div className="menu-item-action">
                        {inCart ? (
                          <div className="qty-control-modern">
                            <button onClick={() => removeFromCart(item.itemId)}>-</button>
                            <span>{inCart.quantity}</span>
                            <button onClick={() => addToCart(item)}>+</button>
                          </div>
                        ) : (
                          <button className="add-btn-modern" onClick={() => addToCart(item)}>Add</button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {cart.length > 0 && (
            <div className="cart-section-modern">
              <h3>Cart ({cart.length} items)</h3>
              <div className="cart-items-list">
                {cart.map((c) => (
                  <div key={c.itemId} className="cart-row-modern">
                    <span>{c.name} x{c.quantity}</span>
                    <span className="cart-price-modern">&#8377;{c.price * c.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="cart-total-bar">
                <span>Total: &#8377;{cartTotal} &middot; {cartCalories} kcal</span>
              </div>
              <input className="address-input-modern" placeholder="Delivery address" value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} />
              <button className="primary-action-btn" onClick={placeOrder} disabled={orderLoading}>
                {orderLoading ? "Placing order..." : `Place Order — \u20B9${cartTotal}`}
              </button>
            </div>
          )}

          {!restaurants.length && !selectedRestaurant && <p className="empty-state">Search for restaurants to get started.</p>}
        </div>
      );
    } else {
      pageContent = (
        <div className={`inner-page-content ${pageTransition ? "fade-out" : "fade-in"}`}>
          <div className="inner-section-header">
            <div>
              <h2>My Orders</h2>
              <p>Track deliveries and review your complete order history</p>
            </div>
          </div>
          {message && <div className="toast-message">{message}</div>}

          <button type="button" className="secondary-action-btn" onClick={loadOrders}>Refresh Orders</button>

          {trackingOrder && (
            <div className="tracking-card-modern">
              <div className="tracking-header-modern">
                <h3>Tracking Order</h3>
                <button className="back-btn-modern" onClick={() => setTrackingOrder(null)}>Close</button>
              </div>
              {renderTracker(trackingOrder)}
              <p><strong>Status:</strong> {trackingOrder.status?.replace(/_/g, " ")}</p>
              {trackingOrder.estimatedDeliveryMin && <p><strong>ETA:</strong> {trackingOrder.estimatedDeliveryMin} min</p>}
              {trackingOrder.status !== "delivered" && trackingOrder.status !== "cancelled" && (
                <button className="secondary-action-btn" onClick={() => trackOrder(trackingOrder._id)}>Refresh Status</button>
              )}
            </div>
          )}

          <div className="orders-grid">
            {orders.map((order) => (
              <div key={order._id} className="order-card-modern">
                <div className="order-card-top">
                  <span className={`order-status-badge status-${order.status}`}>{order.status?.replace(/_/g, " ")}</span>
                  <span className="order-date-text">{new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="order-items-tags">
                  {order.items?.map((item, i) => <span key={i} className="order-item-tag">{item.itemName} x{item.quantity}</span>)}
                </div>
                <div className="order-card-bottom">
                  <span>&#8377;{order.totalPrice} &middot; {order.totalCalories} kcal</span>
                  {order.status !== "delivered" && order.status !== "cancelled" && (
                    <button className="track-btn-modern" onClick={() => trackOrder(order._id)}>Track</button>
                  )}
                </div>
              </div>
            ))}
            {!orders.length && <p className="empty-state">No orders yet. Order some healthy food!</p>}
          </div>
        </div>
      );
    }

    return (
      <div className="inner-page">
        <div className="inner-bg" />
        <header className="inner-header">
          <div className="inner-header-left">
            <button className="back-home-btn" onClick={() => navigate("home")}>
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <div className="inner-brand">
              <span className="inner-brand-name">FitPod Studio</span>
            </div>
          </div>
          <nav className="inner-nav">
            {navCards.map((card) => (
              <button key={card.id} className={`inner-nav-btn ${currentPage === card.id ? "active" : ""}`} onClick={() => navigate(card.id)}>
                {card.title}
              </button>
            ))}
          </nav>
          <button className="logout-btn-inner" onClick={handleLogout}>Logout</button>
        </header>
        <main className="inner-main">{pageContent}</main>

        <div className="chatbot-fab">
        <div className="chatbot-fab-label">Chat with FitBuddy AI</div>
          <button className="chatbot-fab-btn" aria-label="Chat with FitBuddy AI" onClick={() => navigate("chatbot")}>
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="32" cy="32" r="32" fill="#2979FF" />
              <path d="M17 28c0-7.18 6.72-13 15-13s15 5.82 15 13-6.72 13-15 13c-1.72 0-3.37-.22-4.9-.63L21 44v-7.34C18.46 34.36 17 31.34 17 28z" fill="#fff" />
              <circle cx="26" cy="28" r="2.2" fill="#2979FF" />
              <circle cx="32" cy="28" r="2.2" fill="#2979FF" />
              <circle cx="38" cy="28" r="2.2" fill="#2979FF" />
              <circle cx="32" cy="11" r="2.5" fill="#fff" />
              <rect x="31" y="13" width="2" height="3" rx="1" fill="#fff" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  /* ══════════════ AUTH PAGES ══════════════ */
  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-overlay" />
      <div className="auth-container">
        <div className="auth-hero-side">
          <div className="auth-hero-content">
            <div className="auth-brand-mark">
              <svg viewBox="0 0 36 36" fill="none">
                <circle cx="18" cy="18" r="17" fill="rgba(255,255,255,0.15)" />
                <path d="M10 18h16M8 15.5h3v5H8zM25 15.5h3v5h-3zM5.5 16.5h3v3h-3zM27.5 16.5h3v3h-3z" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>FitPod Studio</span>
            </div>
            <h1>Fuel your body,<br /><span>crush your goals.</span></h1>
            <p>Personalized AI diet plans, built around your lifestyle and fitness targets.</p>
          </div>
        </div>

        <div className="auth-form-side">
          {currentPage === "register" ? (
            <div className="auth-form-card">
              <h2>Create Account</h2>
              <p className="auth-form-sub">Join the fitness revolution</p>
              <form onSubmit={handleRegister} className="auth-fields">
                <div className="auth-input-wrap">
                  <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2" /></svg>
                  <input value={regForm.name} placeholder="Full name" type="text" onChange={(e) => updateRegForm("name", e.target.value)} required />
                </div>
                <div className="auth-input-wrap">
                  <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><rect x="2" y="4" width="20" height="16" rx="3" stroke="currentColor" strokeWidth="2" /><path d="M22 7l-10 6L2 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  <input value={regForm.email} placeholder="Email address" type="email" onChange={(e) => updateRegForm("email", e.target.value)} required />
                </div>
                <div className="auth-input-wrap">
                  <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2" /><path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  <input value={regForm.password} placeholder="New password" type="password" minLength={6} onChange={(e) => updateRegForm("password", e.target.value)} required />
                </div>
                <button type="submit" className="auth-submit-btn" disabled={loading}>{loading ? "Please wait..." : "Sign Up"}</button>
              </form>
              {message && <p className="auth-message">{message}</p>}
              <div className="auth-switch">
                Already have an account?{" "}
                <button type="button" onClick={() => { setCurrentPage("login"); setMessage(""); }}>Log in</button>
              </div>
            </div>
          ) : (
            <div className="auth-form-card">
              <h2>Welcome Back</h2>
              <p className="auth-form-sub">Log in to your fitness dashboard</p>
              <form onSubmit={handleLogin} className="auth-fields">
                <div className="auth-input-wrap">
                  <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><rect x="2" y="4" width="20" height="16" rx="3" stroke="currentColor" strokeWidth="2" /><path d="M22 7l-10 6L2 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  <input value={form.email} placeholder="Email address" type="email" onChange={(e) => updateForm("email", e.target.value)} required />
                </div>
                <div className="auth-input-wrap">
                  <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="2" /><path d="M7 11V7a5 5 0 0110 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  <input value={form.password} placeholder="Password" type="password" minLength={6} onChange={(e) => updateForm("password", e.target.value)} required />
                </div>
                <button type="submit" className="auth-submit-btn" disabled={loading}>{loading ? "Please wait..." : "Log In"}</button>
              </form>
              <button type="button" className="auth-forgot" onClick={() => setMessage("Password reset coming soon!")}>Forgot password?</button>
              {message && <p className="auth-message">{message}</p>}
              <div className="auth-switch">
                Don't have an account?{" "}
                <button type="button" onClick={() => { setCurrentPage("register"); setMessage(""); }}>Sign up</button>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

export default App;
