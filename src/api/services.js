export const servicesApi = (client) => ({
  // ── Trainers ──────────────────────────────────────────────────────────
  categories: () =>
    client.get("/services/trainers/categories").then((r) => r.data),
  seed: (force = false) =>
    client.post(`/services/trainers/seed${force ? "?force=true" : ""}`).then((r) => r.data),
  listTrainers: (params = {}) =>
    client.get("/services/trainers", { params }).then((r) => r.data),
  getTrainer: (id) =>
    client.get(`/services/trainers/${id}`).then((r) => r.data),
  listReviews: (id, params = {}) =>
    client.get(`/services/trainers/${id}/reviews`, { params }).then((r) => r.data),
  book: (id, body) =>
    client.post(`/services/trainers/${id}/bookings`, body).then((r) => r.data),
  myBookings: (params = {}) =>
    client.get("/services/bookings/my", { params }).then((r) => r.data),
  cancelBooking: (bookingId) =>
    client.post(`/services/bookings/${bookingId}/cancel`).then((r) => r.data),
  addReview: (id, body) =>
    client.post(`/services/trainers/${id}/reviews`, body).then((r) => r.data),

  // ── Physiotherapists ─────────────────────────────────────────────────
  physioMeta: () =>
    client.get("/services/physios/meta").then((r) => r.data),
  seedPhysios: (force = false) =>
    client.post(`/services/physios/seed${force ? "?force=true" : ""}`).then((r) => r.data),
  listPhysios: (params = {}) =>
    client.get("/services/physios", { params }).then((r) => r.data),
  getPhysio: (id) =>
    client.get(`/services/physios/${id}`).then((r) => r.data),
  listPhysioReviews: (id, params = {}) =>
    client.get(`/services/physios/${id}/reviews`, { params }).then((r) => r.data),
  bookPhysio: (id, body) =>
    client.post(`/services/physios/${id}/bookings`, body).then((r) => r.data),
  myPhysioBookings: (params = {}) =>
    client.get("/services/physio-bookings/my", { params }).then((r) => r.data),
  cancelPhysioBooking: (bookingId) =>
    client.post(`/services/physio-bookings/${bookingId}/cancel`).then((r) => r.data),
  addPhysioReview: (id, body) =>
    client.post(`/services/physios/${id}/reviews`, body).then((r) => r.data),

  // ── Yoga & Meditation ────────────────────────────────────────────────
  yogaMeta: () =>
    client.get("/services/yoga/meta").then((r) => r.data),
  seedYoga: (force = false) =>
    client.post(`/services/yoga/seed${force ? "?force=true" : ""}`).then((r) => r.data),
  listYogaClasses: (params = {}) =>
    client.get("/services/yoga/classes", { params }).then((r) => r.data),
  getYogaClass: (id) =>
    client.get(`/services/yoga/classes/${id}`).then((r) => r.data),
  enrollYogaClass: (id, body = {}) =>
    client.post(`/services/yoga/classes/${id}/enroll`, body).then((r) => r.data),
  myYogaEnrollments: (params = {}) =>
    client.get("/services/yoga/enrollments/my", { params }).then((r) => r.data),
  cancelYogaEnrollment: (enrollmentId) =>
    client.post(`/services/yoga/enrollments/${enrollmentId}/cancel`).then((r) => r.data),
  subscribeYoga: (body) =>
    client.post("/services/yoga/subscriptions", body).then((r) => r.data),
  myYogaSubscription: () =>
    client.get("/services/yoga/subscriptions/my").then((r) => r.data),
  cancelYogaSubscription: () =>
    client.post("/services/yoga/subscriptions/cancel").then((r) => r.data),
});
