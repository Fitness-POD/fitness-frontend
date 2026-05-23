import { WEEKDAYS } from "./planFlowSteps.js";

const DAY_ID_TO_LABEL = Object.fromEntries(WEEKDAYS.map((d) => [d.id, d.label]));

function normalizeExercise(raw) {
  if (!raw) return null;
  if (typeof raw === "string") {
    const name = raw.trim();
    return name ? { name, sets: null, reps: "", notes: "" } : null;
  }
  const name = String(raw.name || "").trim();
  if (!name) return null;
  return {
    name,
    sets: raw.sets != null ? Number(raw.sets) : null,
    reps: raw.reps != null ? String(raw.reps) : "",
    notes: raw.notes || "",
  };
}

export function parseExerciseLine(line) {
  const cleaned = line.replace(/\*\*/g, "").trim();
  if (!cleaned) return null;

  const setsRepsMatch = cleaned.match(/^(.+?)[\s:–—-]+(\d+)\s*[x×]\s*(\d+)\s*$/i);
  if (setsRepsMatch) {
    return {
      name: setsRepsMatch[1].trim(),
      sets: Number(setsRepsMatch[2]),
      reps: setsRepsMatch[3],
      notes: "",
    };
  }

  const setsOfMatch = cleaned.match(/^(.+?)[\s:–—-]+(\d+)\s*sets?\s*(?:of|@)\s*(\d+[-–]?\d*)\s*reps?/i);
  if (setsOfMatch) {
    return {
      name: setsOfMatch[1].trim(),
      sets: Number(setsOfMatch[2]),
      reps: setsOfMatch[3],
      notes: "",
    };
  }

  const colonMatch = cleaned.match(/^(.+?):\s*(.+)$/);
  if (colonMatch) {
    const detail = colonMatch[2].trim();
    const innerSets = detail.match(/(\d+)\s*[x×]\s*(\d+)/i);
    return {
      name: colonMatch[1].trim(),
      sets: innerSets ? Number(innerSets[1]) : null,
      reps: innerSets ? innerSets[2] : detail,
      notes: "",
    };
  }

  return { name: cleaned, sets: null, reps: "", notes: "" };
}

export function parseExercisesFromDayText(text) {
  if (!text) return [];

  const exercises = [];
  const lines = text.split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/^#{1,3}\s/.test(trimmed)) continue;
    if (/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(trimmed)) continue;

    const bullet =
      trimmed.match(/^[-*•]\s+(.+)$/) ||
      trimmed.match(/^\d+\.\s+(.+)$/) ||
      trimmed.match(/^[A-Za-z][\w\s/&-]+:\s*.+$/);

    if (!bullet) continue;

    const parsed = parseExerciseLine(bullet[1] || trimmed);
    if (parsed?.name) exercises.push(parsed);
  }

  return exercises;
}

export function extractDaySectionFromAiPlan(aiPlan, dayId) {
  if (!aiPlan || !dayId) return "";

  const label = DAY_ID_TO_LABEL[dayId];
  const short = WEEKDAYS.find((d) => d.id === dayId)?.short || label?.slice(0, 3);
  if (!label) return "";

  const headerRegex = new RegExp(
    `(?:^|\\n)(?:#{1,3}\\s*)?(?:\\*\\*)?\\s*(${label}|${short})(?:\\s*[-–—:|]|\\*\\*)?[^\\n]*`,
    "gi"
  );

  const matches = [...aiPlan.matchAll(headerRegex)];
  if (!matches.length) return "";

  const target = matches.find((m) => {
    const token = m[1].toLowerCase();
    return token === label.toLowerCase() || token === short.toLowerCase();
  });

  if (!target) return "";

  const start = target.index;
  const nextHeader = matches.find((m) => m.index > start);
  const end = nextHeader ? nextHeader.index : aiPlan.length;

  return aiPlan.slice(start, end).trim();
}

export function extractWorkoutNameFromSection(section, fallback = "Training session") {
  if (!section) return fallback;
  const firstLine = section.split("\n").find((l) => l.trim())?.trim() || "";
  const header = firstLine
    .replace(/^#{1,3}\s*/, "")
    .replace(/\*\*/g, "")
    .replace(/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s*[-–—:]\s*/i, "")
    .trim();
  return header || fallback;
}

export function resolveWorkoutDayFromPlan(plan, dayId, scheduledDate) {
  const dayLabel = DAY_ID_TO_LABEL[dayId] || dayId;
  const isTraining = (plan?.trainingDays || []).includes(dayId);

  const schedule =
    plan?.weeklySchedule?.find((item) => item.dayId === dayId) ||
    plan?.daySessions?.[dayId];

  let workoutName = schedule?.workoutName || "";
  let exercises = Array.isArray(schedule?.exercises)
    ? schedule.exercises.map(normalizeExercise).filter(Boolean)
    : [];

  let aiDaySection = "";

  if (!exercises.length && plan?.aiPlan) {
    aiDaySection = extractDaySectionFromAiPlan(plan.aiPlan, dayId);
    exercises = parseExercisesFromDayText(aiDaySection);
    if (!workoutName && aiDaySection) {
      workoutName = extractWorkoutNameFromSection(aiDaySection, `${dayLabel} workout`);
    }
  }

  const dateObj = scheduledDate ? new Date(scheduledDate) : null;

  return {
    dayId,
    dayLabel,
    isTraining,
    workoutName: workoutName || plan?.title || `${dayLabel} workout`,
    exercises,
    aiDaySection,
    formattedDate: dateObj
      ? dateObj.toLocaleDateString(undefined, {
          weekday: "long",
          day: "numeric",
          month: "long",
        })
      : "",
    planTitle: plan?.title || plan?.planName || "Workout plan",
    creationMode: plan?.creationMode,
    goals: plan?.goals || [],
    focusAreas: plan?.focusAreas || [],
    experience: plan?.experience || "",
    exerciseCount: exercises.length,
    estimatedSets: exercises.reduce((sum, ex) => sum + (ex.sets || 3), 0),
    showFullAiPlan: !exercises.length && Boolean(plan?.aiPlan),
    fullAiPlan: plan?.aiPlan || "",
  };
}
