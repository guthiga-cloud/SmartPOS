import api from "../api/axios";

export const getReceipt = async (id) => {
  const response = await api.get(`sales/receipt/${id}/`);
  return response.data;
};
