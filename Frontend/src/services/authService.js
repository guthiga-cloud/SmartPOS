import api from "../api/axios";
import { setAuthSession, clearAuthSession } from "../utils/authStorage";
import { getDeviceFingerprint } from "../utils/deviceFingerprint";

export const login = async (usernameOrEmail, password) => {
  const response = await api.post("login/", {
    username: usernameOrEmail,
    password: password,
  });
  if (response.data.access) {
    setAuthSession(response.data.access, response.data.refresh, response.data.user);
  }
  return response.data;
};

export const registerEmployee = async (employeeData) => {
  let fp = employeeData.device_fingerprint;
  if (!fp) {
    try {
      fp = await getDeviceFingerprint();
    } catch (e) {}
  }
  const payload = { ...employeeData, device_fingerprint: fp || "" };
  const response = await api.post("accounts/register/", payload);
  return response.data;
};

export const checkRegistrationEligibility = async (deviceFingerprint) => {
  const response = await api.post("accounts/registration-eligibility/", {
    device_fingerprint: deviceFingerprint,
  });
  return response.data;
};

export const getAdminSecurityLogs = async (params = {}) => {
  const response = await api.get("accounts/admin/security-logs/", { params });
  return response.data;
};

export const logout = async () => {
  try {
    await api.post("accounts/logout/");
  } catch (e) {
    console.error("Logout check-out notice", e);
  } finally {
    clearAuthSession();
  }
};

export const getProfile = async () => {
  const response = await api.get("accounts/profile/");
  return response.data;
};

export const updateProfile = async (profileData) => {
  const response = await api.put("accounts/profile/", profileData);
  return response.data;
};

export const changePassword = async (passwords) => {
  const response = await api.post("accounts/change-password/", passwords);
  return response.data;
};

export const getUsers = async (search = "") => {
  const response = await api.get(`accounts/users/?search=${search}`);
  return response.data;
};

export const approveUser = async (id) => {
  const response = await api.post(`accounts/users/${id}/approve/`);
  return response.data;
};

export const rejectUser = async (id) => {
  const response = await api.post(`accounts/users/${id}/reject/`);
  return response.data;
};

export const disableUser = async (id) => {
  const response = await api.post(`accounts/users/${id}/disable/`);
  return response.data;
};

export const suspendUser = async (id) => {
  const response = await api.post(`accounts/users/${id}/suspend/`);
  return response.data;
};

export const enableUser = async (id) => {
  const response = await api.post(`accounts/users/${id}/approve/`);
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await api.delete(`accounts/users/${id}/`);
  return response.data;
};

export const emergencyLockdown = async () => {
  const response = await api.post("accounts/users/emergency_lockdown/");
  return response.data;
};
