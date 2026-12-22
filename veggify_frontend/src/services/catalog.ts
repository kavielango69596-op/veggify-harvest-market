import { get } from '@/lib/api';
import type { Category, FarmerSummary, Paginated, Product, Review } from '@/types';

export type ProductQuery = Partial<{
  search: string; category: string; minPrice: number; maxPrice: number; location: string;
  organic: boolean; seasonal: boolean; offers: boolean; farmer: string; sort: string; page: number; limit: number;
}>;

export const catalogService = {
  products: (q: ProductQuery = {}) => get<Paginated<Product>>('/products', q),
  product: (id: string) => get<Product>(`/products/${id}`),
  productReviews: (id: string) => get<Review[]>(`/products/${id}/reviews`),
  categories: () => get<Category[]>('/categories'),
  /** `near` is the shopper's city: local farmers come first (flagged `isNear`), the rest still follow. */
  farmers: (q: { near?: string; limit?: number } = {}) => get<FarmerSummary[]>('/farmers', q),
  farmer: (id: string) => get<FarmerSummary>(`/farmers/${id}`),
  farmerReviews: (id: string) => get<Review[]>(`/farmers/${id}/reviews`),
};
