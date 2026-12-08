export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = 'API_ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  token?: string;
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export async function apiRequest<T = any>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method, token, body, signal, headers = {} } = options;
  const resolvedMethod = method ?? (body !== undefined ? 'POST' : 'GET');
  const response = await fetch(path, {
    method: resolvedMethod,
    signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let parsed: any = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      parsed?.error?.message || `Permintaan gagal (${response.status})`,
      response.status,
      parsed?.error?.code || 'REQUEST_FAILED',
    );
  }

  return (parsed && 'data' in parsed ? parsed.data : parsed) as T;
}

export function schoolApiPath(schoolId: string, subPath: string): string {
  const clean = subPath.startsWith('/') ? subPath.slice(1) : subPath;
  return `/api/v1/schools/${encodeURIComponent(schoolId)}/${clean}`;
}

export async function schoolRequest<T = any>(
  token: string,
  schoolId: string,
  subPath: string,
  options: Omit<ApiRequestOptions, 'token'> = {},
): Promise<T> {
  return apiRequest<T>(schoolApiPath(schoolId, subPath), { ...options, token });
}
