import { useQuery } from '@tanstack/react-query';
import { IndianRupee, Repeat, UserPlus, Users } from 'lucide-react';
import { adminService } from '@/services/admin';
import { ORDER_STATUS } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { RevenueChart } from '@/components/common/RevenueChart';
import { PageHeader, StatCard, StatGrid, Stars } from '@/components/ui/Display';
import { QueryState } from '@/components/ui/Feedback';
import { Table } from '@/components/ui/Table';

const BAR_COLORS: Record<string, string> = { blue: 'bg-sky-400', violet: 'bg-violet-400', amber: 'bg-amber-400', lime: 'bg-lime-400', green: 'bg-forest-500', red: 'bg-red-400', gray: 'bg-stone-400' };

export default function AdminReports() {
  const query = useQuery({ queryKey: ['admin-reports'], queryFn: adminService.reports });
  return (
    <>
      <PageHeader title="Reports & analytics" description="Sales, product, farmer and customer performance." />
      <QueryState query={query}>
        {(r) => {
          const maxStatus = Math.max(1, ...r.ordersByStatus.map((s) => s.count));
          const totalOrders = r.ordersByStatus.reduce((n, s) => n + s.count, 0);
          return (
            <div className="space-y-6">
              <StatGrid className="md:grid-cols-4">
                <StatCard label="Customers" value={r.customers.total} icon={<Users className="h-5 w-5" />} />
                <StatCard label="New this month" value={r.customers.newThisMonth} icon={<UserPlus className="h-5 w-5" />} />
                <StatCard label="Repeat buyers" value={r.customers.repeatBuyers} icon={<Repeat className="h-5 w-5" />} />
                <StatCard accent label="Avg. order value" value={formatCurrency(r.customers.averageOrderValue)} icon={<IndianRupee className="h-5 w-5" />} />
              </StatGrid>
              <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                <RevenueChart data={r.monthly} title="Monthly revenue" />
                <div className="card p-5 sm:p-6">
                  <h3 className="text-xl font-semibold">Order statistics</h3>
                  <p className="mb-5 text-sm text-forest-900/55">{totalOrders} orders in total</p>
                  <ul className="space-y-3.5">
                    {r.ordersByStatus.map((s) => (
                      <li key={s.status}>
                        <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{ORDER_STATUS[s.status].label}</span><span className="font-bold">{s.count}</span></div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-forest-900/6">
                          <div className={`h-full rounded-full ${BAR_COLORS[ORDER_STATUS[s.status].tone]}`} style={{ width: `${(s.count / maxStatus) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="grid gap-6 xl:grid-cols-2">
                <div>
                  <h2 className="mb-4 text-2xl font-semibold">Product performance</h2>
                  <Table rows={r.topProducts.map((p, i) => ({ ...p, _id: String(i) }))} columns={[
                    { header: 'Product', cell: (p) => <><p className="font-semibold">{p.name}</p><p className="text-xs text-forest-900/50">{p.farmName}</p></> },
                    { header: 'Sold', cell: (p) => p.sold },
                    { header: 'Revenue', cell: (p) => <span className="font-semibold">{formatCurrency(p.revenue)}</span> },
                  ]} />
                </div>
                <div>
                  <h2 className="mb-4 text-2xl font-semibold">Farmer performance</h2>
                  <Table rows={r.topFarmers.map((f, i) => ({ ...f, _id: String(i) }))} columns={[
                    { header: 'Farm', cell: (f) => <><p className="font-semibold">{f.farmName}</p><p className="text-xs text-forest-900/50">{f.name}</p></> },
                    { header: 'Orders', cell: (f) => f.orders },
                    { header: 'Rating', cell: (f) => <Stars value={f.rating} /> },
                    { header: 'Revenue', cell: (f) => <span className="font-semibold">{formatCurrency(f.revenue)}</span> },
                  ]} />
                </div>
              </div>
            </div>
          );
        }}
      </QueryState>
    </>
  );
}
