import { apiClient } from "./client";

export const fetchPublicItem = (token) =>
  apiClient.get(`/items/qr/${token}/public`);

export const sendPublicMessage = (token, payload) =>
  apiClient.post(`/public/items/${token}/message`, payload);

