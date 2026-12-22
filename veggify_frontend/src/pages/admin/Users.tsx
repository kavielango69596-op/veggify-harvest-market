import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Users as UsersIcon } from 'lucide-react';
import { useCanAccess } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { useDebounce } from '@/hooks/useDebounce';
import { adminService } from '@/services/admin';
import { VERIFICATION_STATUS } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Avatar, Badge, FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { Input } from '@/components/ui/Field';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { Pagination, Table, type Column } from '@/components/ui/Table';
import type { User } from '@/types';

const ROLES = [{ value: '', label: 'All users' }, { value: 'farmer', label: 'Farmers' }, { value: 'customer', label: 'Customers' }];

function UserDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const confirm = useConfirm();
  const canViewProducts = useCanAccess('products');
  const query = useQuery({ queryKey: ['admin-user', id], queryFn: () => adminService.user(id!), enabled: !!id });
  const toggle = useApiMutation((u: User) => adminService.setUserActive(u._id, !u.isActive), { success: 'Account updated', invalidate: [['admin-users'], ['admin-user', id]] });

  const onToggle = async (u: User) => {
    const ok = await confirm({ title: u.isActive ? 'Deactivate account?' : 'Activate account?', message: u.isActive ? `${u.name} will no longer be able to sign in.` : `${u.name} will regain access.`, danger: u.isActive, confirmText: u.isActive ? 'Deactivate' : 'Activate' });
    if (ok) toggle.mutate(u);
  };

  return (
    <Modal open={!!id} onClose={onClose} title="User details" size="lg">
      <QueryState query={query}>
        {(u) => (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar src={u.avatar} name={u.name} className="h-16 w-16 text-lg" />
              <div className="min-w-0"><p className="font-display text-xl font-semibold">{u.name}</p><p className="text-sm break-all text-forest-900/55">{u.email} · {u.phone ?? '—'}</p>
                <div className="mt-1 flex gap-2"><Badge tone="blue">{u.role}</Badge><Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge></div></div>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-3"><dt className="text-forest-900/50">Joined</dt><dd className="font-semibold">{formatDate(u.createdAt)}</dd></div>
              {u.stats && <div className="rounded-2xl bg-white p-3"><dt className="text-forest-900/50">Orders</dt><dd className="font-semibold">{u.stats.orders}</dd></div>}
              {u.stats && <div className="rounded-2xl bg-white p-3"><dt className="text-forest-900/50">{u.role === 'farmer' ? 'Earned' : 'Spent'}</dt><dd className="font-semibold">{formatCurrency(u.role === 'farmer' ? u.stats.earned : u.stats.spent)}</dd></div>}
            </dl>
            {u.farm && (
              <div className="rounded-2xl bg-white p-4 text-sm">
                <div className="mb-2 flex items-center justify-between"><p className="font-semibold">{u.farm.farmName}</p><StatusBadge meta={VERIFICATION_STATUS[u.farm.verificationStatus]} /></div>
                <p className="text-forest-900/65">{u.farm.address}, {u.farm.city}, {u.farm.state} – {u.farm.pincode}</p>
                {canViewProducts && <Link to={`/admin/products?farmer=${u._id}`} className="mt-2 inline-block font-bold text-forest-600 hover:underline">View product listings →</Link>}
              </div>
            )}
            {u.role !== 'admin' && <Button className="max-sm:w-full" variant={u.isActive ? 'danger' : 'primary'} loading={toggle.isPending} onClick={() => onToggle(u)}>{u.isActive ? 'Deactivate account' : 'Activate account'}</Button>}
          </div>
        )}
      </QueryState>
    </Modal>
  );
}

export default function AdminUsers() {
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const q = useDebounce(search);
  const query = useQuery({ queryKey: ['admin-users', role, q, page], queryFn: () => adminService.users({ role, search: q, page }), placeholderData: keepPreviousData });

  const columns: Column<User>[] = [
    { header: 'User', cell: (u) => <div className="flex items-center gap-3"><Avatar src={u.avatar} name={u.name} /><div><p className="font-semibold">{u.name}</p><p className="text-xs text-forest-900/50">{u.email}</p></div></div> },
    { header: 'Role', cell: (u) => <Badge tone={u.role === 'farmer' ? 'lime' : 'blue'}>{u.role}</Badge> },
    { header: 'Phone', cell: (u) => u.phone ?? '—' },
    { header: 'Status', cell: (u) => <Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Inactive'}</Badge> },
    { header: 'Joined', cell: (u) => formatDate(u.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Users" description="Manage customer and farmer accounts. Admins are managed under Admin team."
        actions={<Input className="w-full sm:w-64" placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search users" />} />
      <FilterTabs options={ROLES} value={role} onChange={(v) => { setRole(v); setPage(1); }} />
      <QueryState query={query}>
        {(data) => data.items.length === 0 ? <EmptyState icon={<UsersIcon className="h-7 w-7" />} title="No users found" /> : (
          <><Table columns={columns} rows={data.items} onRowClick={(u) => setSelected(u._id)} /><Pagination page={data.page} pages={data.pages} onChange={setPage} /></>
        )}
      </QueryState>
      <UserDetail id={selected} onClose={() => setSelected(null)} />
    </>
  );
}
