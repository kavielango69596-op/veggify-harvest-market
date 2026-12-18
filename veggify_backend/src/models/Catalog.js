import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true },
  image: String,
}, { timestamps: true });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: ObjectId, ref: 'Category', required: true, index: true },
  farmer: { type: ObjectId, ref: 'User', required: true, index: true },
  images: { type: [String], default: [] },
  price: { type: Number, required: true, min: 0 },
  discountPercent: { type: Number, default: 0, min: 0, max: 90 },
  unit: { type: String, enum: ['kg', 'g', 'litre', 'ml', 'piece', 'dozen', 'bunch'], required: true },
  stock: { type: Number, required: true, min: 0 },
  harvestDate: { type: Date, required: true },
  isOrganic: { type: Boolean, default: false },
  isSeasonal: { type: Boolean, default: false },
  isAvailable: { type: Boolean, default: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  rejectionReason: String,
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  sold: { type: Number, default: 0 },
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['product', 'farmer'], required: true },
  product: { type: ObjectId, ref: 'Product', index: true },
  farmer: { type: ObjectId, ref: 'User', required: true, index: true },
  order: { type: ObjectId, ref: 'Order', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true },
}, { timestamps: true });

export const Category = mongoose.model('Category', categorySchema);
export const Product = mongoose.model('Product', productSchema);
export const Review = mongoose.model('Review', reviewSchema);
