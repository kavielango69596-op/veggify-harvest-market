import mongoose from 'mongoose';
import { Category, Product } from '../models/Catalog.js';
import { Complaint, Notification, Order, Transaction } from '../models/Order.js';
import { User } from '../models/User.js';
import { canReceiveMail, sendEmail } from '../services/email.js';
import { templates } from '../services/emailTemplates.js';
import { notify } from '../services/notify.js';
import { ORDER_POPULATE, PRODUCT_POPULATE } from '../services/orders.js';
import { applyProductForm } from '../services/products.js';
import { adminReports, adminStats, TXN_POPULATE } from '../services/stats.js';
import { removeImages, saveImage } from '../services/storage.js';
import { ApiError, containsRegex, paginate, round2, slugify } from '../utils/helpers.js';

const str = (v) => (v ? String(v) : undefined);

export const stats = async (_req, res) => res.json(await adminStats());
export const reports = async (_req, res) => res.json(await adminReports());

/* ── Users & farmers ─────────────────────────────────── */

export async function users(req, res) {
  const { role, status, search } = req.query;
  // the admin team is managed on its own page; deleted accounts are not listed
  const filter = { role: role && role !== 'admin' ? str(role) : { $ne: 'admin' }, deletedAt: null };
  if (status) filter['farm.verificationStatus'] = str(status);
  if (search) filter.$or = [{ name: containsRegex(search) }, { email: containsRegex(search) }];
  res.json(await paginate(User, filter, req.query, { sort: status === 'pending' ? { updatedAt: 1 } : { createdAt: -1 } }));
}

export async function userDetail(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  const key = user.role === 'farmer' ? 'farmer' : 'customer';
  const [agg] = await Order.aggregate([
    { $match: { [key]: new mongoose.Types.ObjectId(user._id) } },
    { $group: { _id: null, orders: { $sum: 1 }, spent: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } }, earned: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$total', 0] } } } },
  ]);
  const products = user.role === 'farmer' ? await Product.countDocuments({ farmer: user._id }) : 0;
  res.json({ ...user.toJSON(), stats: { orders: agg?.orders ?? 0, spent: round2(agg?.spent ?? 0), earned: round2(agg?.earned ?? 0), products } });
}

export async function setUserActive(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deactivated');
  user.isActive = req.body.isActive;
  await user.save();
  await notify(user, { title: user.isActive ? 'Account reactivated' : 'Account deactivated', message: user.isActive ? 'Your account is active again.' : 'Your account was deactivated by an admin.' });
  res.json(user);
}

export async function verifyFarmer(req, res) {
  const user = await User.findOne({ _id: req.params.id, role: 'farmer' });
  if (!user?.farm) throw new ApiError(404, 'Farmer not found');
  if (req.body.status === 'rejected' && !req.body.reason) throw new ApiError(400, 'Please give a reason for rejection');
  user.farm.verificationStatus = req.body.status;
  user.farm.rejectionReason = req.body.status === 'rejected' ? req.body.reason : undefined;
  await user.save();
  const approved = req.body.status === 'approved';
  await notify(user, {
    title: approved ? 'Farm verified 🎉' : 'Verification needs changes',
    message: approved ? 'Your farm is verified. You can now list products.' : `Reason: ${req.body.reason}`,
    link: approved ? '/farmer/products/new' : '/farmer/profile',
  }, templates.farmerVerification(user));
  res.json(user);
}

/* ── Admin team (super admin only) ───────────────────── */

export async function listAdmins(_req, res) {
  res.json(await User.find({ role: 'admin' }).sort({ isSuperAdmin: -1, createdAt: 1 }));
}

export async function createAdmin(req, res) {
  const { name, email, phone, password, permissions } = req.body;
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');
  if (!(await canReceiveMail(email))) throw new ApiError(400, 'This email address can’t receive mail. Please check it and try again.');
  const admin = await User.create({ name, email, phone, password, permissions, role: 'admin', isSuperAdmin: false });
  void sendEmail(admin, templates.adminInvite(admin, req.user));
  res.status(201).json(admin);
}

/** Loads a sub-admin the super admin may manage (never the super admin or themselves). */
async function findSubAdmin(req) {
  const admin = await User.findOne({ _id: req.params.id, role: 'admin' });
  if (!admin) throw new ApiError(404, 'Admin not found');
  if (admin.isSuperAdmin || admin._id.equals(req.user._id)) throw new ApiError(400, 'The super admin account cannot be changed here');
  return admin;
}

export async function updateAdmin(req, res) {
  const admin = await findSubAdmin(req);
  const { isActive, ...changes } = req.body;
  Object.assign(admin, changes);
  if (isActive !== undefined && isActive !== admin.isActive) {
    admin.isActive = isActive;
    if (!isActive) admin.tokenVersion += 1; // ends their current sessions right away
  }
  await admin.save();
  if (changes.permissions) await notify(admin, { title: 'Admin access updated', message: 'Your admin permissions were changed. Some sections may have been added or removed.', link: '/admin' });
  res.json(admin);
}

export async function deleteAdmin(req, res) {
  const admin = await findSubAdmin(req);
  await Promise.all([User.deleteOne({ _id: admin._id }), Notification.deleteMany({ user: admin._id }), removeImages([admin.avatar])]);
  res.status(204).end();
}

