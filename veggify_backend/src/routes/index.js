import { Router } from 'express';
import mongoose from 'mongoose';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import * as account from '../controllers/account.js';
import * as admin from '../controllers/admin.js';
import * as auth from '../controllers/auth.js';
import * as catalog from '../controllers/catalog.js';
import * as farmer from '../controllers/farmer.js';
import * as orders from '../controllers/orders.js';
import { authorize, protect, requirePermission, requireSuperAdmin } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import * as s from '../validators/schemas.js';

const router = Router();
/**
 * Sensitive auth actions: 30 per 15 min per client *and* account (email, or the session for signed-in actions).
 * Keying on the account too means a proxy that hides real client IPs can never lock out unrelated users,
 * while brute-forcing a single account stays blocked (on top of the per-account login lockout).
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}|${String(req.body?.email ?? req.headers.authorization?.slice(-24) ?? '').toLowerCase()}`,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

const customer = [protect, authorize('customer')];
const farmerOnly = [protect, authorize('farmer')];
/** Any admin; with permissions, only admins granted at least one of those panel sections. */
const staff = (...permissions) => [protect, authorize('admin'), ...(permissions.length ? [requirePermission(...permissions)] : [])];
const superAdmin = [protect, authorize('admin'), requireSuperAdmin];
const productForm = [upload.array('images', 5), validate(s.productSchema)];
const categoryForm = [upload.single('image'), validate(s.categorySchema)];

/* ── Health & public ─────────────────────────────────── */
// Render's health check: 503 while the database is unreachable so the instance gets restarted/held out of rotation
router.get('/health', (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'degraded', db: dbUp ? 'connected' : 'disconnected', time: new Date().toISOString() });
});
router.get('/images/:id', catalog.getImage);
router.get('/products', catalog.listProducts);
router.get('/products/:id', catalog.getProduct);
router.get('/products/:id/reviews', catalog.productReviews);
router.get('/categories', catalog.categories);
router.get('/farmers', catalog.listFarmers);
router.get('/farmers/:id', catalog.getFarmer);
router.get('/farmers/:id/reviews', catalog.farmerReviews);

/* ── Auth ────────────────────────────────────────────── */
router.post('/auth/register', authLimiter, validate(s.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(s.loginSchema), auth.login);
router.post('/auth/google', authLimiter, validate(s.googleSchema), auth.googleAuth);
router.post('/auth/forgot-password', authLimiter, validate(s.forgotSchema), auth.forgotPassword);
router.post('/auth/reset-password/:token', authLimiter, validate(s.resetSchema), auth.resetPassword);
router.get('/auth/me', protect, auth.me);
router.post('/auth/password/verify', authLimiter, protect, validate(s.verifyPasswordSchema), auth.verifyPassword);
router.put('/auth/password', authLimiter, protect, validate(s.changePasswordSchema), auth.changePassword);

/* ── Any signed-in user ──────────────────────────────── */
router.put('/users/me', protect, upload.single('avatar'), validate(s.profileSchema), account.updateProfile);
router.get('/notifications', protect, account.notifications);
router.patch('/notifications/read-all', protect, account.markAllRead);
router.patch('/notifications/:id/read', protect, account.markRead);
router.delete('/notifications', protect, account.clearNotifications);
router.delete('/notifications/:id', protect, account.deleteNotification);
router.get('/orders/:id', protect, orders.getOrder);
router.delete('/users/me', authLimiter, protect, authorize('customer', 'farmer'), validate(s.deleteAccountSchema), account.deleteAccount);

/* ── Customer ────────────────────────────────────────── */
router.post('/users/me/addresses', customer, validate(s.addressSchema), account.addAddress);
router.put('/users/me/addresses/:id', customer, validate(s.addressSchema), account.updateAddress);
router.delete('/users/me/addresses/:id', customer, account.deleteAddress);
router.get('/wishlist', customer, account.getWishlist);
router.post('/wishlist/:productId', customer, account.addToWishlist);
router.delete('/wishlist/:productId', customer, account.removeFromWishlist);
router.post('/orders', customer, validate(s.checkoutSchema), orders.checkout);
router.get('/orders', customer, orders.myOrders);
router.patch('/orders/:id/cancel', customer, validate(s.cancelSchema), orders.cancelMyOrder);
router.get('/products/:id/review-order', customer, account.reviewableOrder);
router.post('/reviews', customer, validate(s.reviewSchema), account.createReview);
router.get('/complaints', customer, account.myComplaints);
router.post('/complaints', customer, validate(s.complaintSchema), account.createComplaint);

/* ── Farmer ──────────────────────────────────────────── */
router.put('/users/me/farm', farmerOnly, validate(s.farmSchema), account.updateFarm);
router.get('/farmer/stats', farmerOnly, farmer.stats);
router.get('/farmer/products', farmerOnly, farmer.products);
router.post('/farmer/products', farmerOnly, productForm, farmer.createProduct);
router.get('/farmer/products/:id', farmerOnly, farmer.getProduct);
router.put('/farmer/products/:id', farmerOnly, productForm, farmer.updateProduct);
router.delete('/farmer/products/:id', farmerOnly, farmer.deleteProduct);
router.patch('/farmer/products/:id/availability', farmerOnly, farmer.setAvailability);
router.get('/farmer/orders', farmerOnly, farmer.orders);
router.patch('/farmer/orders/:id/status', farmerOnly, validate(s.statusSchema), orders.updateOrderStatus);
router.get('/farmer/transactions', farmerOnly, farmer.transactions);
router.get('/farmer/reviews', farmerOnly, farmer.reviews);

/* ── Admin (each section is gated by the admin's permissions) ── */
router.get('/admin/stats', staff(), admin.stats);
router.get('/admin/reports', staff('reports'), admin.reports);
router.get('/admin/users', staff('users', 'farmers'), admin.users);
router.get('/admin/users/:id', staff('users', 'farmers'), admin.userDetail);
router.patch('/admin/users/:id/status', staff('users'), validate(s.userStatusSchema), admin.setUserActive);
router.patch('/admin/farmers/:id/verification', staff('farmers'), validate(s.decisionSchema), admin.verifyFarmer);
router.get('/admin/products', staff('products'), admin.products);
router.get('/admin/products/:id', staff('products'), admin.getProduct);
router.put('/admin/products/:id', staff('products'), productForm, admin.updateProduct);
router.patch('/admin/products/:id/status', staff('products'), validate(s.decisionSchema), admin.setProductStatus);
router.delete('/admin/products/:id', staff('products'), admin.deleteProduct);
router.get('/admin/orders', staff('orders'), admin.orders);
router.get('/admin/complaints', staff('complaints'), admin.complaints);
router.patch('/admin/complaints/:id', staff('complaints'), validate(s.complaintUpdateSchema), admin.updateComplaint);
router.get('/admin/payments', staff('payments'), admin.payments);
router.patch('/admin/payments/:id/refund', staff('payments'), validate(s.refundSchema), admin.processRefund);
router.post('/categories', staff('categories'), categoryForm, admin.createCategory);
router.put('/categories/:id', staff('categories'), categoryForm, admin.updateCategory);
router.delete('/categories/:id', staff('categories'), admin.deleteCategory);

/* ── Admin team (super admin only) ───────────────────── */
router.get('/admin/admins', superAdmin, admin.listAdmins);
router.post('/admin/admins', superAdmin, validate(s.adminCreateSchema), admin.createAdmin);
router.patch('/admin/admins/:id', superAdmin, validate(s.adminUpdateSchema), admin.updateAdmin);
router.delete('/admin/admins/:id', superAdmin, admin.deleteAdmin);

export default router;
