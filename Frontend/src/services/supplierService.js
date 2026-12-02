import api from "../api/axios";

export const getSuppliers = async (search = "") => {
  const response = await api.get(`suppliers/?search=${search}`);
  return response.data;
};

export const createSupplier = async (supplierData) => {
  const response = await api.post("suppliers/", supplierData);
  return response.data;
};

export const updateSupplier = async (id, supplierData) => {
  const response = await api.put(`suppliers/${id}/`, supplierData);
  return response.data;
};

export const deleteSupplier = async (id) => {
  const response = await api.delete(`suppliers/${id}/`);
  return response.data;
};

export const getPurchases = async () => {
  const response = await api.get("suppliers/purchases/");
  return response.data;
};

export const createPurchase = async (purchaseData) => {
  const response = await api.post("suppliers/purchases/", purchaseData);
  return response.data;
};
