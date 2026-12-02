import api from "../api/axios";

export const getStockInHistory = async () => {
  const response = await api.get("inventory/stock-in/");
  return response.data;
};

export const recordStockIn = async (stockInData) => {
  const response = await api.post("inventory/stock-in/", stockInData);
  return response.data;
};

export const getStockMovements = async (search = "", movementType = "") => {
  let url = `inventory/movements/?search=${encodeURIComponent(search)}`;
  if (movementType) {
    url += `&movement_type=${encodeURIComponent(movementType)}`;
  }
  const response = await api.get(url);
  return response.data;
};

export const adjustStock = async (adjustmentData) => {
  const response = await api.post("inventory/adjust/", adjustmentData);
  return response.data;
};

export const updateStockIn = async (id, stockInData) => {
  const response = await api.put(`inventory/stock-in/${id}/`, stockInData);
  return response.data;
};

export const deleteStockIn = async (id) => {
  const response = await api.delete(`inventory/stock-in/${id}/`);
  return response.data;
};

export const purgeSystemData = async (purgePayload) => {
  const response = await api.post("audit/purge-data/", purgePayload);
  return response.data;
};
