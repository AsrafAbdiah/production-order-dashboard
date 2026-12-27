import { request } from './client';

export const login = (credentials) =>
  request('/auth/login', { method: 'POST', body: credentials }).then(({ data }) => data);
