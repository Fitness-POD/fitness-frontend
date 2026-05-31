import {
  EXPERIENCE_OPTIONS,
  FOCUS_AREA_OPTIONS,
  GOAL_OPTIONS,
  WEEKDAYS,
} from "./planFlowSteps.js";

function normalizeExercise(raw) {
  if (!raw) return null;
  if (typeof raw === "string") {
    const name = raw.trim();
    return name ? { name, sets: 3, reps: 10, notes: "" } : null;
  }
  const name = String(raw.name || "").trim();
  if (!name) return null;
  return {
    name,
    sets: raw.sets != null ? Number(raw.sets) : 3,
    reps: raw.reps != null ? String(raw.reps) : "10",
    rest: raw.rest != null ? Number(raw.rest) : 90,
    notes: raw.notes || "",
    muscle: raw.muscle || "",
    equipment: raw.equipment || "",
  };
}

function labelForId(options, id) {
  return options.find((item) => item.id === id)?.title || options.find((item) => item.id === id)?.label || id;
}

export function buildPlanConfirmationSummary(draft = {}, savedPlan = null) {
  const plan = savedPlan || draft;
  const title =
    plan?.title ||
    plan?.planName ||
    draft?.planName ||
    "Your workout plan";

  const creationMode = plan?.creationMode || draft?.creationMode || "manual";
  const trainingDayIds = plan?.trainingDays || draft?.trainingDays || [];
  const recoveryDayIds = plan?.recoveryDays || draft?.recoveryDays || [];
  const daySessions = {
    ...(draft?.daySessions || {}),
    ...(plan?.daySessions || {}),
  };

  const weeklySchedule = plan?.weeklySchedule || [];
  weeklySchedule.forEach((entry) => {
    if (entry?.dayId && !daySessions[entry.dayId]) {
      daySessions[entry.dayId] = entry;
    }
  });

  const schedule = trainingDayIds.map((dayId) => {
    const dayMeta = WEEKDAYS.find((d) => d.id === dayId);
    const session = daySessions[dayId] || {};
    const exercises = (session.exercises || []).map(normalizeExercise).filter(Boolean);

    return {
      dayId,
      dayLabel: dayMeta?.label || dayId,
      dayShort: dayMeta?.short || dayId,
      workoutName: session.workoutName?.trim() || `${dayMeta?.label || dayId} workout`,
      exercises,
      exerciseCount: exercises.length,
      totalSets: exercises.reduce((sum, ex) => sum + (ex.sets || 3), 0),
    };
  });

  const totalExercises = schedule.reduce((sum, day) => sum + day.exerciseCount, 0);
  const totalSets = schedule.reduce((sum, day) => sum + day.totalSets, 0);

  const recoveryLabels = recoveryDayIds
    .map((id) => WEEKDAYS.find((d) => d.id === id)?.label)
    .filter(Boolean);

  const goals = (plan?.goals || draft?.goals || []).map((id) => labelForId(GOAL_OPTIONS, id));
  const focusAreas = (plan?.focusAreas || draft?.focusAreas || []).map((id) =>
    labelForId(FOCUS_AREA_OPTIONS, id)
  );
  const experienceId = plan?.experience || draft?.experience || "";
  const experience = experienceId ? labelForId(EXPERIENCE_OPTIONS, experienceId) : "";

  const hasAiPlan = Boolean(plan?.aiPlan || draft?.aiPlan);
  const isManual = creationMode === "manual";

  return {
    title,
    creationMode,
    isManual,
    isGuided: !isManual,
    modeLabel: isManual ? "Manual plan" : "AI personalized plan",
    trainingDaysCount: trainingDayIds.length,
    recoveryLabels,
    schedule,
    totalExercises,
    totalSets,
    goals,
    focusAreas,
    experience,
    gymAccess: plan?.gymAccess || draft?.gymAccess || "",
    preferredSplit: plan?.preferredSplit || draft?.preferredSplit || "",
    specialEvent: plan?.specialEvent || draft?.specialEvent || "",
    hasAiPlan,
    firstTrainingDayId: trainingDayIds[0] || null,
    savedPlanId: savedPlan?._id || savedPlan?.id || null,
  };
}
