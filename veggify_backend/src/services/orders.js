import { Product } from '../models/Catalog.js';
import { Order, Transaction } from '../models/Order.js';
import { ApiError } from '../utils/helpers.js';
import { templates } from './emailTemplates.js';
import { notify } from './notify.js';

export const FARMER_FIELDS = 'name avatar phone farm';
export const ORDER_POPULATE = [
  { path: 'customer', select: 'name email phone' },
  { path: 'farmer', select: `${FARMER_FIELDS} email` },
];
export const PRODUCT_POPULATE = [
  { path: 'category', select: 'name slug image' },
  { path: 'farmer', select: FARMER_FIELDS },
];

export const ACTIVE_STATUSES = ['placed', 'accepted', 'preparing', 'out_for_delivery'];

/** Allowed farmer transitions. */
export const TRANSITIONS = {
  placed: ['accepted', 'cancelled'],
  accepted: ['preparing'],
  preparing: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
};

/**
 * Moves an order to `status` only if nobody changed it since it was read, so two concurrent requests
 * (a double-tap, or the customer and farmer cancelling together) can't both apply — e.g. restoring stock twice.
 * The caller saves the order afterwards.
 */
export async function claimStatus(order, status, note) {
  const { modifiedCount } = await Order.updateOne({ _id: order._id, status: order.status }, { status });
  if (!modifiedCount) throw new ApiError(409, 'This order was just updated. Refresh to see its latest status.');
  order.status = status;
  order.statusHistory.push({ status, at: new Date(), note });
}

export const restoreStock = (items) => Promise.all(items.map((i) =>
  Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, sold: -i.quantity } })));

const setPayment = async (order, status) => {
  order.paymentStatus = status;
  await Transaction.updateOne({ order: order._id }, { status });
};

/** Cancels an order: restores stock and moves the payment to refund/failed as appropriate. */
export async function cancelOrder(order, reason) {
  await claimStatus(order, 'cancelled', reason);
  await restoreStock(order.items);
  order.cancelReason = reason;
  await setPayment(order, order.paymentStatus === 'paid' ? 'refund_requested' : 'failed');
  await order.save();
}

export async function markDelivered(order) {
  await claimStatus(order, 'delivered');
  if (order.paymentMethod === 'cod') await setPayment(order, 'paid');
  await order.save();
}

/** Alerts are best-effort: the order change is already saved, so a failed notification must not turn it into an error. */
const bestEffort = (fn) => async (...args) => {
  try { await fn(...args); } catch (err) { console.error('Order notification failed:', err.message); }
};

/** Customer confirmation + farmer alert for freshly placed (and, for online, paid) orders. */
export const announceOrders = bestEffort((orders) => Promise.all(orders.map(async (o) => {
  await o.populate(ORDER_POPULATE);
  await notify(o.customer, { title: 'Order confirmed', message: `Order #${o.orderNumber} from ${o.farmer.farm?.farmName} has been placed.`, type: 'order', link: `/account/orders/${o._id}` }, templates.orderPlaced(o.customer, o));
  await notify(o.farmer, { title: 'New order received', message: `${o.customer.name} placed order #${o.orderNumber} worth ₹${o.total}.`, type: 'order', link: `/farmer/orders/${o._id}` }, templates.newOrder(o.farmer, o));
})));

const STATUS_MESSAGE = {
  accepted: ['Order accepted', 'has accepted your order.', 'order'],
  preparing: ['Order being prepared', 'is packing your order.', 'order'],
  out_for_delivery: ['Out for delivery', 'has sent your order out for delivery.', 'delivery'],
  delivered: ['Order delivered', 'delivered your order. Enjoy and leave a review!', 'delivery'],
  cancelled: ['Order cancelled', 'cancelled your order.', 'order'],
};

/** In-app notification for every status change; email only when the order is cancelled. */
export const announceStatus = bestEffort(async (order, { byCustomer = false } = {}) => {
  await order.populate(ORDER_POPULATE);
  const { customer, farmer, orderNumber, _id } = order;
  const [title, text, type] = STATUS_MESSAGE[order.status];
  const cancelled = order.status === 'cancelled';
  if (byCustomer) {
    await notify(farmer, { title: 'Order cancelled by customer', message: `Order #${orderNumber} was cancelled. Reason: ${order.cancelReason}`, type, link: `/farmer/orders/${_id}` },
      templates.orderCancelled(farmer, order, { forFarmer: true }));
  }
  await notify(customer, {
    title, type, link: `/account/orders/${_id}`,
    message: byCustomer ? `Your order #${orderNumber} was cancelled.` : `${farmer.farm?.farmName} ${text} (#${orderNumber})`,
  }, cancelled ? templates.orderCancelled(customer, order) : undefined);
});
