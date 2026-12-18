import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;
const ORDER_STATUSES = ['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refund_requested', 'refunded'];

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  customer: { type: ObjectId, ref: 'User', required: true, index: true },
  farmer: { type: ObjectId, ref: 'User', required: true, index: true },
  items: [{
    _id: false,
    product: { type: ObjectId, ref: 'Product', required: true },
    name: String,
    image: String,
    price: Number, // effective unit price at purchase
    quantity: Number,
    unit: String,
    reviewed: { type: Boolean, default: false },
  }],
  subtotal: Number,
  discount: Number,
  total: Number,
  address: { label: String, fullName: String, phone: String, line1: String, line2: String, city: String, state: String, pincode: String },
  paymentMethod: { type: String, enum: ['cod', 'online'], required: true },
  paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
  status: { type: String, enum: ORDER_STATUSES, default: 'placed', index: true },
  statusHistory: [{ _id: false, status: String, at: { type: Date, default: Date.now }, note: String }],
  cancelReason: String,
  farmerReviewed: { type: Boolean, default: false },
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
  order: { type: ObjectId, ref: 'Order', required: true, unique: true },
  customer: { type: ObjectId, ref: 'User', required: true },
  farmer: { type: ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true },
  method: { type: String, enum: ['cod', 'online'], required: true },
  status: { type: String, enum: PAYMENT_STATUSES, default: 'pending', index: true },
  paymentRef: String, // reference shown to customer/admin for online payments
}, { timestamps: true });

const complaintSchema = new mongoose.Schema({
  order: { type: ObjectId, ref: 'Order', required: true },
  customer: { type: ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  status: { type: String, enum: ['open', 'in_review', 'resolved', 'rejected'], default: 'open', index: true },
  adminNote: String,
}, { timestamps: true });

const notificationSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['order', 'payment', 'delivery', 'system'], default: 'system' },
  link: String,
  read: { type: Boolean, default: false },
}, { timestamps: true });

/** Fallback image storage when Cloudinary is not configured. */
const imageSchema = new mongoose.Schema({ data: Buffer, contentType: String }, { timestamps: true });

export const Order = mongoose.model('Order', orderSchema);
export const Transaction = mongoose.model('Transaction', transactionSchema);
export const Complaint = mongoose.model('Complaint', complaintSchema);
export const Notification = mongoose.model('Notification', notificationSchema);
export const Image = mongoose.model('Image', imageSchema);
