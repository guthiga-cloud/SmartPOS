import axios from "axios";
import { getStoredToken, getStoredRefreshToken, setAuthSession, clearAuthSession } from "../utils/authStorage";

// Pull from Netlify / Vite Environment Variables (VITE_API_URL or VITE_API_BASE_URL)
const rawUrl =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "https://backend-immanutech.onrender.com/api/";

const BASE_URL = rawUrl.endsWith("/") ? rawUrl : `${rawUrl}/`;

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// 1. In-Memory / Fast Storage Token Injection (Zero async overhead)
api.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const devFp = localStorage.getItem("device_fingerprint");
    if (devFp) {
      config.headers["X-Device-Fingerprint"] = devFp;
    }
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Silent Token Refresh (Replays failed 401 calls without logging user out)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle System Maintenance Lockout (HTTP 403 or 503 with maintenance message)
    if (
      error.response &&
      (error.response.status === 503 ||
        (error.response.status === 403 &&
          typeof error.response.data?.detail === "string" &&
          error.response.data.detail.toLowerCase().includes("maintenance"))) &&
      !originalRequest?.url?.includes("settings/")
    ) {
      clearAuthSession();
      window.location.href = "/login";
      return Promise.reject(error);
    }

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      getStoredRefreshToken() &&
      !originalRequest.url?.includes("login/") &&
      !originalRequest.url?.includes("token/refresh/")
    ) {
      originalRequest._retry = true;
      const refreshToken = getStoredRefreshToken();
      try {
        const res = await axios.post(`${BASE_URL}token/refresh/`, {
          refresh: refreshToken,
        });

        if (res.status === 200) {
          const newAccess = res.data.access;
          const newRefresh = res.data.refresh || refreshToken;
          setAuthSession(newAccess, newRefresh);
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return api(originalRequest);
        }
      } catch (refreshErr) {
        // Refresh token expired: clear storage & redirect
        clearAuthSession();
        window.location.href = "/login";
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);

export const getMediaUrl = (path) => {
  if (!path) return null;
  if (typeof path !== "string") return null;
  let cleanPath = path.trim();
  if (cleanPath.startsWith("http://")) {
    cleanPath = cleanPath.replace(/^http:\/\//i, "https://");
  }
  if (cleanPath.startsWith("https://")) {
    return cleanPath;
  }
  const backendBase = BASE_URL.replace(/\/api\/?$/, "");
  return cleanPath.startsWith("/") ? `${backendBase}${cleanPath}` : `${backendBase}/${cleanPath}`;
};

export default api;
