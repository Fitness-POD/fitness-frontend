export const habitApi = (client) => ({
  templates: () => client.get("/habits/templates").then((r) => r.data),
  list: (params = {}) => client.get("/habits", { params }).then((r) => r.data),
  create: (body) => client.post("/habits", body).then((r) => r.data),
  createFromTemplate: (templateName) =>
    client.post("/habits/from-template", { templateName }).then((r) => r.data),
  update: (id, body) => client.patch(`/habits/${id}`, body).then((r) => r.data),
  archive: (id) => client.post(`/habits/${id}/archive`).then((r) => r.data),
  remove: (id) => client.delete(`/habits/${id}`).then((r) => r.data),
  checkIn: (id, body = {}) =>
    client.post(`/habits/${id}/check-in`, body).then((r) => r.data),
  uncheck: (id, body = {}) =>
    client.post(`/habits/${id}/uncheck`, body).then((r) => r.data),
  today: (params = {}) =>
    client.get("/habits/today", { params }).then((r) => r.data),
  history: (id, params = {}) =>
    client.get(`/habits/${id}/history`, { params }).then((r) => r.data),
  gamification: () => client.get("/habits/gamification").then((r) => r.data),
});
