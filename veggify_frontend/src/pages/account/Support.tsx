import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { LifeBuoy } from 'lucide-react';
import { accountService } from '@/services/account';
import { COMPLAINT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { PageHeader, StatusBadge } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';

export default function Support() {
  const query = useQuery({ queryKey: ['complaints'], queryFn: accountService.complaints });
  return (
    <>
      <PageHeader title="Help & support" description="Raise an issue from any order's page using “Report an issue”." />
      <QueryState query={query}>
        {(list) => list.length === 0 ? (
          <EmptyState icon={<LifeBuoy className="h-7 w-7" />} title="No complaints raised" description="We hope it stays that way! If something goes wrong, open the order and report it." />
        ) : (
          <div className="space-y-3">
            {list.map((c) => (
              <div key={c._id} className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{c.subject}</p>
                  <StatusBadge meta={COMPLAINT_STATUS[c.status]} />
                </div>
                <p className="mt-1 text-xs text-forest-900/50">Order <Link to={`/account/orders/${c.order._id}`} className="font-semibold underline">#{c.order.orderNumber}</Link> · {formatDate(c.createdAt)}</p>
                <p className="mt-3 text-sm text-forest-900/75">{c.message}</p>
                {c.adminNote && <p className="mt-3 rounded-2xl bg-lime-50 p-3 text-sm"><b>Veggify team:</b> {c.adminNote}</p>}
              </div>
            ))}
          </div>
        )}
      </QueryState>
    </>
  );
}
