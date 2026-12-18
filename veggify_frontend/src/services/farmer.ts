import { api, del, get, patch } from '@/lib/api';
import type { FarmerStats, Order, Product, Review, Transaction } from '@/types';

export const farmerService = {
  stats: () => get<FarmerStats>('/farmer/stats'),
  products: () => get<Product[]>('/farmer/products'),
  product: (id: string) => get<Product>(`/farmer/products/${id}`),
  createProduct: (data: FormData) => api.post<Product>('/farmer/products', data).then((r) => r.data),
  updateProduct: (id: string, data: FormData) => api.put<Product>(`/farmer/products/${id}`, data).then((r) => r.data),
  deleteProduct: (id: string) => del<void>(`/farmer/products/${id}`),
  setAvailability: (id: string, isAvailable: boolean) => patch<Product>(`/farmer/products/${id}/availability`, { isAvailable }),
  orders: (status?: string) => get<Order[]>('/farmer/orders', { status }),
  transactions: () => get<Transaction[]>('/farmer/transactions'),
  reviews: () => get<Review[]>('/farmer/reviews'),
};
