export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const containsRegex = (s) => new RegExp(escapeRegex(s), 'i');

export const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const round2 = (n) => Math.round(n * 100) / 100;
export const effectivePrice = (p) => round2(p.price * (1 - (p.discountPercent || 0) / 100));

export const pageParams = (query, defaultLimit = 12) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

/** find() + count with the `{ items, total, page, pages }` envelope the frontend expects. */
export async function paginate(model, filter, query, { sort = { createdAt: -1 }, populate = [], defaultLimit } = {}) {
  const { page, limit, skip } = pageParams(query, defaultLimit);
  const [items, total] = await Promise.all([
    model.find(filter).sort(sort).skip(skip).limit(limit).populate(populate),
    model.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

/** Start date + zero-filled month buckets for the last `count` months. */
export function monthRange(count) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (count - 1), 1);
  const keys = Array.from({ length: count }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    return { key: `${d.getFullYear()}-${d.getMonth() + 1}`, month: MONTH.format(d) };
  });
  /** rows: [{ _id: { y, m }, revenue, orders }] from an aggregation grouped by year/month */
  const fill = (rows) => keys.map(({ key, month }) => {
    const row = rows.find((r) => `${r._id.y}-${r._id.m}` === key);
    return { month, revenue: round2(row?.revenue ?? 0), orders: row?.orders ?? 0 };
  });
  return { start, fill };
}

export const orderNumber = () => `VG${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

export const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
