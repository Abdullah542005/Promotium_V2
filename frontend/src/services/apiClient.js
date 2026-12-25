import { APP_CONFIG } from '../config/constants';
import { getSafeErrorMessage } from '../utils/security';

let accessTokenProvider = async () => null;
let unauthorizedHandler = () => {};

/**
 * Plug Privy's getAccessToken() in here once live auth is mounted.
 * Avoids storing raw JWTs in localStorage.
 */
export function setAccessTokenProvider(fn) {
  accessTokenProvider = typeof fn === 'function' ? fn : async () => null;
}

/**
 * Plug Redux logout / redirect logic in here for 401 expiry responses.
 */
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : () => {};
}

export class ApiError extends Error {
  constructor({ status = 0, code = 'UNKNOWN_ERROR', userMessage, retryable = false, details = null }) {
    super(userMessage);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.userMessage = userMessage;
    this.retryable = retryable;
    this.details = details;
  }
}

function buildUrl(path, query) {
  const rel = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${APP_CONFIG.apiBaseUrl}${rel}`);
  if (query && typeof query === 'object') {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

async function parseBody(response) {
  if (response.status === 204) return null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  const text = await response.text();
  return text ? { message: text } : null;
}

async function request(method, path, { query, body, headers = {}, auth = true, timeoutMs } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || APP_CONFIG.requestTimeoutMs);

  try {
    const reqHeaders = { Accept: 'application/json', ...headers };

    if (auth) {
      const token = await accessTokenProvider();
      if (token) reqHeaders.Authorization = `Bearer ${token}`;
    }

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    if (body !== undefined && !isFormData && !reqHeaders['Content-Type']) {
      reqHeaders['Content-Type'] = 'application/json';
    }

    const response = await fetch(buildUrl(path, query), {
      method,
      headers: reqHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal: controller.signal,
      credentials: 'same-origin',
    });

    const data = await parseBody(response);

    if (!response.ok) {
      if (response.status === 401 && auth) {
        unauthorizedHandler();
      }
      throw new ApiError({
        status: response.status,
        code: data?.code || `HTTP_${response.status}`,
        userMessage: getSafeErrorMessage(
          data?.message || data?.error,
          response.status >= 500
            ? 'Server error. Please try again in a moment.'
            : 'Request could not be completed.'
        ),
        retryable: response.status === 429 || response.status >= 500,
        details: data?.details || null,
      });
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err?.name === 'AbortError') {
      throw new ApiError({
        status: 408,
        code: 'TIMEOUT',
        userMessage: 'Request timed out. Check your connection and retry.',
        retryable: true,
      });
    }
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      userMessage: 'Cannot reach the server right now.',
      retryable: true,
    });
  } finally {
    clearTimeout(timer);
  }
}

export const apiClient = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  delete: (path, options) => request('DELETE', path, options),
};
