/**
 * Centralized API helper for all fetch calls.
 *
 * Every request includes `Content-Type: application/json` by default.
 * 401 responses are caught so callers can redirect / clear session.
 */

const API_BASE = '';

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}

export async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    // Session expired or unauthenticated
    if (response.status === 401) {
      return { data: null, error: 'Session expired' };
    }

    const data = await response.json();

    if (!response.ok) {
      // API routes return either `{ message }` or `{ error }`
      const msg = data.message || data.error || 'Request failed';
      return { data: null, error: msg };
    }

    return { data, error: null };
  } catch {
    return { data: null, error: 'Network error' };
  }
}
