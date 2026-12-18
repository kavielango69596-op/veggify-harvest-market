import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Hourglass, IndianRupee } from 'lucide-react';
import { farmerService } from '@/services/farmer';
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { RevenueChart } from '@/components/common/RevenueChart';
import { PageHeader, StatCard, StatGrid, StatusBadge } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Table, type Column } from '@/components/ui/Table';
import type { Transaction } from '@/types';

const columns: Column<Transaction>[] = [
  { header: 'Order', cell: (t) => <span className="font-semibold">#{t.order.orderNumber}</span> },
  { header: 'Customer', cell: (t) => t.customer.name },
  { header: 'Method', cell: (t) => PAYMENT_METHOD_LABEL[t.method] },
  { header: 'Amount', cell: (t) => <span className="font-semibold">{formatCurrency(t.amount)}</span> },
  { header: 'Status', cell: (t) => <StatusBadge meta={PAYMENT_STATUS[t.status]} /> },
  { header: 'Date', cell: (t) => formatDate(t.createdAt) },
];

export default function Earnings() {
  const stats = useQuery({ queryKey: ['farmer-stats'], queryFn: farmerService.stats });
  const transactions = useQuery({ queryKey: ['farmer-transactions'], queryFn: farmerService.transactions });
  return (
    <>
      <PageHeader title="Earnings & sales" description="Track what you've earned and what's on the way." />
      <QueryState query={stats}>
        {(s) => (
          <div className="space-y-6">
            <StatGrid>
              <StatCard accent label="Total earnings" value={formatCurrency(s.totalEarnings)} icon={<IndianRupee className="h-5 w-5" />} />
              <StatCard label="Completed sales" value={s.completedOrders} icon={<CheckCircle2 className="h-5 w-5" />} />
              <StatCard label="Pending payments" value={formatCurrency(s.pendingPayments)} icon={<Hourglass className="h-5 w-5" />} hint="COD & in-transit orders" />
            </StatGrid>
            <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <RevenueChart data={s.monthly} title="Sales report" />
              <div className="card p-5 sm:p-6">
                <h3 className="mb-4 text-xl font-semibold">Top products</h3>
                {s.topProducts.length === 0 ? <p className="py-10 text-center text-sm text-forest-900/50">No sales yet.</p> : (
                  <ol className="space-y-3">
                    {s.topProducts.map((p, i) => (
                      <li key={p.name} className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-xl bg-lime-200 text-sm font-bold">{i + 1}</span>
                        <span className="flex-1"><span className="block font-semibold">{p.name}</span><span className="text-xs text-forest-900/50">{p.sold} sold</span></span>
                        <span className="font-bold">{formatCurrency(p.revenue)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        )}
      </QueryState>
      <h2 className="mt-10 mb-4 text-2xl font-semibold">Transaction history</h2>
      <QueryState query={transactions}>
        {(list) => list.length === 0 ? <EmptyState title="No transactions yet" /> : <Table columns={columns} rows={list} />}
      </QueryState>
    </>
  );
}
