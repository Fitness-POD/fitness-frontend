export const dietApi = (client) => ({
  myPlans: () => client.get("/diet-plans/my-plans").then((r) => r.data),
  getOne: (id) => client.get(`/diet-plans/${id}`).then((r) => r.data),
  generate: (body) => client.post("/diet-plans/generate", body).then((r) => r.data),
  toggleMeal: (id, body) =>
    client.patch(`/diet-plans/${id}/meals/complete`, body).then((r) => r.data),
});
