import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { farmerService } from '@/services/farmer';
import { APPROVAL_STATUS } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import { Button, ButtonLink } from '@/components/ui/Button';
import { PageHeader, StatusBadge } from '@/components/ui/Display';
import { Input, Toggle } from '@/components/ui/Field';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { ProductCell } from '@/components/product/ProductCard';
import { Table, rowAction, type Column } from '@/components/ui/Table';
import type { Product } from '@/types';

export default function FarmerProducts() {
  const { user } = useAuth();
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const verified = user?.farm?.verificationStatus === 'approved';
  const query = useQuery({ queryKey: ['farmer-products'], queryFn: farmerService.products });
  const invalidate = [['farmer-products'], ['farmer-stats']];
  const remove = useApiMutation(farmerService.deleteProduct, { success: 'Product deleted', invalidate });
  const availability = useApiMutation(({ id, value }: { id: string; value: boolean }) => farmerService.setAvailability(id, value), { invalidate });

  const onDelete = async (p: Product) => {
    if (await confirm({ title: `Delete ${p.name}?`, message: 'This permanently removes the product and its images.', confirmText: 'Delete', danger: true })) remove.mutate(p._id);
  };

  const columns: Column<Product>[] = [
    { header: 'Product', cell: (p) => <ProductCell product={p} /> },
    { header: 'Price', cell: (p) => <>{formatCurrency(p.price)}<span className="text-xs text-forest-900/50">/{p.unit}</span>{p.discountPercent > 0 && <span className="ml-1 text-xs font-bold text-amber-600">-{p.discountPercent}%</span>}</> },
    { header: 'Stock', cell: (p) => <span className={p.stock === 0 ? 'font-semibold text-red-600' : ''}>{p.stock} {p.unit}</span> },
    { header: 'Approval', cell: (p) => <div title={p.rejectionReason}><StatusBadge meta={APPROVAL_STATUS[p.status]} />{p.rejectionReason && <p className="mt-1 max-w-40 truncate text-xs text-red-600">{p.rejectionReason}</p>}</div> },
    { header: 'Available', cell: (p) => {
      const pending = availability.isPending && availability.variables.id === p._id;
      const on = pending ? availability.variables.value : p.isAvailable;
      return (
        <label className="inline-flex items-center gap-2.5">
          <Toggle checked={on} disabled={pending} label={`${p.name} available for sale`} onChange={(value) => availability.mutate({ id: p._id, value })} />
          <span className={on ? 'text-xs font-semibold text-forest-700' : 'text-xs font-semibold text-forest-900/45'}>{on ? 'Live' : 'Hidden'}</span>
        </label>
      );
    } },
    { header: '', className: 'text-right', cell: (p) => (
      <div className="flex justify-end gap-1">
        <Link to={`/farmer/products/${p._id}/edit`} className={`${rowAction} hover:bg-forest-900/5`} aria-label="Edit"><Pencil className="h-4 w-4" /></Link>
        <button onClick={() => onDelete(p)} className={`${rowAction} text-red-600 hover:bg-red-50`} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="My products" description="Manage listings, stock and availability."
        actions={verified ? <ButtonLink to="/farmer/products/new"><Plus className="h-4 w-4" />Add product</ButtonLink>
          : <Button disabled title="Your farm must be verified first"><Plus className="h-4 w-4" />Add product</Button>} />
      <QueryState query={query}>
        {(products) => {
          const rows = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
          return products.length === 0
            ? <EmptyState icon={<Package className="h-7 w-7" />} title="No products yet" description={verified ? 'List your first harvest to start selling.' : 'Once your farm is verified you can list products.'}
                action={verified && <ButtonLink to="/farmer/products/new">Add your first product</ButtonLink>} />
            : <><Input className="mb-4 max-w-sm" placeholder="Search your products" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" /><Table columns={columns} rows={rows} /></>;
        }}
      </QueryState>
    </>
  );
}
