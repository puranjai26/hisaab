// The only file that calls fetch.

const TOKEN_KEY = 'hisaab_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// AuthContext sets this, so a 401 anywhere logs the user out.
let handleUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  handleUnauthorized = handler;
}

// api('/groups') or api('/groups', { method: 'POST', body: { ... } })
// Returns the response data, or null for 204.
// Throws an Error with message, status and fields.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw makeError('Cannot reach the server. Check your connection.', 0);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const isAuthForm = path === '/auth/login' || path === '/auth/register';
    if (response.status === 401 && !isAuthForm) {
      handleUnauthorized();
    }
    const message = data?.error?.message ?? 'Something went wrong. Please try again.';
    throw makeError(message, response.status, data?.error?.fields);
  }

  return data;
}

function makeError(message, status, fields = {}) {
  const error = new Error(message);
  error.status = status;
  error.fields = fields;
  return error;
}

// The server names fields like "members" or "members.1" (the second member).
// fieldMessage(error, 'members') finds either one.
export function fieldMessage(error, field) {
  const fields = error?.fields ?? {};
  const match = Object.entries(fields).find(([key]) => key === field || key.startsWith(`${field}.`));
  return match?.[1];
}
