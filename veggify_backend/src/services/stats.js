import mongoose from 'mongoose';
import { Product } from '../models/Catalog.js';
import { Order, Transaction } from '../models/Order.js';
import { User } from '../models/User.js';
import { monthRange, round2 } from '../utils/helpers.js';
import { ACTIVE_STATUSES, ORDER_POPULATE } from './orders.js';

const byMonth = { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } };
export const TXN_POPULATE = [
  { path: 'order', select: 'orderNumber' },
  { path: 'customer', select: 'name email' },
  { path: 'farmer', select: 'name farm.farmName' },
];

async function monthlyRevenue(model, match, months, amountField) {
  const { start, fill } = monthRange(months);
  const rows = await model.aggregate([
    { $match: { ...match, createdAt: { $gte: start } } },
    { $group: { _id: byMonth, revenue: { $sum: amountField }, orders: { $sum: 1 } } },
  ]);
  return fill(rows);
}

const topProducts = (match, limit = 5) => Order.aggregate([
  { $match: { ...match, status: 'delivered' } },
  { $unwind: '$items' },
  { $group: { _id: '$items.product', name: { $first: '$items.name' }, farmer: { $first: '$farmer' }, sold: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } } } },
  { $sort: { revenue: -1 } },
  { $limit: limit },
  { $lookup: { from: 'users', localField: 'farmer', foreignField: '_id', as: 'f' } },
  { $project: { _id: 0, name: 1, sold: 1, revenue: { $round: ['$revenue', 2] }, farmName: { $first: '$f.farm.farmName' } } },
]);

export async function farmerStats(farmerId) {
  const farmer = new mongoose.Types.ObjectId(farmerId);
  const [totalProducts, statusCounts, money, monthly, top, recentOrders] = await Promise.all([
    Product.countDocuments({ farmer }),
    Order.aggregate([{ $match: { farmer } }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { farmer, status: { $ne: 'cancelled' } } }, { $group: { _id: { $eq: ['$status', 'delivered'] }, sum: { $sum: '$total' } } }]),
    monthlyRevenue(Order, { farmer, status: 'delivered' }, 6, '$total'),
    topProducts({ farmer }),
    Order.find({ farmer }).sort({ createdAt: -1 }).limit(5).populate(ORDER_POPULATE),
  ]);
  const count = (s) => statusCounts.filter((c) => s.includes(c._id)).reduce((n, c) => n + c.n, 0);
  return {
    totalProducts,
    totalOrders: count(['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']),
    pendingOrders: count(ACTIVE_STATUSES),
    completedOrders: count(['delivered']),
    totalEarnings: round2(money.find((m) => m._id === true)?.sum ?? 0),
    pendingPayments: round2(money.find((m) => m._id === false)?.sum ?? 0),
    monthly,
    topProducts: top,
    recentOrders,
  };
}

export async function adminStats() {
  const [roles, totalProducts, totalOrders, revenue, pendingFarmers, pendingProducts, monthly, recentTransactions] = await Promise.all([
    User.aggregate([{ $match: { role: { $ne: 'admin' }, deletedAt: null } }, { $group: { _id: '$role', n: { $sum: 1 } } }]),
    Product.countDocuments(),
    Order.countDocuments(),
    Transaction.aggregate([{ $match: { status: 'paid' } }, { $group: { _id: null, sum: { $sum: '$amount' } } }]),
    User.countDocuments({ role: 'farmer', 'farm.verificationStatus': 'pending' }),
    Product.countDocuments({ status: 'pending' }),
    monthlyRevenue(Transaction, { status: 'paid' }, 6, '$amount'),
    Transaction.find().sort({ createdAt: -1 }).limit(8).populate(TXN_POPULATE),
  ]);
  const role = (r) => roles.find((x) => x._id === r)?.n ?? 0;
  return {
    totalUsers: roles.reduce((n, r) => n + r.n, 0), totalFarmers: role('farmer'), totalCustomers: role('customer'),
    totalProducts, totalOrders, totalRevenue: round2(revenue[0]?.sum ?? 0), pendingFarmers, pendingProducts, monthly, recentTransactions,
  };
}

export async function adminReports() {
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [monthly, products, farmers, statusCounts, totalCustomers, newThisMonth, buyers] = await Promise.all([
    monthlyRevenue(Transaction, { status: 'paid' }, 12, '$amount'),
    topProducts({}, 8),
    Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: '$farmer', orders: { $sum: 1 }, revenue: { $sum: '$total' } } },
      { $sort: { revenue: -1 } }, { $limit: 8 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'f' } },
      { $project: { _id: 0, orders: 1, revenue: { $round: ['$revenue', 2] }, name: { $first: '$f.name' }, farmName: { $first: '$f.farm.farmName' }, rating: { $ifNull: [{ $first: '$f.farm.rating' }, 0] } } },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.countDocuments({ role: 'customer', deletedAt: null }),
    User.countDocuments({ role: 'customer', deletedAt: null, createdAt: { $gte: monthStart } }),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: '$customer', n: { $sum: 1 }, spent: { $sum: '$total' } } },
      { $group: { _id: null, repeat: { $sum: { $cond: [{ $gte: ['$n', 2] }, 1, 0] } }, orders: { $sum: '$n' }, spent: { $sum: '$spent' } } },
    ]),
  ]);
  const b = buyers[0];
  return {
    monthly,
    topProducts: products,
    topFarmers: farmers,
    ordersByStatus: ['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']
      .map((status) => ({ status, count: statusCounts.find((s) => s._id === status)?.count ?? 0 })),
    customers: { total: totalCustomers, newThisMonth, repeatBuyers: b?.repeat ?? 0, averageOrderValue: b ? round2(b.spent / b.orders) : 0 },
  };
}
