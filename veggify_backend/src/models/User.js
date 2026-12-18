import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/** Admin-panel sections a sub-admin can be granted. The super admin always has all of them. */
export const ADMIN_PERMISSIONS = ['users', 'farmers', 'products', 'categories', 'orders', 'complaints', 'payments', 'reports'];

const addressSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  fullName: { type: String, required: true, trim: true },
  phone: { type: String, required: true },
  line1: { type: String, required: true, trim: true },
  line2: { type: String, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  pincode: { type: String, required: true },
  isDefault: { type: Boolean, default: false },
});

const farmSchema = new mongoose.Schema({
  farmName: { type: String, trim: true },
  description: { type: String, trim: true },
  farmSize: { type: String, trim: true },
  address: { type: String, trim: true },
  city: { type: String, trim: true },
  state: { type: String, trim: true },
  pincode: String,
  verificationStatus: { type: String, enum: ['unsubmitted', 'pending', 'approved', 'rejected'], default: 'unsubmitted' },
  rejectionReason: String,
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: String,
  gender: { type: String, enum: ['', 'male', 'female', 'other'], default: '' },
  password: { type: String, select: false },
  hasPassword: { type: Boolean, default: false }, // false for Google-only accounts until they set one
  firebaseUid: { type: String, index: true, sparse: true },
  role: { type: String, enum: ['customer', 'farmer', 'admin'], default: 'customer', index: true },
  avatar: String,
  isActive: { type: Boolean, default: true },
  isSuperAdmin: { type: Boolean, default: false }, // the owner account: manages the admin team
  permissions: { type: [{ type: String, enum: ADMIN_PERMISSIONS }], default: undefined }, // sub-admins only
  deletedAt: Date, // set when a customer/farmer deletes their account (personal data is erased, records kept)
  addresses: { type: [addressSchema], default: [] },
  farm: { type: farmSchema, default: undefined },
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  tokenVersion: { type: Number, default: 0 }, // bump to invalidate every issued JWT
  loginAttempts: { type: Number, default: 0, select: false },
  lockUntil: { type: Date, select: false },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
}, {
  timestamps: true,
  toJSON: {
    transform: (_doc, ret) => {
      delete ret.password; delete ret.firebaseUid; delete ret.wishlist; delete ret.__v;
      delete ret.resetPasswordToken; delete ret.resetPasswordExpires; delete ret.tokenVersion; delete ret.loginAttempts; delete ret.lockUntil;
      return ret;
    },
  },
});

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.hasPassword = Boolean(this.password);
  if (this.password) this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.matchPassword = function matchPassword(candidate) {
  return this.password ? bcrypt.compare(candidate, this.password) : Promise.resolve(false);
};

/** Whether this user may use an admin-panel section. */
userSchema.methods.can = function can(permission) {
  return this.role === 'admin' && (this.isSuperAdmin || Boolean(this.permissions?.includes(permission)));
};

export const User = mongoose.model('User', userSchema);
