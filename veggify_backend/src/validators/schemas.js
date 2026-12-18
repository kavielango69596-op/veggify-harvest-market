import { z } from 'zod';
import { ADMIN_PERMISSIONS } from '../models/User.js';

const phone = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number');
/** Strong password: 8+ chars with upper & lower case letters, a number and a symbol. */
const password = z.string().max(128)
  .min(8, 'Password must be at least 8 characters')
  .regex(/[a-z]/, 'Password needs a lowercase letter')
  .regex(/[A-Z]/, 'Password needs an uppercase letter')
  .regex(/\d/, 'Password needs a number')
  .regex(/[^A-Za-z0-9]/, 'Password needs a symbol (e.g. @ # $ !)');
const role = z.enum(['customer', 'farmer']);
const text = (min, label) => z.string().trim().min(min, `${label} is required`);
// multipart fields arrive as strings
const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);

export const registerSchema = z.object({
  name: text(2, 'Name'),
  email: z.email('Enter a valid email').toLowerCase(),
  phone,
  password,
  role,
});
export const loginSchema = z.object({ email: z.email('Enter a valid email').toLowerCase(), password: z.string().min(1, 'Password is required'), role });
export const googleSchema = z.object({ idToken: z.string().min(20, 'Missing Google token'), role, mode: z.enum(['login', 'register']) });
export const forgotSchema = z.object({ email: z.email('Enter a valid email').toLowerCase() });
export const resetSchema = z.object({ password });
const currentPassword = z.string().min(1, 'Current password is required');
export const verifyPasswordSchema = z.object({ currentPassword });
export const changePasswordSchema = z.object({ currentPassword: z.string().optional(), newPassword: password }); // Google-only accounts set their first password without one

export const profileSchema = z.object({ name: text(2, 'Name'), phone, gender: z.enum(['', 'male', 'female', 'other']).optional() });
export const addressSchema = z.object({
  label: text(1, 'Label'), fullName: text(2, 'Full name'), phone,
  line1: text(4, 'Address'), line2: z.string().trim().optional(),
  city: text(2, 'City'), state: text(2, 'State'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit pincode'),
  isDefault: z.boolean().default(false),
});
export const farmSchema = z.object({
  farmName: text(2, 'Farm name'), description: z.string().trim().max(600).default(''), farmSize: z.string().trim().default(''),
  address: text(4, 'Farm address'), city: text(2, 'City'), state: text(2, 'State'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit pincode'),
});

export const productSchema = z.object({
  name: text(2, 'Product name'),
  description: z.string().trim().min(20, 'Description must be at least 20 characters'),
  category: z.string().min(1, 'Category is required'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  discountPercent: z.coerce.number().min(0).max(90).default(0),
  unit: z.enum(['kg', 'g', 'litre', 'ml', 'piece', 'dozen', 'bunch']),
  stock: z.coerce.number().min(0, 'Stock cannot be negative'),
  harvestDate: z.coerce.date({ error: 'Harvest date is required' }).refine((d) => d <= new Date(), 'Harvest date cannot be in the future'),
  isOrganic: bool.default(false),
  isSeasonal: bool.default(false),
  isAvailable: bool.default(true),
  existingImages: z.string().default('[]').transform((v, ctx) => {
    try { const arr = JSON.parse(v); if (Array.isArray(arr)) return arr.map(String); } catch { /* handled below */ }
    ctx.addIssue({ code: 'custom', message: 'Invalid images' }); return z.NEVER;
  }),
});

export const checkoutSchema = z.object({
  items: z.array(z.object({ product: z.string().min(1), quantity: z.number().int().positive('Quantity must be at least 1') })).min(1, 'Your basket is empty').max(50),
  addressId: z.string().min(1, 'Select a delivery address'),
  paymentMethod: z.enum(['cod', 'online']),
});
export const cancelSchema = z.object({ reason: text(3, 'Reason').max(300) });
export const statusSchema = z.object({ status: z.enum(['accepted', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']), note: z.string().trim().max(300).optional() });

export const reviewSchema = z.object({
  targetType: z.enum(['product', 'farmer']), target: z.string().min(1), order: z.string().min(1),
  rating: z.number().int().min(1).max(5), comment: text(5, 'Review').max(1000),
});
export const complaintSchema = z.object({ order: z.string().min(1), subject: text(3, 'Subject').max(120), message: text(10, 'Message').max(2000) });

export const categorySchema = z.object({ name: text(2, 'Category name').max(40), removeImage: bool.default(false) });
export const decisionSchema = z.object({ status: z.enum(['approved', 'rejected']), reason: z.string().trim().max(300).optional() });
export const userStatusSchema = z.object({ isActive: z.boolean() });
export const complaintUpdateSchema = z.object({ status: z.enum(['open', 'in_review', 'resolved', 'rejected']), adminNote: z.string().trim().max(1000).default('') });
export const refundSchema = z.object({ action: z.enum(['approve', 'reject']) });

/** Password is checked only for accounts that have one; Google-only accounts confirm by typing DELETE. */
export const deleteAccountSchema = z.object({ password: z.string().max(128).optional(), confirm: z.literal('DELETE', { error: 'Type DELETE to confirm' }) });

const permissions = z.array(z.enum(ADMIN_PERMISSIONS)).min(1, 'Give at least one permission').transform((p) => [...new Set(p)]);
export const adminCreateSchema = z.object({
  name: text(2, 'Name'),
  email: z.email('Enter a valid email').toLowerCase(),
  phone: phone.optional().or(z.literal('').transform(() => undefined)),
  password,
  permissions,
});
export const adminUpdateSchema = z.object({ name: text(2, 'Name').optional(), permissions: permissions.optional(), isActive: z.boolean().optional() })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
