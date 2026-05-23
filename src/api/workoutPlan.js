export const workoutPlanApi = (client) => ({
  save: (body) => client.post("/workout-plans", body).then((r) => r.data),
  myPlans: (params = {}) =>
    client.get("/workout-plans/my-plans", { params }).then((r) => r.data),
  getOne: (id) => client.get(`/workout-plans/${id}`).then((r) => r.data),
});
