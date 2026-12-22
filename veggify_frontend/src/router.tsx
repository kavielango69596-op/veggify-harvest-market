import { lazy, Suspense, type ComponentType, type ReactElement } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import {
  BadgeCheck, Bell, ClipboardList, CreditCard, IndianRupee, LayoutDashboard, LayoutGrid, LifeBuoy, LineChart, Package, ShieldCheck, Star, UserRound, Users,
} from 'lucide-react';
import { AccountLayout } from '@/components/layout/AccountLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { DashboardLayout, type NavItem } from '@/components/layout/DashboardLayout';
import { ProtectedRoute, RequireAccess } from '@/components/layout/ProtectedRoute';
import type { Access } from '@/context/AuthContext';
import { RouteError } from '@/components/layout/RouteError';
import { ScrollToTop, StoreLayout } from '@/components/layout/StoreLayout';
import { PageLoader } from '@/components/ui/Feedback';

/** Code-split every page so each role only downloads what it uses. */
const page = (loader: () => Promise<{ default: ComponentType<any> }>, props: Record<string, unknown> = {}) => {
  const Page = lazy(loader);
  return <Suspense fallback={<PageLoader />}><Page {...props} /></Suspense>;
};

const FARMER_NAV: NavItem[] = [
  { to: '/farmer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/farmer/products', label: 'Products', icon: Package },
  { to: '/farmer/orders', label: 'Orders', icon: ClipboardList },
  { to: '/farmer/earnings', label: 'Earnings', icon: IndianRupee },
  { to: '/farmer/reviews', label: 'Reviews', icon: Star },
  { to: '/farmer/notifications', label: 'Notifications', icon: Bell },
  { to: '/farmer/profile', label: 'Profile', icon: UserRound },
];

/** `access` hides the link (and gates the page below) for sub-admins without that permission. */
const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users, access: 'users' },
  { to: '/admin/farmers', label: 'Verification', icon: BadgeCheck, access: 'farmers' },
  { to: '/admin/products', label: 'Products', icon: Package, access: 'products' },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid, access: 'categories' },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList, access: 'orders' },
  { to: '/admin/complaints', label: 'Complaints', icon: LifeBuoy, access: 'complaints' },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard, access: 'payments' },
  { to: '/admin/reports', label: 'Reports', icon: LineChart, access: 'reports' },
  { to: '/admin/team', label: 'Admin team', icon: ShieldCheck, access: 'superAdmin' },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/profile', label: 'Profile', icon: UserRound },
];

/** Admin page that only renders for admins allowed into that section. */
const gated = (access: Access, element: ReactElement) => <RequireAccess access={access}>{element}</RequireAccess>;

const orderDetail = () => import('@/pages/shared/OrderDetailPage');
const notifications = () => import('@/pages/shared/NotificationsPage');
const ordersManage = () => import('@/pages/shared/OrdersManagePage');
const productEditor = () => import('@/pages/shared/ProductEditorPage');

export const router = createBrowserRouter([
  {
    element: <><ScrollToTop /><Outlet /></>,
    errorElement: <RouteError />,
    children: [
      {
        element: <StoreLayout />,
        children: [
          { index: true, element: page(() => import('@/pages/store/Home')) },
          { path: 'products', element: page(() => import('@/pages/store/Shop')) },
          { path: 'products/:id', element: page(() => import('@/pages/store/ProductDetail')) },
          { path: 'farmers/:id', element: page(() => import('@/pages/store/FarmerProfile')) },
          {
            // Farmers and admins don't shop, so the basket is for guests and customers only
            element: <ProtectedRoute roles={['customer']} allowGuest />,
            children: [{ path: 'cart', element: page(() => import('@/pages/store/Cart')) }],
          },
          {
            element: <ProtectedRoute roles={['customer']} />,
            children: [
              { path: 'checkout', element: page(() => import('@/pages/store/Checkout')) },
              {
                path: 'account',
                element: <AccountLayout />,
                children: [
                  { index: true, element: <Navigate to="orders" replace /> },
                  { path: 'orders', element: page(() => import('@/pages/account/Orders')) },
                  { path: 'orders/:id', element: page(orderDetail) },
                  { path: 'wishlist', element: page(() => import('@/pages/account/Wishlist')) },
                  { path: 'addresses', element: page(() => import('@/pages/account/Addresses')) },
                  { path: 'notifications', element: page(notifications) },
                  { path: 'support', element: page(() => import('@/pages/account/Support')) },
                  { path: 'profile', element: page(() => import('@/pages/account/Profile')) },
                ],
              },
            ],
          },
          { path: '*', element: page(() => import('@/pages/store/NotFound')) },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: page(() => import('@/pages/auth/Login')) },
          { path: 'register', element: page(() => import('@/pages/auth/Register')) },
          { path: 'forgot-password', element: page(() => import('@/pages/auth/ForgotPassword')) },
          { path: 'reset-password/:token', element: page(() => import('@/pages/auth/ResetPassword')) },
        ],
      },
      {
        path: 'farmer',
        element: <ProtectedRoute roles={['farmer']} />,
        children: [{
          element: <DashboardLayout items={FARMER_NAV} />,
          children: [
            { index: true, element: page(() => import('@/pages/farmer/Dashboard')) },
            { path: 'products', element: page(() => import('@/pages/farmer/Products')) },
            { path: 'products/new', element: page(productEditor, { scope: 'farmer' }) },
            { path: 'products/:id/edit', element: page(productEditor, { scope: 'farmer' }) },
            { path: 'orders', element: page(ordersManage, { scope: 'farmer' }) },
            { path: 'orders/:id', element: page(orderDetail) },
            { path: 'earnings', element: page(() => import('@/pages/farmer/Earnings')) },
            { path: 'reviews', element: page(() => import('@/pages/farmer/Reviews')) },
            { path: 'notifications', element: page(notifications) },
            { path: 'profile', element: page(() => import('@/pages/farmer/Profile')) },
          ],
        }],
      },
      {
        path: 'admin',
        element: <ProtectedRoute roles={['admin']} />,
        children: [{
          element: <DashboardLayout items={ADMIN_NAV} />,
          children: [
            { index: true, element: page(() => import('@/pages/admin/Dashboard')) },
            { path: 'users', element: gated('users', page(() => import('@/pages/admin/Users'))) },
            { path: 'farmers', element: gated('farmers', page(() => import('@/pages/admin/Farmers'))) },
            { path: 'products', element: gated('products', page(() => import('@/pages/admin/Products'))) },
            { path: 'products/:id/edit', element: gated('products', page(productEditor, { scope: 'admin' })) },
            { path: 'categories', element: gated('categories', page(() => import('@/pages/admin/Categories'))) },
            { path: 'orders', element: gated('orders', page(ordersManage, { scope: 'admin' })) },
            { path: 'orders/:id', element: page(orderDetail) },
            { path: 'complaints', element: gated('complaints', page(() => import('@/pages/admin/Complaints'))) },
            { path: 'payments', element: gated('payments', page(() => import('@/pages/admin/Payments'))) },
            { path: 'reports', element: gated('reports', page(() => import('@/pages/admin/Reports'))) },
            { path: 'team', element: gated('superAdmin', page(() => import('@/pages/admin/Team'))) },
            { path: 'notifications', element: page(notifications) },
            { path: 'profile', element: page(() => import('@/pages/admin/Profile')) },
          ],
        }],
      },
    ],
  },
]);
