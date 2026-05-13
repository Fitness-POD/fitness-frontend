export const orderApi = (client) => ({
  searchRestaurants: (params = {}) =>
    client.get("/orders/restaurants", { params }).then((r) => r.data),
  menu: (restaurantId) =>
    client.get(`/orders/restaurants/${restaurantId}/menu`).then((r) => r.data),
  place: (body) => client.post("/orders/place", body).then((r) => r.data),
  myOrders: () => client.get("/orders/my-orders").then((r) => r.data),
  track: (orderId) => client.get(`/orders/track/${orderId}`).then((r) => r.data),
  mapMeal: (mealName) =>
    client.get("/orders/map-meal", { params: { mealName } }).then((r) => r.data),
});
