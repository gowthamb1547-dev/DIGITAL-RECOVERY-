import { apiClient } from "./client";

export const fetchItems = () => apiClient.get("/items");

export const createItem = (payload) => apiClient.post("/items", payload);

export const fetchItemDetails = (id) => apiClient.get(`/items/${id}`);

export const updateItemStatus = (id, status) =>
  apiClient.put(`/items/${id}/status`, { status });

export const downloadItemQr = (id) =>
  apiClient.get(`/items/${id}/qr`, { responseType: "blob" });

