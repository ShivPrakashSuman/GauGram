// Fetch-based API wrapper replacing the old axios one

// In the browser a relative "/api/..." is enough. On the server (RSC render,
// route handlers, prerender) fetch has no origin to resolve against, so the
// request hangs until the build times out — hence the absolute base.
function apiUrl(url: string, params?: Record<string, string | number | boolean>) {
  const path = `/api${url.startsWith('/') ? url : '/' + url}`;
  const query = params ? '?' + new URLSearchParams(params as any).toString() : '';
  if (typeof window !== 'undefined') return path + query;
  const base =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
    `http://localhost:${process.env.PORT || 3000}`;
  return new URL(path + query, base).toString();
}

// Never let one slow upstream call hold a render (or a build) open indefinitely.
const REQUEST_TIMEOUT_MS = 15_000;

function withTimeout(init: RequestInit = {}): RequestInit {
  return { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) };
}

export async function fetchApi<T>(url: string, params?: Record<string, string | number | boolean>) {
  const res = await fetch(apiUrl(url, params), withTimeout());
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return data.data as T;
}

export async function fetchPaginatedApi<T>(url: string, params?: Record<string, string | number | boolean>) {
  const res = await fetch(apiUrl(url, params), withTimeout());
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return {
    items: (data.data || []) as T[],
    pagination: (data.pagination || { total: 0, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false }) as {
      total: number; page: number; limit: number; totalPages: number; hasNext: boolean; hasPrev: boolean;
    }
  };
}

export async function postApi<T, B = unknown>(url: string, body: B) {
  const res = await fetch(apiUrl(url), withTimeout({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return data.data as T;
}

export async function putApi<T, B = unknown>(url: string, body: B) {
  const res = await fetch(apiUrl(url), withTimeout({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return data.data as T;
}

export async function patchApi<T, B = unknown>(url: string, body: B) {
  const res = await fetch(apiUrl(url), withTimeout({
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return data.data as T;
}

export async function deleteApi<T>(url: string) {
  const res = await fetch(apiUrl(url), withTimeout({ method: 'DELETE' }));
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return data.data as T;
}

// FormData must go out untouched — stringifying it would send "[object FormData]",
// and setting Content-Type by hand strips the multipart boundary the browser adds.
function buildBody(body: any, config?: { headers?: Record<string, string> }) {
  if (body === undefined) return { headers: config?.headers, body: undefined };
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const { 'Content-Type': _ct, ...rest } = config?.headers ?? {};
    return { headers: rest, body };
  }
  return {
    headers: { 'Content-Type': 'application/json', ...config?.headers },
    body: JSON.stringify(body),
  };
}

// Axios shim
export const api = {
  get: async <T>(url: string, config?: { params?: any; responseType?: string }) => {
    const res = await fetch(apiUrl(url, config?.params), withTimeout());
    
    if (config?.responseType === 'blob') {
      const blob = await res.blob();
      if (!res.ok) throw new Error('API Error');
      return { data: blob as any as T };
    }

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API Error');
    return { data };
  },
  post: async <T>(url: string, body?: any, config?: { headers?: Record<string, string> }) => {
    const res = await fetch(apiUrl(url), withTimeout({
      method: 'POST',
      ...buildBody(body, config)
    }));
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API Error');
    return { data: data as T };
  },
  put: async <T>(url: string, body?: any, config?: { headers?: Record<string, string> }) => {
    const res = await fetch(apiUrl(url), withTimeout({
      method: 'PUT',
      ...buildBody(body, config)
    }));
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API Error');
    return { data: data as T };
  },
  patch: async <T>(url: string, body?: any, config?: { headers?: Record<string, string> }) => {
    const res = await fetch(apiUrl(url), withTimeout({
      method: 'PATCH',
      ...buildBody(body, config)
    }));
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API Error');
    return { data: data as T };
  },
  delete: async <T>(url: string) => {
    const res = await fetch(apiUrl(url), withTimeout({ method: 'DELETE' }));
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'API Error');
    return { data };
  }
};
