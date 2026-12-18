import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';

export const TOKEN_KEY = 'veggify_token';
export const UNAUTHORIZED_EVENT = 'veggify:unauthorized';
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api').replace(/\/$/, '');

export const api = axios.create({
  baseURL: API_URL,
  timeout: 75_000, // a sleeping Render free instance can take up to about a minute to answer its first request
});

/*
 * Render's free plan puts the API to sleep after ~15 idle minutes. When a request is slow and the server has
 * probably been asleep, tell people what is happening instead of leaving them with a spinner.
 */
const IDLE_MS = 14 * 60_000;
const WAKE_TOAST = 'server-waking';
let lastReply = 0;
let wakeTimer: ReturnType<typeof setTimeout> | undefined;
const settle = (gotReply: boolean) => {
  if (gotReply) lastReply = Date.now();
  clearTimeout(wakeTimer);
  wakeTimer = undefined;
  toast.dismiss(WAKE_TOAST);
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (!wakeTimer && Date.now() - lastReply > IDLE_MS) {
    wakeTimer = setTimeout(() => toast.loading('Waking up the server…', { id: WAKE_TOAST, description: 'The first load after a quiet spell can take up to a minute.' }), 3500);
  }
  return config;
});

api.interceptors.response.use(
  (res) => { settle(true); return res; },
  (error: AxiosError) => {
    settle(Boolean(error.response));
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** HTTP status of a failed API call (undefined for network errors and timeouts). */
export const errorStatus = (error: unknown) => (axios.isAxiosError(error) ? error.response?.status : undefined);

/** Extracts a human-friendly message from any API/network error. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') return 'The server is taking too long to respond. Please retry.';
    if (!error.response) return 'Unable to reach the server. Check your connection.';
    const data = error.response.data as { message?: string } | undefined;
    return data?.message ?? fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

/** Unwraps `res.data` so services stay one-liners. */
export const get = <T>(url: string, params?: object) => api.get<T>(url, { params }).then((r) => r.data);
export const post = <T>(url: string, body?: unknown) => api.post<T>(url, body).then((r) => r.data);
export const put = <T>(url: string, body?: unknown) => api.put<T>(url, body).then((r) => r.data);
export const patch = <T>(url: string, body?: unknown) => api.patch<T>(url, body).then((r) => r.data);
export const del = <T>(url: string, body?: unknown) => api.delete<T>(url, { data: body }).then((r) => r.data);
