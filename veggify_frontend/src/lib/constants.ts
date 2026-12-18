import type { AdminPermission, ComplaintStatus, OrderStatus, PaymentStatus, Unit, VerificationStatus, ApprovalStatus } from '@/types';

export type Tone = 'green' | 'lime' | 'amber' | 'red' | 'blue' | 'gray' | 'violet';
type Meta = { label: string; tone: Tone };

export const ORDER_STATUS: Record<OrderStatus, Meta> = {
  placed: { label: 'Order Placed', tone: 'blue' },
  accepted: { label: 'Accepted', tone: 'violet' },
  preparing: { label: 'Preparing', tone: 'amber' },
  out_for_delivery: { label: 'Out for Delivery', tone: 'lime' },
  delivered: { label: 'Delivered', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' },
};

/** Happy-path progression used by the timeline. */
export const ORDER_FLOW: OrderStatus[] = ['placed', 'accepted', 'preparing', 'out_for_delivery', 'delivered'];

/** The next step a farmer can move an order to. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  accepted: 'preparing',
  preparing: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

export const CUSTOMER_CANCELLABLE: OrderStatus[] = ['placed', 'accepted'];

export const PAYMENT_STATUS: Record<PaymentStatus, Meta> = {
  pending: { label: 'Pending', tone: 'amber' },
  paid: { label: 'Paid', tone: 'green' },
  failed: { label: 'Failed', tone: 'red' },
  refund_requested: { label: 'Refund requested', tone: 'violet' },
  refunded: { label: 'Refunded', tone: 'gray' },
};

export const COMPLAINT_STATUS: Record<ComplaintStatus, Meta> = {
  open: { label: 'Open', tone: 'amber' },
  in_review: { label: 'In review', tone: 'blue' },
  resolved: { label: 'Resolved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const VERIFICATION_STATUS: Record<VerificationStatus, Meta> = {
  unsubmitted: { label: 'Not submitted', tone: 'gray' },
  pending: { label: 'Pending review', tone: 'amber' },
  approved: { label: 'Verified', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const APPROVAL_STATUS: Record<ApprovalStatus, Meta> = {
  pending: { label: 'Pending', tone: 'amber' },
  approved: { label: 'Approved', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const UNITS: { value: Unit; label: string }[] = [
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'litre', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
  { value: 'piece', label: 'Piece' },
  { value: 'dozen', label: 'Dozen' },
  { value: 'bunch', label: 'Bunch' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

export const PAYMENT_METHOD_LABEL = { cod: 'Cash on Delivery', online: 'Online payment' } as const;

/** Sections a sub-admin can be given, in admin-panel order. */
export const ADMIN_PERMISSIONS: { value: AdminPermission; label: string; description: string }[] = [
  { value: 'users', label: 'Users', description: 'View, activate and deactivate customers and farmers' },
  { value: 'farmers', label: 'Farm verification', description: 'Approve or reject farm verification requests' },
  { value: 'products', label: 'Products', description: 'Review, edit and remove product listings' },
  { value: 'categories', label: 'Categories', description: 'Create, rename and delete categories' },
  { value: 'orders', label: 'Orders', description: 'View every order on the marketplace' },
  { value: 'complaints', label: 'Complaints', description: 'Respond to customer complaints' },
  { value: 'payments', label: 'Payments', description: 'View transactions and process refunds' },
  { value: 'reports', label: 'Reports', description: 'Sales, customer and farmer analytics' },
];

export const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
];
