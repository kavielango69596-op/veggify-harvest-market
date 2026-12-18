import { get, patch, post } from '@/lib/api';
import type { CheckoutResponse, Order, OrderStatus, PaymentMethod } from '@/types';

type CheckoutPayload = {
  items: { product: string; quantity: number }[];
  addressId: string;
  paymentMethod: PaymentMethod;
};

export const orderService = {
  /** Backend validates stock, recalculates prices and splits the cart into one order per farmer. Online orders are confirmed as paid. */
  checkout: (payload: CheckoutPayload) => post<CheckoutResponse>('/orders', payload),
  mine: (status?: string) => get<Order[]>('/orders', { status }),
  /** Shared detail endpoint — authorised for the owning customer, the owning farmer and admins. */
  detail: (id: string) => get<Order>(`/orders/${id}`),
  cancel: (id: string, reason: string) => patch<Order>(`/orders/${id}/cancel`, { reason }),
  updateStatus: (id: string, status: OrderStatus, note?: string) => patch<Order>(`/farmer/orders/${id}/status`, { status, note }),
};
