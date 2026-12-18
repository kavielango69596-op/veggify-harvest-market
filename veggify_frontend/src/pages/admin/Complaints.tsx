import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LifeBuoy } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiMutation';
import { adminService } from '@/services/admin';
import { COMPLAINT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { Textarea } from '@/components/ui/Field';
import { Select } from '@/components/ui/Pickers';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import type { Complaint, ComplaintStatus } from '@/types';

const TABS = [{ value: 'open', label: 'Open' }, { value: 'in_review', label: 'In review' }, { value: 'resolved', label: 'Resolved' }, { value: 'rejected', label: 'Rejected' }, { value: '', label: 'All' }];
const STATUS_OPTIONS = Object.entries(COMPLAINT_STATUS).map(([value, m]) => ({ value: value as ComplaintStatus, label: m.label }));

function ResolveDialog({ complaint, onClose }: { complaint: Complaint | null; onClose: () => void }) {
  const [status, setStatus] = useState<ComplaintStatus>('in_review');
  const [note, setNote] = useState('');
  useEffect(() => { if (complaint) { setStatus(complaint.status); setNote(complaint.adminNote ?? ''); } }, [complaint]);
  const mutation = useApiMutation(() => adminService.updateComplaint(complaint!._id, status, note.trim()), { success: 'Complaint updated', invalidate: [['admin-complaints']], onSuccess: onClose });

  return (
    <Modal open={!!complaint} onClose={onClose} title="Handle complaint" size="lg">
      {complaint && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-4 text-sm">
            <p className="font-semibold">{complaint.subject}</p>
            <p className="mt-1 text-forest-900/70">{complaint.message}</p>
            <p className="mt-2 text-xs text-forest-900/50">{complaint.customer.name} ({complaint.customer.email}) · <Link to={`/admin/orders/${complaint.order._id}`} className="font-semibold underline">Order #{complaint.order.orderNumber}</Link></p>
          </div>
          <Select label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
          <Textarea label="Response to customer" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Explain the resolution or next steps…" />
          <Button className="w-full" loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>Save</Button>
        </div>
      )}
    </Modal>
  );
}

export default function AdminComplaints() {
  const [status, setStatus] = useState('open');
  const [active, setActive] = useState<Complaint | null>(null);
  const query = useQuery({ queryKey: ['admin-complaints', status], queryFn: () => adminService.complaints({ status }) });
  return (
    <>
      <PageHeader title="Complaints & disputes" description="Resolve customer issues fairly and quickly." />
      <FilterTabs options={TABS} value={status} onChange={setStatus} />
      <QueryState query={query}>
        {(list) => list.length === 0 ? <EmptyState icon={<LifeBuoy className="h-7 w-7" />} title="No complaints here" /> : (
          <div className="space-y-3">
            {list.map((c) => (
              <button key={c._id} onClick={() => setActive(c)} className="card block w-full p-5 text-left transition hover:bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{c.subject}</p><StatusBadge meta={COMPLAINT_STATUS[c.status]} /></div>
                <p className="mt-1 line-clamp-2 text-sm text-forest-900/65">{c.message}</p>
                <p className="mt-2 text-xs text-forest-900/45">{c.customer.name} · Order #{c.order.orderNumber} · {formatDate(c.createdAt)}</p>
              </button>
            ))}
          </div>
        )}
      </QueryState>
      <ResolveDialog complaint={active} onClose={() => setActive(null)} />
    </>
  );
}
