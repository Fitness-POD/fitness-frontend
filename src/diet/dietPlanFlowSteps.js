export const PLAN_DURATION_OPTIONS = [
  {
    id: "day",
    title: "Single Day",
    description: "One focused day of meals — perfect for trying a new plan or today only.",
    icon: "sun",
    badge: "1 DAY",
  },
  {
    id: "days",
    title: "Multi-Day",
    description: "2–6 days of varied meals to build consistency without a full week.",
    icon: "calendar",
    badge: "2–6 DAYS",
  },
  {
    id: "week",
    title: "Full Week",
    description: "7-day plan synced with your workout schedule — training vs recovery meals.",
    icon: "week",
    badge: "7 DAYS",
  },
];

export const DURATION_DAY_OPTIONS = [2, 3, 4, 5, 6];

export const MEAL_SLOT_LABELS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Night",
  snack: "Snack",
  other: "Meal",
};

export const MEAL_SLOT_ICONS = {
  morning: "🌅",
  afternoon: "☀️",
  evening: "🌙",
  snack: "🍎",
  other: "🍽️",
};

export const GENDER_OPTS = ["male", "female"];
export const ACTIVITY_OPTS = ["sedentary", "light", "moderate", "active", "very_active"];

export const flowProgress = (screen) => {
  const map = {
    duration: 15,
    "multi-days": 25,
    profile: 45,
    workout: 60,
    goals: 75,
    generate: 90,
  };
  return map[screen] ?? 10;
};

export function buildGeneratePayload(form) {
  const durationDays =
    form.planType === "week" ? 7 : form.planType === "days" ? Number(form.durationDays) || 3 : 1;

  return {
    profile: {
      age: Number(form.age) || null,
      heightCm: Number(form.heightCm) || null,
      weightKg: Number(form.weightKg) || null,
      gender: form.gender,
      activityLevel: form.activityLevel,
    },
    goals: form.goals.trim(),
    preferences: form.preferences.trim(),
    targetCalories: Number(form.targetCalories) || 2000,
    planType: form.planType,
    durationDays,
    workoutPlanId: form.linkWorkout ? form.workoutPlanId || null : null,
    linkWorkout: Boolean(form.linkWorkout),
  };
}
