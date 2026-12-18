import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, IndianRupee, Package, Plus, ShoppingCart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { farmerService } from '@/services/farmer';
import { ORDER_STATUS } from '@/lib/constants';
import { formatCurrency, timeAgo } from '@/lib/utils';
import { RevenueChart } from '@/components/common/RevenueChart';
import { ButtonLink } from '@/components/ui/Button';
import { PageHeader, StatCard, StatGrid, StatusBadge } from '@/components/ui/Display';
import { QueryState } from '@/components/ui/Feedback';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['farmer-stats'], queryFn: farmerService.stats });
  const verified = user?.farm?.verificationStatus === 'approved';
  return (
    <>
      <PageHeader title="Farm overview" description="Your sales, orders and harvest at a glance."
        actions={verified && <ButtonLink to="/farmer/products/new"><Plus className="h-4 w-4" />Add product</ButtonLink>} />
      <QueryState query={query}>
        {(s) => (
          <div className="space-y-6">
            <StatGrid className="lg:grid-cols-5">
              <StatCard accent label="Total earnings" value={formatCurrency(s.totalEarnings)} icon={<IndianRupee className="h-5 w-5" />} hint={`${formatCurrency(s.pendingPayments)} pending`} />
              <StatCard label="Products" value={s.totalProducts} icon={<Package className="h-5 w-5" />} />
              <StatCard label="Total orders" value={s.totalOrders} icon={<ShoppingCart className="h-5 w-5" />} />
              <StatCard label="Pending orders" value={s.pendingOrders} icon={<Clock className="h-5 w-5" />} />
              <StatCard label="Completed" value={s.completedOrders} icon={<CheckCircle2 className="h-5 w-5" />} />
            </StatGrid>
            <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <RevenueChart data={s.monthly} />
              <div className="card p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold">Recent orders</h3><Link to="/farmer/orders" className="text-sm font-bold text-forest-600 hover:underline">View all</Link></div>
                {s.recentOrders.length === 0 ? <p className="py-10 text-center text-sm text-forest-900/50">No orders yet.</p> : (
                  <ul className="space-y-2">
                    {s.recentOrders.map((o) => (
                      <li key={o._id}>
                        <Link to={`/farmer/orders/${o._id}`} className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-lime-50">
                          <div className="min-w-0 flex-1"><p className="truncate font-semibold">{o.customer.name}</p><p className="text-xs text-forest-900/50">#{o.orderNumber} · {timeAgo(o.createdAt)}</p></div>
                          <div className="text-right"><p className="text-sm font-bold">{formatCurrency(o.total)}</p><StatusBadge meta={ORDER_STATUS[o.status]} /></div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </QueryState>
    </>
  );
}
