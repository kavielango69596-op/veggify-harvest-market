import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Check, Package, Pencil, Trash2, X } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { useDebounce } from '@/hooks/useDebounce';
import { adminService } from '@/services/admin';
import { APPROVAL_STATUS } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { FilterTabs, PageHeader, StatusBadge } from '@/components/ui/Display';
import { Input } from '@/components/ui/Field';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { ProductCell } from '@/components/product/ProductCard';
import { Pagination, Table, rowAction, type Column } from '@/components/ui/Table';
import type { Product } from '@/types';

const TABS = [{ value: 'pending', label: 'Pending' }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: '', label: 'All' }];

export default function AdminProducts() {
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const farmer = params.get('farmer') ?? '';
  const [status, setStatus] = useState(farmer ? '' : 'pending');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const query = useQuery({ queryKey: ['admin-products', status, q, page, farmer], queryFn: () => adminService.products({ status, search: q, page, farmer }), placeholderData: keepPreviousData });
  const invalidate = [['admin-products'], ['admin-stats'], ['products']];
  const setStatusMutation = useApiMutation(({ id, s, reason }: { id: string; s: 'approved' | 'rejected'; reason?: string }) => adminService.setProductStatus(id, s, reason), { success: 'Product updated', invalidate });
  const remove = useApiMutation(adminService.deleteProduct, { success: 'Listing removed', invalidate });

  const reject = async (p: Product) => {
    const res = await confirm({ title: `Reject ${p.name}?`, message: 'The farmer will be notified with your reason.', confirmText: 'Reject', danger: true, reasonLabel: 'Reason' });
    if (res) setStatusMutation.mutate({ id: p._id, s: 'rejected', reason: res.reason });
  };
  const onDelete = async (p: Product) => {
    if (await confirm({ title: 'Remove listing?', message: `"${p.name}" will be permanently removed from the marketplace.`, confirmText: 'Remove', danger: true })) remove.mutate(p._id);
  };

  const columns: Column<Product>[] = [
    { header: 'Product', cell: (p) => <ProductCell product={p} to={p.status === 'approved' ? `/products/${p._id}` : `/admin/products/${p._id}/edit`} /> },
    { header: 'Farm', cell: (p) => <><p className="font-medium">{p.farmer.farm.farmName}</p><p className="text-xs text-forest-900/50">{p.farmer.farm.city}</p></> },
    { header: 'Price', cell: (p) => `${formatCurrency(p.price)}/${p.unit}` },
    { header: 'Stock', cell: (p) => `${p.stock} ${p.unit}` },
    { header: 'Status', cell: (p) => <StatusBadge meta={APPROVAL_STATUS[p.status]} /> },
    { header: '', className: 'text-right', cell: (p) => (
      <div className="flex justify-end gap-1">
        {p.status !== 'approved' && <button onClick={() => setStatusMutation.mutate({ id: p._id, s: 'approved' })} className={`${rowAction} bg-forest-100 text-forest-700 hover:bg-forest-200`} aria-label="Approve"><Check className="h-4 w-4" /></button>}
        {p.status !== 'rejected' && <button onClick={() => reject(p)} className={`${rowAction} hover:bg-amber-50 text-amber-700`} aria-label="Reject"><X className="h-4 w-4" /></button>}
        <Link to={`/admin/products/${p._id}/edit`} className={`${rowAction} hover:bg-forest-900/5`} aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
        <button onClick={() => onDelete(p)} className={`${rowAction} text-red-600 hover:bg-red-50`} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Products" description="Approve listings and keep the marketplace trustworthy."
        actions={<Input className="w-64" placeholder="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search products" />} />
      {farmer && <button onClick={() => setParams({})} className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-lime-200 px-3 py-1.5 text-xs font-bold">Filtered by farmer <X className="h-3.5 w-3.5" /></button>}
      <FilterTabs options={TABS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <QueryState query={query}>
        {(data) => data.items.length === 0 ? <EmptyState icon={<Package className="h-7 w-7" />} title="No products here" /> : (
          <><Table columns={columns} rows={data.items} /><Pagination page={data.page} pages={data.pages} onChange={setPage} /></>
        )}
      </QueryState>
    </>
  );
}
