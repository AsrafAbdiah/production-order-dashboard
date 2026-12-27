const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

/** A failed request. `status` is 0 when the server could not be reached. */
export class ApiError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  /** Validation messages by field name, for showing beside each input. */
  get fieldErrors() {
    return Object.fromEntries(this.details.map(({ field, message }) => [field, message]));
  }
}

/** Sends a JSON request and returns the parsed body, or throws an ApiError. */
export async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'The server cannot be reached. Check your connection and try again.');
  }

  // A proxy or host may answer with an HTML error page instead of JSON.
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) {
    const { message, details } = payload?.error ?? {};
    throw new ApiError(
      response.status,
      message ?? 'The server had a problem. Try again in a moment.',
      details,
    );
  }
  return payload;
}
