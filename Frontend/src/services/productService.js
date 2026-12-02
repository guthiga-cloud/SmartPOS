import api from "../api/axios";

export const getProducts = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  const response = await api.get(`products/?${query}`);
  return response.data;
};

export const createProduct = async (productData) => {
  const response = await api.post("products/", productData);
  return response.data;
};

export const updateProduct = async (id, productData) => {
  const response = await api.put(`products/${id}/`, productData);
  return response.data;
};

export const deleteProduct = async (id) => {
  const response = await api.delete(`products/${id}/`);
  return response.data;
};

export const getCategories = async () => {
  const response = await api.get("products/categories/");
  return response.data;
};

export const createCategory = async (categoryData) => {
  const response = await api.post("products/categories/", categoryData);
  return response.data;
};

export const updateCategory = async (id, categoryData) => {
  const response = await api.put(`products/categories/${id}/`, categoryData);
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`products/categories/${id}/`);
  return response.data;
};

export const stockIn = async (data) => {
  const response = await api.post("products/stock-in/", data);
  return response.data;
};

export const lookupBarcode = async (barcode) => {
  const response = await api.get(`products/barcode/${barcode}/`);
  return response.data;
};
