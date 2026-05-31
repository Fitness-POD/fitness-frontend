/** Feature keys — keep in sync with Fitness-Backend/src/config/featureFlags.js */

/** Flip to `true` when Habits & gamification ships. */
export const HABITS_FEATURE_ENABLED = false;

export const SUBSCRIPTION_TIERS = ["free", "starter", "pro", "elite"];

export const FEATURE_LABELS = {
  "tab.home": "Home",
  "tab.fitness": "Fitness",
  "tab.nutrition": "Nutrition",
  "tab.services": "Services",
  "tab.profile": "Profile",
  "tab.chatbot": "AI Coach",
  "ai.fitbuddy": "FitBuddy AI",
  "fitness.tracker": "Wellness Tracker",
  "fitness.workout": "Workouts",
  "fitness.activity": "Activity",
  "fitness.habits": "Habits",
  "nutrition.diet": "Diet Plans",
  "nutrition.tools": "Macros & Analysis",
  "nutrition.orders": "Order Meals",
  "nutrition.orders_history": "My Orders",
  "services.trainers": "Hire Trainer",
  "services.physio": "Physiotherapist",
  "services.yoga": "Yoga & Meditation",
  "services.bookings": "My Bookings",
  "services.yoga.classes": "Yoga Classes",
  "services.yoga.live": "Live Schedule",
  "services.yoga.subscriptions": "Subscriptions",
  "services.yoga.library": "My Library",
};

export const TAB_FEATURE_MAP = {
  home: "tab.home",
  fitness: "tab.fitness",
  chatbot: "ai.fitbuddy",
  nutrition: "tab.nutrition",
  services: "tab.services",
  profile: "tab.profile",
};

/** Default: all features on while flags load (avoids UI flash). */
export const buildDefaultFeatures = () => {
  const defaults = Object.fromEntries(Object.keys(FEATURE_LABELS).map((key) => [key, true]));
  if (!HABITS_FEATURE_ENABLED) {
    defaults["fitness.habits"] = false;
  }
  return defaults;
};

export const filterByFeature = (items, isEnabled, fallbackId) => {
  const enabled = items.filter((item) => !item.feature || isEnabled(item.feature));
  if (enabled.length) return enabled;
  if (fallbackId) {
    const match = items.find((item) => item.id === fallbackId);
    return match ? [match] : items.slice(0, 1);
  }
  return enabled;
};
