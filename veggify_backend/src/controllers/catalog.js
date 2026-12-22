import mongoose from 'mongoose';
import { Category, Product, Review } from '../models/Catalog.js';
import { Image } from '../models/Order.js';
import { User } from '../models/User.js';
import { FARMER_FIELDS, PRODUCT_POPULATE } from '../services/orders.js';
import { ApiError, containsRegex, pageParams } from '../utils/helpers.js';

const { ObjectId } = mongoose.Types;
const isId = (v) => ObjectId.isValid(String(v));

const approvedFarmerFilter = { role: 'farmer', isActive: true, 'farm.verificationStatus': 'approved' };
const EFFECTIVE_PRICE = { $multiply: ['$price', { $subtract: [1, { $divide: ['$discountPercent', 100] }] }] };
const SORTS = {
  newest: { createdAt: -1 },
  popular: { sold: -1, createdAt: -1 },
  rating: { rating: -1, reviewCount: -1, sold: -1 },
  price_asc: { effectivePrice: 1 },
  price_desc: { effectivePrice: -1 },
};
const REVIEW_POPULATE = [{ path: 'user', select: 'name avatar' }, { path: 'product', select: 'name' }];

/** Singular stem so "tomatoes" finds "Tomato" and "eggs" finds "Egg". */
const stem = (w) => (w.length > 4 && /(oes|ies|ches|shes)$/i.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/i.test(w) ? w.slice(0, -1) : w);

/** Every search word must match the product name, description, category or farm name. */
async function searchFilter(search) {
  const words = String(search).trim().split(/\s+/).filter(Boolean).slice(0, 5).map(stem);
  const clauses = await Promise.all(words.map(async (word) => {
    const rx = containsRegex(word);
    const [categories, farmers] = await Promise.all([
      Category.find({ name: rx }).distinct('_id'),
      User.find({ role: 'farmer', 'farm.farmName': rx }).distinct('_id'),
    ]);
    return { $or: [{ name: rx }, { description: rx }, { category: { $in: categories } }, { farmer: { $in: farmers } }] };
  }));
  return clauses.length ? { $and: clauses } : {};
}

/** Public marketplace listing: only approved + available products from verified, active farmers. */
export async function listProducts(req, res) {
  const q = req.query;
  const farmerFilter = { ...approvedFarmerFilter };
  if (q.location) farmerFilter.$or = [{ 'farm.city': containsRegex(q.location) }, { 'farm.state': containsRegex(q.location) }];
  let farmerIds = await User.find(farmerFilter).distinct('_id');
  if (q.farmer) farmerIds = isId(q.farmer) ? farmerIds.filter((id) => id.equals(String(q.farmer))) : [];

  const match = { status: 'approved', isAvailable: true, farmer: { $in: farmerIds } };
  if (q.category && isId(q.category)) match.category = new ObjectId(String(q.category));
  if (q.search) Object.assign(match, await searchFilter(q.search));
  if (q.organic === 'true') match.isOrganic = true;
  if (q.seasonal === 'true') match.isSeasonal = true;
  if (q.offers === 'true') match.discountPercent = { $gt: 0 };

  const price = {};
  if (q.minPrice) price.$gte = Number(q.minPrice);
  if (q.maxPrice) price.$lte = Number(q.maxPrice);

  const { page, limit, skip } = pageParams(q);
  const [result] = await Product.aggregate([
    { $match: match },
    { $addFields: { effectivePrice: EFFECTIVE_PRICE } },
    ...(Object.keys(price).length ? [{ $match: { effectivePrice: price } }] : []),
    { $sort: SORTS[q.sort] ?? SORTS.newest },
    { $facet: { items: [{ $skip: skip }, { $limit: limit }], total: [{ $count: 'n' }] } },
  ]);
  const items = await Product.populate(result.items.map((d) => Product.hydrate(d)), PRODUCT_POPULATE);
  const total = result.total[0]?.n ?? 0;
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function getProduct(req, res) {
  const product = await Product.findOne({ _id: req.params.id, status: 'approved', isAvailable: true }).populate(PRODUCT_POPULATE);
  if (!product || product.farmer?.farm?.verificationStatus !== 'approved') throw new ApiError(404, 'This product is no longer available');
  res.json(product);
}

export async function productReviews(req, res) {
  res.json(await Review.find({ product: req.params.id, targetType: 'product' }).sort({ createdAt: -1 }).limit(50).populate(REVIEW_POPULATE));
}

export async function categories(_req, res) {
  const [list, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([{ $match: { status: 'approved', isAvailable: true } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
  ]);
  res.json(list.map((c) => ({ ...c, productCount: counts.find((x) => x._id.equals(c._id))?.n ?? 0 })));
}

const withProductCounts = async (farmers) => {
  const counts = await Product.aggregate([
    { $match: { farmer: { $in: farmers.map((f) => f._id) }, status: 'approved', isAvailable: true } },
    { $group: { _id: '$farmer', n: { $sum: 1 } } },
  ]);
  return farmers.map((f) => ({ ...f, productCount: counts.find((c) => c._id.equals(f._id))?.n ?? 0 }));
};

const FARMER_PROJECTION = Object.fromEntries(FARMER_FIELDS.split(' ').map((field) => [field, 1]));

/** Top-rated verified farmers. `near` (a city) ranks local growers first and flags them — it never hides the rest. */
export async function listFarmers(req, res) {
  const near = req.query.near ? containsRegex(req.query.near) : null;
  const farmers = await User.aggregate([
    { $match: approvedFarmerFilter },
    { $addFields: { isNear: near ? { $regexMatch: { input: { $ifNull: ['$farm.city', ''] }, regex: near } } : false } },
    { $sort: { isNear: -1, 'farm.rating': -1, 'farm.reviewCount': -1, _id: 1 } },
    { $limit: Math.min(24, Number(req.query.limit) || 6) },
    { $project: { ...FARMER_PROJECTION, isNear: 1 } },
  ]);
  res.json(await withProductCounts(farmers));
}

export async function getFarmer(req, res) {
  const farmer = await User.findOne({ _id: req.params.id, ...approvedFarmerFilter }).select(FARMER_FIELDS).lean();
  if (!farmer) throw new ApiError(404, 'Farmer not found');
  res.json((await withProductCounts([farmer]))[0]);
}

export async function farmerReviews(req, res) {
  res.json(await Review.find({ farmer: req.params.id, targetType: 'farmer' }).sort({ createdAt: -1 }).limit(50).populate(REVIEW_POPULATE));
}

/** Serves images stored in MongoDB (used when Cloudinary isn't configured). */
export async function getImage(req, res) {
  const img = await Image.findById(req.params.id);
  if (!img) throw new ApiError(404, 'Image not found');
  res.set({ 'Content-Type': img.contentType, 'Cache-Control': 'public, max-age=31536000, immutable', 'Cross-Origin-Resource-Policy': 'cross-origin' });
  res.send(img.data);
}
