export const nutritionApi = (client) => ({
  lookup: (food) => client.get("/nutrition/lookup", { params: { food } }).then((r) => r.data),
  calories: (food, servingGrams = 100) =>
    client.get("/nutrition/calories", { params: { food, servingGrams } }).then((r) => r.data),
  macros: (foods) => client.post("/nutrition/macros", { foods }).then((r) => r.data),
  dailyNeeds: (body) => client.post("/nutrition/daily-needs", body).then((r) => r.data),
});
