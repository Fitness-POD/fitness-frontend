export const fitnessTalkApi = (client) => ({
  ask: (body) => client.post("/fitness-talk/ask", body).then((r) => r.data),
});
