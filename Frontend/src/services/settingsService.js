import api from "../api/axios";

export const getStoreSettings = async () => {
  const response = await api.get("settings/");
  return response.data;
};

export const updateStoreSettings = async (settingsData) => {
  const response = await api.put("settings/", settingsData);
  return response.data;
};

export const purgeSystemData = async (purgeParams = {}) => {
  const response = await api.post("settings/system-reset/", purgeParams);
  return response.data;
};
