import { WEEKDAYS } from "./planFlowSteps.js";

const JS_TO_DAY_ID = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const DAY_ID_TO_LABEL = Object.fromEntries(WEEKDAYS.map((d) => [d.id, d.label]));

export function dayIdFromDate(date) {
  return JS_TO_DAY_ID[date.getDay()];
}

export function getWeekStrip(anchor = new Date()) {
  const day = anchor.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(anchor.getDate() + mondayOffset);

  const todayKey = formatDateKey(new Date());

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const dayId = dayIdFromDate(date);
    const weekday = WEEKDAYS.find((d) => d.id === dayId);

    return {
      date,
      dayId,
      dayNum: date.getDate(),
      short: weekday?.short || dayId,
      label: weekday?.label || dayId,
      isToday: formatDateKey(date) === todayKey,
    };
  });
}

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatLongDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function parseSessionPlanDayId(session) {
  if (session?.planDayId) return session.planDayId;
  if (!session?.notes) return null;
  try {
    const parsed = JSON.parse(session.notes);
    return parsed.dayId || null;
  } catch {
    return null;
  }
}

export function getPlanCompletionSlotKey(dayId, date) {
  if (!dayId || !date) return "";
  return `${dayId}:${formatDateKey(date)}`;
}

/** Set of "dayId:YYYY-MM-DD" slots already completed. */
export function getCompletedPlanSlots(completedSessions = []) {
  const slots = new Set();
  for (const session of completedSessions) {
    if (session.status !== "completed") continue;
    const dayId = parseSessionPlanDayId(session);
    if (!dayId) continue;
    const date = session.performedAt || session.createdAt;
    if (!date) continue;
    slots.add(getPlanCompletionSlotKey(dayId, new Date(date)));
  }
  return slots;
}

export function findCompletedSessionForSlot(completedSessions, dayId, date) {
  const key = getPlanCompletionSlotKey(dayId, date);
  if (!key) return null;

  return (
    completedSessions.find((session) => {
      if (session.status !== "completed") return false;
      const sessionDayId = parseSessionPlanDayId(session);
      if (sessionDayId !== dayId) return false;
      const performed = session.performedAt || session.createdAt;
      return getPlanCompletionSlotKey(dayId, new Date(performed)) === key;
    }) || null
  );
}

export function getNextTrainingSession(plan, fromDate = new Date(), completedSlots = new Set()) {
  if (!plan?.trainingDays?.length) return null;

  const trainingSet = new Set(plan.trainingDays);
  const start = new Date(fromDate);
  start.setHours(12, 0, 0, 0);

  for (let offset = 0; offset < 14; offset += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + offset);
    const dayId = dayIdFromDate(date);

    if (!trainingSet.has(dayId)) continue;

    const slotKey = getPlanCompletionSlotKey(dayId, date);
    if (completedSlots.has(slotKey)) continue;

    const schedule =
      plan.weeklySchedule?.find((item) => item.dayId === dayId) ||
      plan.daySessions?.[dayId];

    const workoutName = schedule?.workoutName || "";
    const exercises = Array.isArray(schedule?.exercises)
      ? schedule.exercises.map((ex) => (typeof ex === "string" ? { name: ex } : ex))
      : [];

    return {
      date,
      dayId,
      dayLabel: DAY_ID_TO_LABEL[dayId] || dayId,
      workoutName,
      exercises,
      formattedDate: formatLongDate(date),
    };
  }

  return null;
}

export function getSessionForDay(plan, dayId) {
  if (!plan || !dayId) return null;
  const schedule =
    plan.weeklySchedule?.find((item) => item.dayId === dayId) ||
    plan.daySessions?.[dayId];

  if (!schedule) return null;

  return {
    dayId,
    dayLabel: DAY_ID_TO_LABEL[dayId] || dayId,
    workoutName: schedule.workoutName || "",
    exercises: Array.isArray(schedule.exercises)
      ? schedule.exercises.map((ex) => (typeof ex === "string" ? { name: ex } : ex))
      : [],
  };
}
