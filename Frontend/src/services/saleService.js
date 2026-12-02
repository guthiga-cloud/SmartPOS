import api from "../api/axios";

export const getSales = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const response = await api.get(`sales/?${query}`);
  return response.data;
};

export const getSaleById = async (id) => {
  const response = await api.get(`sales/${id}/`);
  return response.data;
};

export const createSale = async (saleData) => {
  const response = await api.post("sales/", saleData);
  return response.data;
};
