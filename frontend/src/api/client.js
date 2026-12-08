const BASE_URL = import.meta.env.VITE_API_URL;

// Small fetch wrapper: adds the token, sends JSON, and throws on non-2xx responses
export async function apiFetch(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    const error = new Error(json.errors?.join(', ') || json.message || 'Request failed');
    error.status = res.status;
    throw error;
  }
  return json;
}
