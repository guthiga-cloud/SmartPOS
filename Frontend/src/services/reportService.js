import api from "../api/axios";
import { getStoredToken } from "../utils/authStorage";

export const getSummaryReport = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const response = await api.get(`reports/summary/?${query}`);
  return response.data;
};

export const getExportCSVUrl = (type = "sales", extraParams = {}) => {
  const baseURL = import.meta.env.VITE_API_BASE_URL || "https://backend-immanutech.onrender.com/api/";
  const token = getStoredToken();
  const query = new URLSearchParams({ type, token, ...extraParams }).toString();
  return `${baseURL}reports/export-csv/?${query}`;
};

export const exportCSVReport = async (type = "sales", extraParams = {}) => {
  const query = new URLSearchParams({ type, ...extraParams }).toString();
  const response = await api.get(`reports/export-csv/?${query}`, {
    responseType: "blob",
  });
  return response.data;
};
