import { MEAL_SLOT_LABELS } from "./dietPlanFlowSteps.js";

export function getPlanDays(plan) {
  if (Array.isArray(plan?.dailyPlans) && plan.dailyPlans.length) {
    return plan.dailyPlans;
  }
  if (Array.isArray(plan?.meals) && plan.meals.length) {
    return [
      {
        dayIndex: 0,
        dayLabel: "Today",
        dayId: "",
        isTrainingDay: false,
        workoutName: "",
        meals: plan.meals,
        totals: plan.totals || {},
      },
    ];
  }
  return [];
}

export function getMealSlotLabel(meal) {
  if (meal?.mealSlot && MEAL_SLOT_LABELS[meal.mealSlot]) {
    return MEAL_SLOT_LABELS[meal.mealSlot];
  }
  const name = String(meal?.mealName || "").toLowerCase();
  if (name.includes("breakfast") || name.includes("morning")) return "Morning";
  if (name.includes("lunch") || name.includes("afternoon")) return "Afternoon";
  if (name.includes("dinner") || name.includes("night") || name.includes("evening")) return "Night";
  if (name.includes("snack")) return "Snack";
  return meal?.mealName || "Meal";
}

export function countPlanProgress(plan) {
  const days = getPlanDays(plan);
  let total = 0;
  let completed = 0;

  for (const day of days) {
    for (const meal of day.meals || []) {
      total += 1;
      if (meal.completed) completed += 1;
    }
  }

  return { total, completed, percent: total ? Math.round((completed / total) * 100) : 0 };
}

export function countDayProgress(day) {
  const meals = day?.meals || [];
  const total = meals.length;
  const completed = meals.filter((m) => m.completed).length;
  return { total, completed, percent: total ? Math.round((completed / total) * 100) : 0 };
}

export function getPlanTypeLabel(plan) {
  if (plan?.planType === "week") return "7-day plan";
  if (plan?.planType === "days") return `${plan.durationDays || getPlanDays(plan).length}-day plan`;
  return "Daily plan";
}

export function sortMealsBySlot(meals = []) {
  const order = { morning: 0, afternoon: 1, snack: 2, evening: 3, other: 4 };
  return [...meals].sort(
    (a, b) => (order[a.mealSlot] ?? 4) - (order[b.mealSlot] ?? 4)
  );
}

export function getActiveDayIndex(plan, preferred = 0) {
  const days = getPlanDays(plan);
  if (!days.length) return 0;
  const idx = Math.min(Math.max(preferred, 0), days.length - 1);
  const dayProgress = countDayProgress(days[idx]);
  if (dayProgress.completed < dayProgress.total) return idx;

  const firstIncomplete = days.findIndex((d) => countDayProgress(d).completed < d.meals.length);
  return firstIncomplete >= 0 ? firstIncomplete : idx;
}
