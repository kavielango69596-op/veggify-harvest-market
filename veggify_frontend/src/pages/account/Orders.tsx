import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Package } from 'lucide-react';
import { orderService } from '@/services/orders';
import { ORDER_STATUS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ButtonLink } from '@/components/ui/Button';
import { FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';

const FILTERS = [
  { value: '', label: 'All orders' },
  { value: 'active', label: 'In progress' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function Orders() {
  const [status, setStatus] = useState('');
  const query = useQuery({ queryKey: ['orders', status], queryFn: () => orderService.mine(status || undefined) });

  return (
    <>
      <PageHeader title="My orders" description="Track deliveries and revisit past harvests." />
      <FilterTabs options={FILTERS} value={status} onChange={setStatus} />
      <QueryState query={query}>
        {(orders) => orders.length === 0 ? (
          <EmptyState icon={<Package className="h-7 w-7" />} title="No orders here yet" action={<ButtonLink to="/products">Browse produce</ButtonLink>} />
        ) : (
          <div className="space-y-3">
            {orders.map((o) => (
              <Link key={o._id} to={`/account/orders/${o._id}`} className="card group flex flex-col gap-4 p-4 transition hover:bg-white sm:flex-row sm:items-center sm:p-5">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((i) => <img key={i.product} src={i.image} alt="" className="h-14 w-14 rounded-2xl border-2 border-white bg-sand object-cover" />)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-semibold">#{o.orderNumber}</p>
                  <p className="truncate text-sm text-forest-900/55">{o.farmer.farm.farmName} · {o.items.length} item{o.items.length > 1 ? 's' : ''} · {formatDate(o.createdAt)}</p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <StatusBadge meta={ORDER_STATUS[o.status]} />
                  <p className="font-bold">{formatCurrency(o.total)}</p>
                  <ChevronRight className="h-5 w-5 text-forest-900/30 transition group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </QueryState>
    </>
  );
}
