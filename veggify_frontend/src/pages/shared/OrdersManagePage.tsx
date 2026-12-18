import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { adminService } from '@/services/admin';
import { farmerService } from '@/services/farmer';
import { ORDER_STATUS, PAYMENT_STATUS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Input } from '@/components/ui/Field';
import { FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Pagination, Table, type Column } from '@/components/ui/Table';
import type { Order, Paginated } from '@/types';

const FILTERS = [{ value: '', label: 'All' }, ...Object.entries(ORDER_STATUS).map(([value, m]) => ({ value, label: m.label }))];

/** Order management table shared by the farmer (own orders) and admin (all orders) workspaces. */
export default function OrdersManagePage({ scope }: { scope: 'farmer' | 'admin' }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useDebounce(search);
  const isAdmin = scope === 'admin';

  const query = useQuery<Paginated<Order>>({
    queryKey: [isAdmin ? 'admin-orders' : 'farmer-orders', status, page, q],
    queryFn: () => isAdmin
      ? adminService.orders({ status, page, search: q })
      : farmerService.orders(status || undefined).then((items) => ({ items, total: items.length, page: 1, pages: 1 })),
    placeholderData: keepPreviousData,
  });

  const columns: Column<Order>[] = [
    { header: 'Order', cell: (o) => <span className="font-semibold">#{o.orderNumber}</span> },
    { header: 'Customer', cell: (o) => <><p className="font-medium">{o.customer.name}</p><p className="text-xs text-forest-900/50">{o.address.city}</p></> },
    ...(isAdmin ? [{ header: 'Farm', cell: (o: Order) => o.farmer.farm.farmName }] : []),
    { header: 'Items', cell: (o) => o.items.length },
    { header: 'Total', cell: (o) => <span className="font-semibold">{formatCurrency(o.total)}</span> },
    { header: 'Payment', cell: (o) => <StatusBadge meta={PAYMENT_STATUS[o.paymentStatus]} /> },
    { header: 'Status', cell: (o) => <StatusBadge meta={ORDER_STATUS[o.status]} /> },
    { header: 'Date', cell: (o) => <span className="text-forest-900/60">{formatDate(o.createdAt)}</span> },
  ];

  return (
    <>
      <PageHeader title="Orders" description={isAdmin ? 'Monitor every order across the marketplace.' : 'Accept, prepare and deliver customer orders.'}
        actions={isAdmin && <Input className="w-64" placeholder="Search order # or customer" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search orders" />} />
      <FilterTabs options={FILTERS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <QueryState query={query}>
        {(data) => data.items.length === 0 ? <EmptyState icon={<ClipboardList className="h-7 w-7" />} title="No orders found" /> : (
          <>
            <Table columns={columns} rows={data.items} onRowClick={(o) => navigate(`/${scope}/orders/${o._id}`)} />
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
