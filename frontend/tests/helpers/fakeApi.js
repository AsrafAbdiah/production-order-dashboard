import { vi } from 'vitest';

export const makeOrder = (overrides = {}) => ({
  id: 1,
  productName: 'Steel Bracket',
  quantity: 5000,
  status: 'Pending',
  dueDate: '2099-01-31',
  createdAt: '2026-12-28T01:00:00.000Z',
  updatedAt: '2026-12-28T01:00:00.000Z',
  priorityScore: 40,
  nextStatuses: ['In Progress'],
  ...overrides,
});

export const makePage = (orders, meta = {}) => ({
  data: orders,
  meta: {
    page: 1,
    limit: 10,
    total: orders.length,
    totalPages: 1,
    statusCounts: { Pending: orders.length, 'In Progress': 0, Completed: 0 },
    ...meta,
  },
});

export const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });

export const replyError = (status, message, details) =>
  reply({ error: { code: 'ERROR', message, details } }, status);

export const SUMMARY = { openOrders: 3, lateOrders: 1, dueSoonOrders: 2, openUnits: 15000 };

/**
 * Replaces fetch, so tests cover the real stores and API client. The handler gets
 * each request as { method, path, body, headers } and returns a Response.
 * The summary is answered separately, since every change reloads it with the list.
 */
export function fakeApi(handler, { summary = () => SUMMARY } = {}) {
  const requests = [];
  vi.stubGlobal('fetch', async (url, { method, headers, body }) => {
    const { pathname, search } = new URL(url);
    const request = {
      method,
      path: pathname.replace('/api', '') + search,
      headers,
      body: body && JSON.parse(body),
    };
    if (request.path === '/orders/summary') return reply({ data: summary() });
    requests.push(request);
    return handler(request);
  });
  return requests;
}

export function logInAs(username) {
  sessionStorage.setItem(
    'production-orders.session',
    JSON.stringify({ token: 'test-token', user: { username } }),
  );
}
