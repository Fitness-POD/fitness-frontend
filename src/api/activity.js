export const activityApi = (client) => ({
  today: () => client.get("/activity/today").then((r) => r.data),
  range: (params) => client.get("/activity/range", { params }).then((r) => r.data),
  week: (params = {}) =>
    client.get("/activity/summary/week", { params }).then((r) => r.data),
  day: (date) => client.get(`/activity/${date}`).then((r) => r.data),
  updateMetrics: (body) => client.post("/activity/metrics", body).then((r) => r.data),
  logHeartRate: (body) => client.post("/activity/heart-rate", body).then((r) => r.data),
  logWater: (body) => client.post("/activity/water", body).then((r) => r.data),
  logSleep: (body) => client.post("/activity/sleep", body).then((r) => r.data),
  logMood: (body) => client.post("/activity/mood", body).then((r) => r.data),
  syncGoogleFit: (body) =>
    client.post("/activity/sync/google-fit", body).then((r) => r.data),
  syncAppleHealth: (body) =>
    client.post("/activity/sync/apple-health", body).then((r) => r.data),
  syncSmartwatch: (body) =>
    client.post("/activity/sync/smartwatch", body).then((r) => r.data),
});
