import { Product, Review } from '../models/Catalog.js';
import { Order, Transaction } from '../models/Order.js';
import { notifyAdmins } from '../services/notify.js';
import { ORDER_POPULATE } from '../services/orders.js';
import { applyProductForm } from '../services/products.js';
import { farmerStats, TXN_POPULATE } from '../services/stats.js';
import { removeImages } from '../services/storage.js';
import { ApiError } from '../utils/helpers.js';

const ownProduct = async (req) => {
  const product = await Product.findOne({ _id: req.params.id, farmer: req.user._id }).populate('category', 'name slug');
  if (!product) throw new ApiError(404, 'Product not found');
  return product;
};

export const stats = async (req, res) => res.json(await farmerStats(req.user._id));

export async function products(req, res) {
  res.json(await Product.find({ farmer: req.user._id }).sort({ createdAt: -1 }).populate('category', 'name slug'));
}

export const getProduct = async (req, res) => res.json(await ownProduct(req));

export async function createProduct(req, res) {
  if (req.user.farm?.verificationStatus !== 'approved') throw new ApiError(403, 'Your farm must be verified before you can list products');
  const product = await applyProductForm(new Product({ farmer: req.user._id, status: 'pending' }), req.body, req.files);
  await notifyAdmins({ title: 'Product awaiting approval', message: `${req.user.farm.farmName} listed “${product.name}”.`, link: '/admin/products' }, 'products');
  res.status(201).json(product);
}

/** Edits go back to review so admins can re-check listing content. */
export async function updateProduct(req, res) {
  const product = await ownProduct(req);
  product.status = 'pending';
  product.rejectionReason = undefined;
  await applyProductForm(product, req.body, req.files);
  await notifyAdmins({ title: 'Edited product awaiting approval', message: `${req.user.farm?.farmName} updated “${product.name}”.`, link: '/admin/products' }, 'products');
  res.json(product);
}

export async function deleteProduct(req, res) {
  const product = await ownProduct(req);
  await product.deleteOne();
  await removeImages(product.images);
  res.status(204).end();
}

export async function setAvailability(req, res) {
  const product = await ownProduct(req);
  product.isAvailable = Boolean(req.body.isAvailable);
  await product.save();
  res.json(product);
}

export async function orders(req, res) {
  const filter = { farmer: req.user._id };
  if (req.query.status) filter.status = String(req.query.status);
  res.json(await Order.find(filter).sort({ createdAt: -1 }).populate(ORDER_POPULATE));
}

export async function transactions(req, res) {
  res.json(await Transaction.find({ farmer: req.user._id }).sort({ createdAt: -1 }).limit(200).populate(TXN_POPULATE));
}

export async function reviews(req, res) {
  res.json(await Review.find({ farmer: req.user._id }).sort({ createdAt: -1 }).limit(100).populate([{ path: 'user', select: 'name avatar' }, { path: 'product', select: 'name' }]));
}
