// Unified Auth Session Storage Manager
// Provides instant synchronous token & user storage across sessionStorage and localStorage

export const getStoredToken = () => {
  return (
    sessionStorage.getItem("access") ||
    localStorage.getItem("access") ||
    localStorage.getItem("access_token") ||
    null
  );
};

export const getStoredRefreshToken = () => {
  return (
    sessionStorage.getItem("refresh") ||
    localStorage.getItem("refresh") ||
    localStorage.getItem("refresh_token") ||
    null
  );
};

export const getStoredUser = () => {
  const userStr =
    sessionStorage.getItem("user") ||
    sessionStorage.getItem("loggedInUser") ||
    localStorage.getItem("user") ||
    localStorage.getItem("loggedInUser");
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch (e) {
    return null;
  }
};

export const setAuthSession = (access, refresh, user) => {
  if (access) {
    sessionStorage.setItem("access", access);
    localStorage.setItem("access", access);
    localStorage.setItem("access_token", access);
  }
  if (refresh) {
    sessionStorage.setItem("refresh", refresh);
    localStorage.setItem("refresh", refresh);
    localStorage.setItem("refresh_token", refresh);
  }
  if (user) {
    const serialized = JSON.stringify(user);
    sessionStorage.setItem("user", serialized);
    sessionStorage.setItem("loggedInUser", serialized);
    localStorage.setItem("user", serialized);
    localStorage.setItem("loggedInUser", serialized);
  }
};

export const clearAuthSession = () => {
  sessionStorage.removeItem("access");
  sessionStorage.removeItem("refresh");
  sessionStorage.removeItem("user");
  sessionStorage.removeItem("loggedInUser");
  localStorage.removeItem("access");
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");
  localStorage.removeItem("loggedInUser");
};
