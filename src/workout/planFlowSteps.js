export const PLAN_CREATION_METHODS = [
  {
    id: "guided",
    title: "Answer Few Questions",
    description:
      "Answer a few questions to get your personalized plan. Do this if you are looking for a new plan.",
    icon: "clipboard",
  },
  {
    id: "manual",
    title: "Create Manually",
    description:
      "Create a workout from scratch manually. Do this if you already have a plan.",
    icon: "grid",
  },
];

export const EXPERIENCE_OPTIONS = [
  {
    id: "fresh-start",
    title: "Fresh Start",
    description: "Just getting started and need guidance.",
    badge: "0 YEARS",
  },
  {
    id: "beginner",
    title: "Beginner",
    description: "Still learning the basics.",
    badge: "0-1 YEARS",
  },
  {
    id: "intermediate",
    title: "Intermediate",
    description: "Building strength and consistency.",
    badge: "1-3 YEARS",
  },
  {
    id: "advanced",
    title: "Advanced",
    description: "Refining technique and progressing.",
    badge: "3+ YEARS",
  },
];

export const WEEKDAYS = [
  { id: "mon", label: "Monday", short: "Mon" },
  { id: "tue", label: "Tuesday", short: "Tue" },
  { id: "wed", label: "Wednesday", short: "Wed" },
  { id: "thu", label: "Thursday", short: "Thu" },
  { id: "fri", label: "Friday", short: "Fri" },
  { id: "sat", label: "Saturday", short: "Sat" },
  { id: "sun", label: "Sunday", short: "Sun" },
];

export const GYM_ACCESS_OPTIONS = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
];

export const FOCUS_AREA_OPTIONS = [
  {
    id: "full-body",
    label: "Full Body",
    image:
      "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "shoulders",
    label: "Shoulders",
    image:
      "https://images.unsplash.com/photo-1583454110551-21f2fff2e1b7?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "arms",
    label: "Arms",
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "back",
    label: "Back",
    image:
      "https://images.unsplash.com/photo-1605296867304-46d5465a13f1?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "chest",
    label: "Chest",
    image:
      "https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "abs",
    label: "Abs",
    image:
      "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "glutes",
    label: "Glutes",
    image:
      "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "legs",
    label: "Legs",
    image:
      "https://images.unsplash.com/photo-1434682881908-b16d05ecd63f?auto=format&fit=crop&w=400&q=80",
  },
];

export const SPLIT_OPTIONS = [
  { id: "recommend", label: "Recommend for me" },
  { id: "push-pull-lower", label: "Push/Pull/Lower Split" },
  { id: "upper-lower", label: "Upper Body/Lower Body Split" },
];

export const GUIDED_FLOW_SCREENS = [
  "experience",
  "goals",
  "event",
  "guided-days",
  "guided-gym",
  "guided-focus",
  "guided-split",
  "guided-health",
];

export function guidedFlowProgress(screen) {
  const index = GUIDED_FLOW_SCREENS.indexOf(screen);
  if (index < 0) return 0;
  return 18 + Math.round((index / (GUIDED_FLOW_SCREENS.length - 1)) * 78);
}

export const GOAL_OPTIONS = [
  {
    id: "hypertrophy",
    title: "Build Muscle (Hypertrophy)",
    description: "Maximize muscle gains and definition with optimal weights and rep range.",
    icon: "target",
  },
  {
    id: "strength",
    title: "Boost Strength",
    description: "Boost strength with heavy weights and low reps to maximize power.",
    icon: "zap",
  },
  {
    id: "fat-loss",
    title: "Lose Fat",
    description: "Maintain muscle with moderate weights, higher reps, and short rests for fat loss.",
    icon: "flame",
  },
  {
    id: "cardio",
    title: "Improve Cardio",
    description: "Build endurance and cardiovascular fitness through varied cardio training.",
    icon: "heart",
  },
];

/** Structured snapshot of every Answer Few Questions step — sent to FitBuddy AI. */
export function buildGuidedPlanContext(form) {
  const experience = EXPERIENCE_OPTIONS.find((o) => o.id === form.experience);
  const goals = GOAL_OPTIONS.filter((g) => (form.goals || []).includes(g.id));
  const trainingDays = WEEKDAYS.filter((d) => (form.trainingDays || []).includes(d.id));
  const focusAreas = FOCUS_AREA_OPTIONS.filter((f) => (form.focusAreas || []).includes(f.id));
  const split = SPLIT_OPTIONS.find((s) => s.id === form.preferredSplit);
  const gym = GYM_ACCESS_OPTIONS.find((g) => g.id === form.gymAccess);
  const specialEvent = String(form.specialEvent || "").trim();
  const healthConcerns = String(form.healthConcerns || "").trim();

  return {
    flow: "guided_workout_plan",
    experience: experience
      ? {
          id: experience.id,
          title: experience.title,
          description: experience.description,
          experienceRange: experience.badge,
        }
      : null,
    goals: goals.map((g) => ({
      id: g.id,
      title: g.title,
      description: g.description,
    })),
    specialEvent: specialEvent || null,
    trainingDays: trainingDays.map((d) => ({ id: d.id, label: d.label })),
    gymAccess: gym ? { id: gym.id, label: gym.label } : null,
    focusAreas: focusAreas.map((f) => ({ id: f.id, label: f.label })),
    preferredSplit: split ? { id: split.id, label: split.label } : null,
    healthConcerns: healthConcerns || null,
  };
}

export function buildGuidedPlanPrompt(form, context = buildGuidedPlanContext(form)) {
  const goalLines =
    context.goals.length > 0
      ? context.goals.map((g) => `- ${g.title}: ${g.description}`).join("\n")
      : "- Not specified";

  const trainingDayLine =
    context.trainingDays.length > 0
      ? context.trainingDays.map((d) => d.label).join(", ")
      : "Not specified";

  const focusLine =
    context.focusAreas.length > 0
      ? context.focusAreas.map((f) => f.label).join(", ")
      : "Not specified";

  return [
    "Create a personalized workout plan using ONLY the questionnaire answers below.",
    "Do not ignore any field. If gym access is No, prefer home/bodyweight options where needed.",
    "",
    "=== QUESTIONNAIRE ANSWERS ===",
    "",
    "1) Strength training experience:",
    context.experience
      ? `${context.experience.title} — ${context.experience.description} (${context.experience.experienceRange})`
      : "Not specified",
    "",
    "2) Fitness goals (selected):",
    goalLines,
    "",
    "3) Special event / competition:",
    context.specialEvent || "None — general training only",
    "",
    "4) Training days per week:",
    trainingDayLine,
    "",
    "5) Gym access:",
    context.gymAccess?.label || "Not specified",
    "",
    "6) Muscle / focus areas:",
    focusLine,
    "",
    "7) Preferred training split:",
    context.preferredSplit?.label || "Not specified",
    "",
    "8) Health concerns & limitations:",
    context.healthConcerns || "None reported",
    "",
    "=== OUTPUT REQUESTED ===",
    "- Weekly schedule on the training days listed above",
    "- Exercises, sets, reps, and rest for each session",
    "- How the split and focus areas are organized",
    "- Progression and recovery notes",
    "Keep it practical and ready to follow.",
  ].join("\n");
}
