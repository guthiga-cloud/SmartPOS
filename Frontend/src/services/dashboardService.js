import api from "../api/axios";

export const getDashboard = async () => {
  const response = await api.get("dashboard/");
  return response.data;
};

export const getDashboardData = getDashboard;
