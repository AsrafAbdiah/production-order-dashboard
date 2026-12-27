import { request } from './client';

export function fetchOrders({ page, limit, status }, token) {
  const query = new URLSearchParams({ page, limit });
  if (status) query.set('status', status);
  return request(`/orders?${query}`, { token });
}

export const createOrder = (order, token) =>
  request('/orders', { method: 'POST', body: order, token }).then(({ data }) => data);

export const updateOrderStatus = (id, status, token) =>
  request(`/orders/${id}`, { method: 'PATCH', body: { status }, token }).then(({ data }) => data);
