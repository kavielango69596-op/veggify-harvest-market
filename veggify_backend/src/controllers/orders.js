import crypto from 'node:crypto';
import { Product } from '../models/Catalog.js';
import { Order, Transaction } from '../models/Order.js';
import {
  ACTIVE_STATUSES, ORDER_POPULATE, TRANSITIONS, announceOrders, announceStatus, cancelOrder, claimStatus, markDelivered, restoreStock,
} from '../services/orders.js';
import { ApiError, effectivePrice, orderNumber, round2 } from '../utils/helpers.js';

/**
 * Checkout: validates stock & prices server-side, reserves stock atomically,
 * and splits the basket into one order per farmer.
 * Online payment is confirmed by the customer at checkout, so those orders are created as paid.
 */
export async function checkout(req, res) {
  const { items, addressId, paymentMethod } = req.body;
  const address = req.user.addresses.id(addressId);
  if (!address) throw new ApiError(400, 'Please select a valid delivery address');

  // merge duplicate lines
  const qty = new Map();
  items.forEach((i) => qty.set(i.product, (qty.get(i.product) ?? 0) + i.quantity));

  const products = await Product.find({ _id: { $in: [...qty.keys()] } }).populate('farmer', 'isActive farm.verificationStatus');
  if (products.length !== qty.size) throw new ApiError(400, 'Some items in your basket are no longer available');
  for (const p of products) {
    const sellable = p.status === 'approved' && p.isAvailable && p.farmer?.isActive && p.farmer.farm?.verificationStatus === 'approved';
    if (!sellable) throw new ApiError(400, `${p.name} is no longer available`);
    if (qty.get(p.id) > p.stock) throw new ApiError(409, `Only ${p.stock} ${p.unit} of ${p.name} left in stock`);
  }

  // group lines by farmer and price them from the database (never trust client prices)
  const groups = new Map();
  for (const p of products) {
    const line = { product: p._id, name: p.name, image: p.images[0], price: effectivePrice(p), quantity: qty.get(p.id), unit: p.unit, original: p.price };
    const key = p.farmer._id.toString();
    groups.set(key, [...(groups.get(key) ?? []), line]);
  }

  // reserve stock atomically; roll back on any conflict
  const reserved = [];
  for (const [id, quantity] of qty) {
    const ok = await Product.updateOne({ _id: id, stock: { $gte: quantity } }, { $inc: { stock: -quantity, sold: quantity } });
    if (!ok.modifiedCount) {
      await restoreStock(reserved);
      throw new ApiError(409, `${products.find((p) => p.id === id).name} just went out of stock`);
    }
    reserved.push({ product: id, quantity });
  }

  const online = paymentMethod === 'online';
  const paymentRef = online ? `VPAY-${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}` : undefined;
  const { _id, isDefault, ...addressSnapshot } = address.toObject();
  const docs = [...groups].map(([farmer, lines]) => {
    const subtotal = round2(lines.reduce((s, l) => s + l.original * l.quantity, 0));
    const total = round2(lines.reduce((s, l) => s + l.price * l.quantity, 0));
    return {
      orderNumber: orderNumber(),
      customer: req.user._id,
      farmer,
      items: lines.map(({ original, ...l }) => l),
      subtotal, total, discount: round2(subtotal - total),
      address: addressSnapshot,
      paymentMethod,
      paymentStatus: online ? 'paid' : 'pending',
      statusHistory: [{ status: 'placed' }],
    };
  });

  // create the orders + payment records; if anything fails, undo whatever was written and release the reserved stock
  let orders;
  try {
    orders = await Order.create(docs);
    await Transaction.insertMany(orders.map((o) => ({
      order: o._id, customer: o.customer, farmer: o.farmer, amount: o.total, method: paymentMethod, status: o.paymentStatus, paymentRef,
    })));
  } catch (err) {
    const written = await Order.find({ orderNumber: { $in: docs.map((d) => d.orderNumber) } }).distinct('_id');
    await Promise.all([Order.deleteMany({ _id: { $in: written } }), Transaction.deleteMany({ order: { $in: written } }), restoreStock(reserved)]);
    throw err;
  }

  await announceOrders(orders);
  res.status(201).json({ orders });
}

const STATUS_FILTER = { active: { $in: ACTIVE_STATUSES }, delivered: 'delivered', cancelled: 'cancelled' };

export async function myOrders(req, res) {
  const filter = { customer: req.user._id };
  if (STATUS_FILTER[req.query.status]) filter.status = STATUS_FILTER[req.query.status];
  res.json(await Order.find(filter).sort({ createdAt: -1 }).populate(ORDER_POPULATE));
}

/** Owner customer, owning farmer or admin. */
export async function getOrder(req, res) {
  const order = await Order.findById(req.params.id).populate(ORDER_POPULATE);
  const uid = req.user._id;
  const staff = ['orders', 'payments', 'complaints'].some((p) => req.user.can(p));
  const allowed = order && (staff || order.customer._id.equals(uid) || order.farmer._id.equals(uid));
  if (!allowed) throw new ApiError(404, 'Order not found');
  res.json(order);
}

export async function cancelMyOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, customer: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (!['placed', 'accepted'].includes(order.status)) throw new ApiError(400, 'This order can no longer be cancelled');
  await cancelOrder(order, req.body.reason);
  await announceStatus(order, { byCustomer: true });
  res.json(order);
}

export async function updateOrderStatus(req, res) {
  const { status, note } = req.body;
  const order = await Order.findOne({ _id: req.params.id, farmer: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (!TRANSITIONS[order.status]?.includes(status)) throw new ApiError(400, `Cannot move an order from "${order.status}" to "${status}"`);

  if (status === 'cancelled') await cancelOrder(order, note || 'Rejected by the farmer');
  else if (status === 'delivered') await markDelivered(order);
  else { await claimStatus(order, status, note); await order.save(); }

  await announceStatus(order);
  res.json(order);
}
