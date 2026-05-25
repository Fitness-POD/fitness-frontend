export const userApi = (client) => ({
  me: () => client.get("/auth/me").then((r) => r.data),
  features: () => client.get("/auth/features").then((r) => r.data),
  updateProfile: (body) => client.patch("/auth/profile", body).then((r) => r.data),
});
