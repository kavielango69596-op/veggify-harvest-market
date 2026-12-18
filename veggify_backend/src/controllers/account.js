import { Product, Review } from '../models/Catalog.js';
import { Complaint, Notification, Order, Transaction } from '../models/Order.js';
import { User } from '../models/User.js';
import { sendEmail } from '../services/email.js';
import { templates } from '../services/emailTemplates.js';
import { notifyAdmins } from '../services/notify.js';
import { ACTIVE_STATUSES, PRODUCT_POPULATE } from '../services/orders.js';
import { removeImages, saveImage } from '../services/storage.js';
import { ApiError, round2 } from '../utils/helpers.js';

/* ── Profile ─────────────────────────────────────────── */

export async function updateProfile(req, res) {
  const user = req.user;
  Object.assign(user, req.body);
  if (req.file) {
    const old = user.avatar;
    user.avatar = await saveImage(req.file, 'avatars');
    if (old) await removeImages([old]);
  }
  await user.save();
  res.json(user);
}

export async function updateFarm(req, res) {
  const user = req.user;
  const wasApproved = user.farm?.verificationStatus === 'approved';
  user.farm = { ...(user.farm?.toObject?.() ?? {}), ...req.body };
  if (!wasApproved) { user.farm.verificationStatus = 'pending'; user.farm.rejectionReason = undefined; }
  await user.save();
  if (!wasApproved) await notifyAdmins({ title: 'Farm verification request', message: `${user.farm.farmName} (${user.name}) submitted farm details for verification.`, link: '/admin/farmers' }, 'farmers');
  res.json(user);
}

/* ── Account deletion ────────────────────────────────── */

/**
 * Hides a farmer's listings: products nobody ordered are deleted (with their images); products that
 * appear in past orders are archived so those orders keep their names and photos.
 */
async function retireFarmerProducts(farmerId) {
  const products = await Product.find({ farmer: farmerId }).select('images');
  if (!products.length) return;
  const ordered = new Set((await Order.distinct('items.product', { farmer: farmerId })).map(String));
  const unused = products.filter((p) => !ordered.has(String(p._id)));
  await Promise.all([
    Product.deleteMany({ _id: { $in: unused.map((p) => p._id) } }),
    Product.updateMany({ farmer: farmerId, _id: { $nin: unused.map((p) => p._id) } }, { isAvailable: false, status: 'rejected', rejectionReason: 'Seller account closed' }),
    User.updateMany({ wishlist: { $in: products.map((p) => p._id) } }, { $pull: { wishlist: { $in: products.map((p) => p._id) } } }),
    removeImages(unused.flatMap((p) => p.images)),
  ]);
}

/**
 * Customers and farmers can delete their own account. Personal data is erased and the sign-in is
 * removed, but the record stays (as "Deleted user") so the other side's orders, payments and reviews
 * remain intact. Blocked while orders are still in progress or a refund is pending.
 */
export async function deleteAccount(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (user.hasPassword && !(await user.matchPassword(req.body.password ?? ''))) throw new ApiError(400, 'Password is incorrect');

  const side = user.role === 'farmer' ? 'farmer' : 'customer';
  const [active, refunds] = await Promise.all([
    Order.countDocuments({ [side]: user._id, status: { $in: ACTIVE_STATUSES } }),
    Transaction.countDocuments({ [side]: user._id, status: 'refund_requested' }),
  ]);
  if (active) throw new ApiError(409, `You have ${active} order${active > 1 ? 's' : ''} in progress. ${side === 'farmer' ? 'Deliver or cancel' : 'Wait for delivery or cancel'} ${active > 1 ? 'them' : 'it'} before deleting your account.`);
  if (refunds) throw new ApiError(409, 'A refund is still being processed. Please wait until it is settled before deleting your account.');

  const contact = { name: user.name, email: user.email, role: user.role };
  const avatar = user.avatar;
  if (side === 'farmer') await retireFarmerProducts(user._id);
  await Notification.deleteMany({ user: user._id });

  Object.assign(user, {
    name: 'Deleted user', email: `deleted-${user._id}@users.veggify.invalid`, phone: undefined, gender: '', avatar: undefined,
    password: undefined, firebaseUid: undefined, addresses: [], wishlist: [], isActive: false, deletedAt: new Date(),
    resetPasswordToken: undefined, resetPasswordExpires: undefined,
  });
  // past orders still show the farm's name and town; everything else about the farm is erased
  if (user.farm) user.farm = { farmName: user.farm.farmName, city: user.farm.city, state: user.farm.state, verificationStatus: 'unsubmitted' };
  user.tokenVersion += 1; // signs the account out everywhere
  await user.save();

  await removeImages([avatar]);
  void sendEmail(contact, templates.accountDeleted(contact));
  res.status(204).end();
}

/* ── Addresses ───────────────────────────────────────── */

