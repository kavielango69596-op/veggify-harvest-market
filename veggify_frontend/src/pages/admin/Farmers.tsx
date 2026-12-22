import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, MapPin, Phone, Ruler } from 'lucide-react';
import { useCanAccess } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { adminService } from '@/services/admin';
import { VERIFICATION_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Avatar, FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Pagination } from '@/components/ui/Table';
import type { User } from '@/types';

const TABS = [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Verified' }, { value: 'rejected', label: 'Rejected' }, { value: '', label: 'All' }];

export default function AdminFarmers() {
  const confirm = useConfirm();
  const canViewProducts = useCanAccess('products');
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const query = useQuery({ queryKey: ['admin-users', 'farmer', status, page], queryFn: () => adminService.users({ role: 'farmer', status, page }) });
  const verify = useApiMutation(({ id, decision, reason }: { id: string; decision: 'approved' | 'rejected'; reason?: string }) => adminService.verifyFarmer(id, decision, reason), {
    success: 'Verification updated', invalidate: [['admin-users'], ['admin-stats']],
  });

  const reject = async (f: User) => {
    const res = await confirm({ title: `Reject ${f.farm?.farmName}?`, message: 'The farmer will see this reason and can re-apply.', confirmText: 'Reject', danger: true, reasonLabel: 'Reason for rejection' });
    if (res) verify.mutate({ id: f._id, decision: 'rejected', reason: res.reason });
  };

  return (
    <>
      <PageHeader title="Farmer verification" description="Only verified farmers can sell on Veggify." />
      <FilterTabs options={TABS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <QueryState query={query}>
        {(data) => data.items.length === 0 ? <EmptyState icon={<BadgeCheck className="h-7 w-7" />} title="Nothing to review" description="New verification requests will show up here." /> : (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              {data.items.map((f) => (
                <div key={f._id} className="card flex flex-col p-5">
                  <div className="flex items-start gap-4">
                    <Avatar src={f.avatar} name={f.name} className="h-14 w-14 rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-xl font-semibold">{f.farm?.farmName ?? 'Farm details not submitted'}</p>
                      <p className="text-sm text-forest-900/55">{f.name} · {f.email}</p>
                    </div>
                    <StatusBadge meta={VERIFICATION_STATUS[f.farm?.verificationStatus ?? 'unsubmitted']} />
                  </div>
                  {f.farm && (
                    <div className="mt-4 space-y-1.5 text-sm text-forest-900/70">
                      <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" />{f.farm.address}, {f.farm.city}, {f.farm.state} – {f.farm.pincode}</p>
                      {f.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{f.phone}</p>}
                      {f.farm.farmSize && <p className="flex items-center gap-2"><Ruler className="h-4 w-4" />{f.farm.farmSize}</p>}
                      {f.farm.description && <p className="mt-2 rounded-2xl bg-white p-3">{f.farm.description}</p>}
                      {f.farm.rejectionReason && <p className="text-red-600">Rejected: {f.farm.rejectionReason}</p>}
                    </div>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    <span className="mr-auto text-xs text-forest-900/45">Joined {formatDate(f.createdAt)}</span>
                    {canViewProducts && <Link to={`/admin/products?farmer=${f._id}`} className="text-sm font-bold text-forest-600 hover:underline">Listings</Link>}
                    {f.farm?.verificationStatus === 'pending' && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => reject(f)}>Reject</Button>
                        <Button size="sm" loading={verify.isPending && verify.variables?.id === f._id} onClick={() => verify.mutate({ id: f._id, decision: 'approved' })}>Approve</Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </QueryState>
    </>
  );
}
