import api from "../api/axios";

export const getAuditLogs = async (search = "") => {
  const response = await api.get(`audit/?search=${search}`);
  return response.data;
};
