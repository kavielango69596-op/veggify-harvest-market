/** Shared domain types — these mirror the backend API contract (see README). */

export type Role = 'customer' | 'farmer' | 'admin';
/** Admin-panel sections a sub-admin can be granted (mirrors the backend list). */
export type AdminPermission = 'users' | 'farmers' | 'products' | 'categories' | 'orders' | 'complaints' | 'payments' | 'reports';
export type VerificationStatus = 'unsubmitted' | 'pending' | 'approved' | 'rejected';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type Unit = 'kg' | 'g' | 'litre' | 'ml' | 'piece' | 'dozen' | 'bunch';
export type OrderStatus = 'placed' | 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cod' | 'online';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refund_requested' | 'refunded';
export type ComplaintStatus = 'open' | 'in_review' | 'resolved' | 'rejected';
export type NotificationType = 'order' | 'payment' | 'delivery' | 'system';
export type ReviewTarget = 'product' | 'farmer';

export interface Address {
  _id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface Farm {
  farmName: string;
  description?: string;
  farmSize?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  rating: number;
  reviewCount: number;
}

export type Gender = '' | 'male' | 'female' | 'other';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  gender?: Gender;
  role: Role;
  avatar?: string;
  isActive: boolean;
  /** False for Google-only accounts that have not set a password yet. */
  hasPassword: boolean;
  /** Admins only: the owner account that manages the admin team. */
  isSuperAdmin?: boolean;
  /** Sub-admins only: the panel sections they can use. */
  permissions?: AdminPermission[];
  createdAt: string;
  addresses: Address[];
  farm?: Farm;
}

/** Lightweight farmer shape embedded in products, orders and listings. */
export interface FarmerSummary {
  _id: string;
  name: string;
  avatar?: string;
  phone?: string;
  farm: Pick<Farm, 'farmName' | 'city' | 'state' | 'verificationStatus' | 'rating' | 'reviewCount' | 'description'>;
  productCount?: number;
  /** Set by the farmer list when ranked by the shopper's city. */
  isNear?: boolean;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  productCount?: number;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  category: Category;
  farmer: FarmerSummary;
  images: string[];
  price: number;
  discountPercent: number;
  unit: Unit;
  stock: number;
  harvestDate: string;
  isOrganic: boolean;
  isSeasonal: boolean;
  isAvailable: boolean;
  status: ApprovalStatus;
  rejectionReason?: string;
  rating: number;
  reviewCount: number;
  sold: number;
  createdAt: string;
}

export interface OrderItem {
  product: string;
  name: string;
  image?: string;
  price: number;
  quantity: number;
  unit: Unit;
  reviewed: boolean;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customer: Pick<User, '_id' | 'name' | 'email' | 'phone'>;
  farmer: FarmerSummary;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  address: Omit<Address, '_id' | 'isDefault'>;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  statusHistory: StatusEvent[];
  cancelReason?: string;
  farmerReviewed: boolean;
  createdAt: string;
}

export interface Transaction {
  _id: string;
  order: Pick<Order, '_id' | 'orderNumber'>;
  customer: Pick<User, '_id' | 'name'>;
  farmer: Pick<FarmerSummary, '_id' | 'name' | 'farm'>;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paymentRef?: string;
  createdAt: string;
}

export interface Review {
  _id: string;
  user: Pick<User, '_id' | 'name' | 'avatar'>;
  targetType: ReviewTarget;
  product?: Pick<Product, '_id' | 'name'>;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Notification {
  _id: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface Complaint {
  _id: string;
  order: Pick<Order, '_id' | 'orderNumber'>;
  customer: Pick<User, '_id' | 'name' | 'email'>;
  subject: string;
  message: string;
  status: ComplaintStatus;
  adminNote?: string;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface MonthlyPoint {
  month: string; // e.g. "Jan 2026"
  revenue: number;
  orders: number;
}

export interface FarmerStats {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalEarnings: number;
  pendingPayments: number;
  monthly: MonthlyPoint[];
  topProducts: { name: string; sold: number; revenue: number }[];
  recentOrders: Order[];
}

export interface AdminStats {
  totalUsers: number;
  totalFarmers: number;
  totalCustomers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  pendingFarmers: number;
  pendingProducts: number;
  monthly: MonthlyPoint[];
  recentTransactions: Transaction[];
}

export interface AdminReports {
  monthly: MonthlyPoint[];
  topProducts: { name: string; farmName: string; sold: number; revenue: number }[];
  topFarmers: { name: string; farmName: string; orders: number; revenue: number; rating: number }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
  customers: { total: number; newThisMonth: number; repeatBuyers: number; averageOrderValue: number };
}

export interface CartItem {
  productId: string;
  name: string;
  image?: string;
  price: number; // effective unit price shown at add time — backend recalculates
  unit: Unit;
  stock: number;
  quantity: number;
  farmerId: string;
  farmName: string;
}

export interface CheckoutResponse {
  orders: Order[];
}
