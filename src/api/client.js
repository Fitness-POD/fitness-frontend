import axios from "axios";

export const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL || "http://localhost:8000";

const readStoredToken = () => {
  try {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("token") || "";
  } catch {
    return "";
  }
};

const normalizeToken = (rawToken) => {
  const token = String(rawToken || "").trim();
  if (!token) return "";
  return token.replace(/^Bearer\s+/i, "").trim();
};

export const createApiClient = (getToken) => {
  const instance = axios.create({
    baseURL: `${API_BASE_URL}/api`,
    timeout: 30000,
  });

  instance.interceptors.request.use((config) => {
    const tokenFromArg = typeof getToken === "function" ? getToken() : getToken;
    const resolvedToken = normalizeToken(tokenFromArg) || normalizeToken(readStoredToken());
    if (resolvedToken) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${resolvedToken}`;
    }
    return config;
  });

  return instance;
};
