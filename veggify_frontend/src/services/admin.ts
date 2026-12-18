import { api, del, get, patch, post } from '@/lib/api';
import type {
  AdminPermission, AdminReports, AdminStats, ApprovalStatus, Category, Complaint, ComplaintStatus, Order, Paginated, Product, Transaction, User,
} from '@/types';

type AdminInput = { name: string; email: string; phone?: string; password: string; permissions: AdminPermission[] };
type ListQuery = Partial<{ role: string; status: string; search: string; farmer: string; page: number }>;

export const adminService = {
  stats: () => get<AdminStats>('/admin/stats'),
  reports: () => get<AdminReports>('/admin/reports'),

  users: (q: ListQuery) => get<Paginated<User>>('/admin/users', q),
  user: (id: string) => get<User & { stats?: { orders: number; products: number; spent: number; earned: number } }>(`/admin/users/${id}`),
  setUserActive: (id: string, isActive: boolean) => patch<User>(`/admin/users/${id}/status`, { isActive }),
  verifyFarmer: (id: string, status: 'approved' | 'rejected', reason?: string) =>
    patch<User>(`/admin/farmers/${id}/verification`, { status, reason }),

  products: (q: ListQuery) => get<Paginated<Product>>('/admin/products', q),
  product: (id: string) => get<Product>(`/admin/products/${id}`),
  updateProduct: (id: string, data: FormData) => api.put<Product>(`/admin/products/${id}`, data).then((r) => r.data),
  setProductStatus: (id: string, status: ApprovalStatus, reason?: string) => patch<Product>(`/admin/products/${id}/status`, { status, reason }),
  deleteProduct: (id: string) => del<void>(`/admin/products/${id}`),

  orders: (q: ListQuery) => get<Paginated<Order>>('/admin/orders', q),
  complaints: (q: ListQuery) => get<Complaint[]>('/admin/complaints', q),
  updateComplaint: (id: string, status: ComplaintStatus, adminNote: string) => patch<Complaint>(`/admin/complaints/${id}`, { status, adminNote }),

  payments: (q: ListQuery) => get<Paginated<Transaction>>('/admin/payments', q),
  processRefund: (id: string, action: 'approve' | 'reject') => patch<Transaction>(`/admin/payments/${id}/refund`, { action }),

  admins: () => get<User[]>('/admin/admins'),
  createAdmin: (data: AdminInput) => post<User>('/admin/admins', data),
  updateAdmin: (id: string, data: Partial<Pick<AdminInput, 'name' | 'permissions'>> & { isActive?: boolean }) => patch<User>(`/admin/admins/${id}`, data),
  deleteAdmin: (id: string) => del<void>(`/admin/admins/${id}`),

  createCategory: (data: FormData) => api.post<Category>('/categories', data).then((r) => r.data),
  updateCategory: (id: string, data: FormData) => api.put<Category>(`/categories/${id}`, data).then((r) => r.data),
  deleteCategory: (id: string) => del<void>(`/categories/${id}`),
};
