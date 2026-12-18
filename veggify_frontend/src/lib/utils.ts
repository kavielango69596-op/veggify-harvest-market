import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Product } from '@/types';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
export const formatCurrency = (value: number) => currency.format(value ?? 0);

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Local "YYYY-MM-DD" (avoids the UTC shift of toISOString). */
export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const steps: [number, string][] = [[60, 'second'], [60, 'minute'], [24, 'hour'], [7, 'day'], [4.35, 'week'], [12, 'month']];
  let value = diff;
  for (const [size, label] of steps) {
    if (value < size) return `${Math.floor(value)} ${label}${Math.floor(value) === 1 ? '' : 's'} ago`;
    value /= size;
  }
  return `${Math.floor(value)} years ago`;
}

export const effectivePrice = (p: Pick<Product, 'price' | 'discountPercent'>) =>
  Math.round(p.price * (1 - (p.discountPercent || 0) / 100) * 100) / 100;

export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join('');

/** Builds multipart FormData from plain values + optional files (images go to Cloudinary via the API). */
export function toFormData(values: Record<string, unknown>, files: Record<string, File[] | File | undefined> = {}) {
  const fd = new FormData();
  Object.entries(values).forEach(([key, v]) => {
    if (v === undefined || v === null) return;
    fd.append(key, Array.isArray(v) || typeof v === 'object' ? JSON.stringify(v) : String(v));
  });
  Object.entries(files).forEach(([key, f]) => {
    if (!f) return;
    (Array.isArray(f) ? f : [f]).forEach((file) => fd.append(key, file));
  });
  return fd;
}

/** True when a code-split file failed to load — typically an open tab asking for files a newer deploy replaced. */
export const isChunkLoadError = (error: unknown) =>
  error instanceof Error && /dynamically imported module|Importing a module script failed|module script/i.test(error.message);

const RELOAD_KEY = 'veggify_build_reload';
/** Reloads once to pick up the latest deploy; returns false if it just did (so a real outage can't cause a reload loop). */
export function reloadForNewBuild() {
  if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < 10_000) return false;
  sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  window.location.reload();
  return true;
}
