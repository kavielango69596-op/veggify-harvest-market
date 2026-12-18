import { api, del, get, patch, post, put } from '@/lib/api';
import type { Address, Complaint, Notification, Product, ReviewTarget, User } from '@/types';

export type AddressInput = Omit<Address, '_id'>;

export const accountService = {
  updateProfile: (data: FormData) => api.put<User>('/users/me', data).then((r) => r.data),
  updateFarm: (data: Record<string, string>) => put<User>('/users/me/farm', data),
  /** `password` is required for accounts that have one; `confirm` must be the word DELETE. */
  deleteAccount: (body: { password?: string; confirm: string }) => del<void>('/users/me', body),
  addAddress: (data: AddressInput) => post<User>('/users/me/addresses', data),
  updateAddress: (id: string, data: AddressInput) => put<User>(`/users/me/addresses/${id}`, data),
  deleteAddress: (id: string) => del<User>(`/users/me/addresses/${id}`),

  wishlist: () => get<Product[]>('/wishlist'),
  addToWishlist: (productId: string) => post<void>(`/wishlist/${productId}`),
  removeFromWishlist: (productId: string) => del<void>(`/wishlist/${productId}`),

  notifications: () => get<Notification[]>('/notifications'),
  markRead: (id: string) => patch<void>(`/notifications/${id}/read`),
  markAllRead: () => patch<void>('/notifications/read-all'),
  deleteNotification: (id: string) => del<void>(`/notifications/${id}`),
  clearNotifications: () => del<void>('/notifications'),

  complaints: () => get<Complaint[]>('/complaints'),
  createComplaint: (data: { order: string; subject: string; message: string }) => post<Complaint>('/complaints', data),

  reviewableOrder: (productId: string) => get<{ order: string | null }>(`/products/${productId}/review-order`),
  createReview: (data: { targetType: ReviewTarget; target: string; order: string; rating: number; comment: string }) =>
    post<void>('/reviews', data),
};
