import api from "../api/axios";

export const getExpenses = async (search = "") => {
  const response = await api.get(`expenses/?search=${search}`);
  return response.data;
};

export const createExpense = async (expenseData) => {
  const response = await api.post("expenses/", expenseData);
  return response.data;
};

export const deleteExpense = async (id) => {
  const response = await api.delete(`expenses/${id}/`);
  return response.data;
};
