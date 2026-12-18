import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, IndianRupee, Package, PackageCheck, ShoppingCart, Tractor, UserRound, Users } from 'lucide-react';
import { canAccess, useAuth } from '@/context/AuthContext';
import { adminService } from '@/services/admin';
import { PAYMENT_STATUS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { RevenueChart } from '@/components/common/RevenueChart';
import { PageHeader, StatCard, StatGrid, StatusBadge } from '@/components/ui/Display';
import { QueryState } from '@/components/ui/Feedback';
import { Table } from '@/components/ui/Table';

export default function AdminDashboard() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['admin-stats'], queryFn: adminService.stats });
  return (
    <>
      <PageHeader title="Marketplace overview" description="Everything happening on Veggify right now." />
      <QueryState query={query}>
        {(s) => (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { to: '/admin/farmers', count: s.pendingFarmers, label: 'farmer verification requests', icon: BadgeCheck, access: 'farmers' as const },
                { to: '/admin/products', count: s.pendingProducts, label: 'products awaiting approval', icon: PackageCheck, access: 'products' as const },
              ].filter((t) => canAccess(user, t.access)).map(({ to, count, label, icon: Icon }) => (
                <Link key={to} to={to} className="group flex items-center gap-4 rounded-3xl bg-lime-300 p-4 transition hover:bg-lime-200">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-900 text-lime-300"><Icon className="h-5 w-5" /></span>
                  <p className="flex-1"><span className="font-display text-2xl font-semibold">{count}</span> <span className="font-semibold">{label}</span></p>
                  <span className="text-sm font-bold group-hover:underline">Review →</span>
                </Link>
              ))}
            </div>
            <StatGrid className="xl:grid-cols-6">
              <StatCard accent label="Revenue" value={formatCurrency(s.totalRevenue)} icon={<IndianRupee className="h-5 w-5" />} />
              <StatCard label="Users" value={s.totalUsers} icon={<Users className="h-5 w-5" />} />
              <StatCard label="Farmers" value={s.totalFarmers} icon={<Tractor className="h-5 w-5" />} />
              <StatCard label="Customers" value={s.totalCustomers} icon={<UserRound className="h-5 w-5" />} />
              <StatCard label="Products" value={s.totalProducts} icon={<Package className="h-5 w-5" />} />
              <StatCard label="Orders" value={s.totalOrders} icon={<ShoppingCart className="h-5 w-5" />} />
            </StatGrid>
            <RevenueChart data={s.monthly} title="Revenue overview" />
            {canAccess(user, 'payments') && <div>
              <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">Recent transactions</h2><Link to="/admin/payments" className="text-sm font-bold text-forest-600 hover:underline">View all</Link></div>
              <Table rows={s.recentTransactions} columns={[
                { header: 'Order', cell: (t) => <span className="font-semibold">#{t.order.orderNumber}</span> },
                { header: 'Customer', cell: (t) => t.customer.name },
                { header: 'Farm', cell: (t) => t.farmer.farm.farmName },
                { header: 'Amount', cell: (t) => <span className="font-semibold">{formatCurrency(t.amount)}</span> },
                { header: 'Status', cell: (t) => <StatusBadge meta={PAYMENT_STATUS[t.status]} /> },
                { header: 'Date', cell: (t) => formatDate(t.createdAt) },
              ]} />
            </div>}
          </div>
        )}
      </QueryState>
    </>
  );
}