/** Guarantees exactly one default address. */
function normalizeDefault(user, preferredId) {
  const list = user.addresses;
  if (!list.length) return;
  const target = preferredId ? list.id(preferredId) : list.find((a) => a.isDefault) ?? list[0];
  list.forEach((a) => { a.isDefault = a._id.equals(target._id); });
}

export async function addAddress(req, res) {
  const user = req.user;
  user.addresses.push(req.body);
  const added = user.addresses.at(-1);
  normalizeDefault(user, req.body.isDefault || user.addresses.length === 1 ? added._id : undefined);
  await user.save();
  res.status(201).json(user);
}

export async function updateAddress(req, res) {
  const user = req.user;
  const address = user.addresses.id(req.params.id);
  if (!address) throw new ApiError(404, 'Address not found');
  Object.assign(address, req.body);
  normalizeDefault(user, req.body.isDefault ? address._id : undefined);
  await user.save();
  res.json(user);
}

export async function deleteAddress(req, res) {
  const user = req.user;
  user.addresses.pull(req.params.id);
  normalizeDefault(user);
  await user.save();
  res.json(user);
}

/* ── Wishlist ────────────────────────────────────────── */

export async function getWishlist(req, res) {
  const user = await User.findById(req.user._id).populate({ path: 'wishlist', match: { status: 'approved' }, populate: PRODUCT_POPULATE });
  res.json(user.wishlist.filter(Boolean));
}

export async function addToWishlist(req, res) {
  if (!(await Product.exists({ _id: req.params.productId }))) throw new ApiError(404, 'Product not found');
  await User.updateOne({ _id: req.user._id }, { $addToSet: { wishlist: req.params.productId } });
  res.status(204).end();
}

export async function removeFromWishlist(req, res) {
  await User.updateOne({ _id: req.user._id }, { $pull: { wishlist: req.params.productId } });
  res.status(204).end();
}

/* ── Notifications ───────────────────────────────────── */

export async function notifications(req, res) {
  res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50));
}
export async function markRead(req, res) {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
  res.status(204).end();
}
export async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.status(204).end();
}
export async function deleteNotification(req, res) {
  const { deletedCount } = await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw new ApiError(404, 'Notification not found');
  res.status(204).end();
}
export async function clearNotifications(req, res) {
  await Notification.deleteMany({ user: req.user._id });
  res.status(204).end();
}

/* ── Complaints ──────────────────────────────────────── */

export async function myComplaints(req, res) {
  res.json(await Complaint.find({ customer: req.user._id }).sort({ createdAt: -1 }).populate('order', 'orderNumber'));
}

export async function createComplaint(req, res) {
  const order = await Order.findOne({ _id: req.body.order, customer: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  const complaint = await Complaint.create({ ...req.body, customer: req.user._id });
  await notifyAdmins({ title: 'New customer complaint', message: `${req.user.name}: ${complaint.subject} (order #${order.orderNumber})`, link: '/admin/complaints' }, 'complaints');
  res.status(201).json(complaint);
}

/* ── Reviews (only for delivered orders, once per item / farmer) ── */

async function refreshRating(model, filter, targetId, fields) {
  const [agg] = await Review.aggregate([{ $match: filter }, { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]);
  await model.updateOne({ _id: targetId }, { [fields.rating]: round2(agg?.avg ?? 0), [fields.count]: agg?.n ?? 0 });
}

/** Latest delivered order of the customer containing this product that is not reviewed yet (or null). */
export async function reviewableOrder(req, res) {
  const order = await Order.findOne({ customer: req.user._id, status: 'delivered', items: { $elemMatch: { product: req.params.id, reviewed: { $ne: true } } } })
    .sort({ updatedAt: -1 }).select('_id');
  res.json({ order: order?._id ?? null });
}

export async function createReview(req, res) {
  const { targetType, target, order: orderId, rating, comment } = req.body;
  const order = await Order.findOne({ _id: orderId, customer: req.user._id, status: 'delivered' });
  if (!order) throw new ApiError(400, 'You can only review delivered orders');

  if (targetType === 'product') {
    const item = order.items.find((i) => i.product.equals(target));
    if (!item) throw new ApiError(400, 'This product is not part of the order');
    if (item.reviewed) throw new ApiError(409, 'You already reviewed this product');
    await Review.create({ user: req.user._id, targetType, product: target, farmer: order.farmer, order: order._id, rating, comment });
    item.reviewed = true;
    await refreshRating(Product, { product: item.product, targetType: 'product' }, item.product, { rating: 'rating', count: 'reviewCount' });
  } else {
    if (!order.farmer.equals(target)) throw new ApiError(400, 'This farmer did not fulfil the order');
    if (order.farmerReviewed) throw new ApiError(409, 'You already reviewed this farmer');
    await Review.create({ user: req.user._id, targetType, farmer: order.farmer, order: order._id, rating, comment });
    order.farmerReviewed = true;
    await refreshRating(User, { farmer: order.farmer, targetType: 'farmer' }, order.farmer, { rating: 'farm.rating', count: 'farm.reviewCount' });
  }
  await order.save();
  res.status(201).json({ message: 'Review submitted' });
}
