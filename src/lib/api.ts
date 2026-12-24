export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:4000' : 'https://ekam-b2b-ops.onrender.com');

export async function apiPost<T = unknown>(
  path: string,
  body?: Record<string, unknown>,
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`API ${path} failed (${res.status})`);
  }
  return (await res.json()) as T;
}
