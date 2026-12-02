import api from "../api/axios";

export const checkIn = async () => {
  const response = await api.post("accounts/checkin/");
  return response.data;
};

export const checkOut = async () => {
  const response = await api.post("accounts/checkout/");
  return response.data;
};

export const getAttendanceHistory = async () => {
  const response = await api.get("accounts/attendance/");
  return response.data;
};
