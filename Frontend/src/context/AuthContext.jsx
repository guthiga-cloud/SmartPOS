import { createContext, useContext, useMemo, useState } from "react";
import { getStoredUser, clearAuthSession } from "../utils/authStorage";
import { login as authServiceLogin, logout as authServiceLogout } from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!getStoredUser());

  const login = async (usernameOrEmail, password) => {
    const data = await authServiceLogin(usernameOrEmail, password);
    const currentUser = data.user || getStoredUser();
    setUser(currentUser);
    setIsAuthenticated(true);
    return data;
  };

  const logout = async () => {
    try {
      await authServiceLogout();
    } finally {
      clearAuthSession();
      setUser(null);
      setIsAuthenticated(false);
      window.location.href = "/login";
    }
  };

  const value = useMemo(
    () => ({ user, setUser, isAuthenticated, setIsAuthenticated, login, logout }),
    [user, isAuthenticated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }

  return context;
}