/* ── Products ────────────────────────────────────────── */

export async function products(req, res) {
  const { status, search, farmer } = req.query;
  const filter = {};
  if (status) filter.status = str(status);
  if (farmer) filter.farmer = str(farmer);
  if (search) filter.name = containsRegex(search);
  res.json(await paginate(Product, filter, req.query, { populate: PRODUCT_POPULATE, sort: status === 'pending' ? { updatedAt: 1 } : { createdAt: -1 } }));
}

const findProduct = async (id) => {
  const product = await Product.findById(id).populate(PRODUCT_POPULATE);
  if (!product) throw new ApiError(404, 'Product not found');
  return product;
};

export const getProduct = async (req, res) => res.json(await findProduct(req.params.id));

export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  await applyProductForm(product, req.body, req.files);
  res.json(product);
}

export async function setProductStatus(req, res) {
  if (req.body.status === 'rejected' && !req.body.reason) throw new ApiError(400, 'Please give a reason for rejection');
  const product = await findProduct(req.params.id);
  product.status = req.body.status;
  product.rejectionReason = req.body.status === 'rejected' ? req.body.reason : undefined;
  await product.save();
  const farmer = await User.findById(product.farmer._id);
  const approved = product.status === 'approved';
  await notify(farmer, {
    title: approved ? 'Product approved' : 'Product needs changes',
    message: approved ? `“${product.name}” is now live in the marketplace.` : `“${product.name}” was rejected: ${product.rejectionReason}`,
    link: approved ? `/products/${product._id}` : `/farmer/products/${product._id}/edit`,
  });
  res.json(product);
}

export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  await removeImages(product.images);
  await notify({ _id: product.farmer }, { title: 'Listing removed', message: `“${product.name}” was removed by the Veggify team.` });
  res.status(204).end();
}

/* ── Orders, complaints, payments ────────────────────── */

export async function orders(req, res) {
  const { status, search } = req.query;
  const filter = {};
  if (status) filter.status = str(status);
  if (search) {
    const customers = await User.find({ name: containsRegex(search) }).distinct('_id');
    filter.$or = [{ orderNumber: containsRegex(search) }, { customer: { $in: customers } }];
  }
  res.json(await paginate(Order, filter, req.query, { populate: ORDER_POPULATE }));
}

export async function complaints(req, res) {
  const filter = req.query.status ? { status: str(req.query.status) } : {};
  res.json(await Complaint.find(filter).sort({ createdAt: -1 }).limit(200).populate([{ path: 'order', select: 'orderNumber' }, { path: 'customer', select: 'name email' }]));
}

export async function updateComplaint(req, res) {
  const complaint = await Complaint.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' }).populate([{ path: 'order', select: 'orderNumber' }, { path: 'customer', select: 'name email' }]);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  await notify(complaint.customer, { title: 'Complaint updated', message: `“${complaint.subject}” is now ${complaint.status.replace('_', ' ')}.`, link: '/account/support' });
  res.json(complaint);
}

export async function payments(req, res) {
  const filter = req.query.status ? { status: str(req.query.status) } : {};
  res.json(await paginate(Transaction, filter, req.query, { populate: TXN_POPULATE }));
}

/** Approves (marks refunded) or rejects a refund request. */
export async function processRefund(req, res) {
  const approve = req.body.action === 'approve';
  // Atomic: only one request (another admin, or a double-click) can settle a given refund
  const txn = await Transaction.findOneAndUpdate({ _id: req.params.id, status: 'refund_requested' }, { status: approve ? 'refunded' : 'paid' }, { returnDocument: 'after' })
    .populate(TXN_POPULATE);
  if (!txn) throw new ApiError(400, 'There is no pending refund for this transaction');
  await Order.updateOne({ _id: txn.order._id }, { paymentStatus: txn.status });
  await notify(txn.customer, {
    title: approve ? 'Refund processed' : 'Refund declined', type: 'payment',
    message: approve ? `₹${txn.amount} for order #${txn.order.orderNumber} has been refunded.` : `Refund for order #${txn.order.orderNumber} was declined.`,
    link: `/account/orders/${txn.order._id}`,
  }, templates.refundUpdate(txn.customer, txn, approve));
  res.json(txn);
}

/* ── Categories ──────────────────────────────────────── */

export async function createCategory(req, res) {
  const image = req.file ? await saveImage(req.file, 'categories') : undefined;
  res.status(201).json(await Category.create({ name: req.body.name, slug: slugify(req.body.name), image }));
}

export async function updateCategory(req, res) {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  const old = category.image;
  Object.assign(category, { name: req.body.name, slug: slugify(req.body.name) });
  if (req.file) category.image = await saveImage(req.file, 'categories');
  else if (req.body.removeImage) category.image = undefined;
  await category.save();
  if (old && old !== category.image) await removeImages([old]);
  res.json(category);
}

export async function deleteCategory(req, res) {
  if (await Product.exists({ category: req.params.id })) throw new ApiError(400, 'Move or delete this category’s products first');
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  await removeImages([category.image]);
  res.status(204).end();
}
