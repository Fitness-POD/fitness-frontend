export const dietApi = (client) => ({
  myPlans: () => client.get("/diet-plans/my-plans").then((r) => r.data),
  generate: (body) => client.post("/diet-plans/generate", body).then((r) => r.data),
});
