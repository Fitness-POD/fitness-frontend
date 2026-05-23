export const workoutApi = (client) => ({
  listExercises: (params = {}) =>
    client.get("/workouts/exercises", { params }).then((r) => r.data),
  createExercise: (body) =>
    client.post("/workouts/exercises", body).then((r) => r.data),
  seedExercises: () =>
    client.post("/workouts/exercises/seed").then((r) => r.data),
  today: () => client.get("/workouts/today").then((r) => r.data),
  activeSession: () => client.get("/workouts/sessions/active").then((r) => r.data),
  start: (body = {}) => client.post("/workouts/sessions/start", body).then((r) => r.data),
  startFromPlan: (body) =>
    client.post("/workouts/sessions/start-from-plan", body).then((r) => r.data),
  suggestWeight: (sessionId, exerciseId) =>
    client
      .get(`/workouts/sessions/${sessionId}/suggest-weight`, { params: { exerciseId } })
      .then((r) => r.data),
  logSet: (sessionId, body) =>
    client.patch(`/workouts/sessions/${sessionId}/set`, body).then((r) => r.data),
  navigate: (sessionId, direction) =>
    client.patch(`/workouts/sessions/${sessionId}/navigate`, { direction }).then((r) => r.data),
  finish: (sessionId) =>
    client.post(`/workouts/sessions/${sessionId}/finish`).then((r) => r.data),
  logWorkout: (body) =>
    client.post("/workouts/sessions", body).then((r) => r.data),
  history: (params = {}) =>
    client.get("/workouts/sessions", { params }).then((r) => r.data),
  getOne: (id) => client.get(`/workouts/sessions/${id}`).then((r) => r.data),
  remove: (id) => client.delete(`/workouts/sessions/${id}`).then((r) => r.data),
  progressChart: (params) =>
    client.get("/workouts/progress/chart", { params }).then((r) => r.data),
  prs: (params = {}) =>
    client.get("/workouts/progress/prs", { params }).then((r) => r.data),
  muscleStats: (params = {}) =>
    client.get("/workouts/progress/muscle-stats", { params }).then((r) => r.data),
  overload: (params) =>
    client.get("/workouts/ai/overload", { params }).then((r) => r.data),
  recovery: (params = {}) =>
    client.get("/workouts/ai/recovery", { params }).then((r) => r.data),
  recommend: (body) =>
    client.post("/workouts/ai/recommend", body).then((r) => r.data),
});
