import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { adminService } from '@/services/admin';
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Pagination, Table, type Column } from '@/components/ui/Table';
import type { Transaction } from '@/types';

const TABS = [{ value: '', label: 'All' }, ...Object.entries(PAYMENT_STATUS).map(([value, m]) => ({ value, label: m.label }))];

export default function AdminPayments() {
  const confirm = useConfirm();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ['admin-payments', status, page], queryFn: () => adminService.payments({ status, page }), placeholderData: keepPreviousData });
  const refund = useApiMutation(({ id, action }: { id: string; action: 'approve' | 'reject' }) => adminService.processRefund(id, action), {
    success: 'Refund processed', invalidate: [['admin-payments'], ['admin-stats']],
  });

  const onRefund = async (t: Transaction, action: 'approve' | 'reject') => {
    const ok = await confirm({
      title: action === 'approve' ? 'Approve refund?' : 'Reject refund?',
      message: action === 'approve' ? `${formatCurrency(t.amount)} will be marked as refunded to ${t.customer.name}.` : 'The customer will be notified that the refund was declined.',
      confirmText: action === 'approve' ? 'Refund' : 'Reject', danger: action === 'reject',
    });
    if (ok) refund.mutate({ id: t._id, action });
  };

  const columns: Column<Transaction>[] = [
    { header: 'Order', cell: (t) => <Link to={`/admin/orders/${t.order._id}`} className="font-semibold hover:underline">#{t.order.orderNumber}</Link> },
    { header: 'Customer', cell: (t) => t.customer.name },
    { header: 'Farm', cell: (t) => t.farmer.farm.farmName },
    { header: 'Method', cell: (t) => <><p>{PAYMENT_METHOD_LABEL[t.method]}</p>{t.paymentRef && <p className="text-xs text-forest-900/45">{t.paymentRef}</p>}</> },
    { header: 'Amount', cell: (t) => <span className="font-semibold">{formatCurrency(t.amount)}</span> },
    { header: 'Status', cell: (t) => <StatusBadge meta={PAYMENT_STATUS[t.status]} /> },
    { header: 'Date', cell: (t) => formatDate(t.createdAt) },
    { header: '', className: 'text-right', cell: (t) => t.status === 'refund_requested' && (
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="ghost" onClick={() => onRefund(t, 'reject')}>Reject</Button>
        <Button size="sm" onClick={() => onRefund(t, 'approve')}>Refund</Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Payments" description="Transactions, payment statuses and refund requests." />
      <FilterTabs options={TABS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <QueryState query={query}>
        {(data) => data.items.length === 0 ? <EmptyState icon={<CreditCard className="h-7 w-7" />} title="No transactions" /> : (
          <><Table columns={columns} rows={data.items} /><Pagination page={data.page} pages={data.pages} onChange={setPage} /></>
        )}
      </QueryState>
    </>
  );
}
