import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiMutation';
import { adminService } from '@/services/admin';
import { farmerService } from '@/services/farmer';
import { ProductForm } from '@/components/product/ProductForm';
import { PageHeader } from '@/components/ui/Display';
import { QueryState } from '@/components/ui/Feedback';

/** Create (farmer) or edit (farmer/admin) a product. */
export default function ProductEditorPage({ scope }: { scope: 'farmer' | 'admin' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const back = `/${scope}/products`;
  const service = scope === 'admin' ? adminService : farmerService;

  const product = useQuery({ queryKey: ['product-edit', id], queryFn: () => service.product(id!), enabled: !!id });
  const save = useApiMutation((fd: FormData) => (id ? service.updateProduct(id, fd) : farmerService.createProduct(fd)), {
    success: id ? 'Product updated' : 'Product submitted for approval',
    invalidate: [['farmer-products'], ['admin-products'], ['products']],
    onSuccess: () => navigate(back),
  });

  const header = (
    <>
      <Link to={back} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-forest-900/60 hover:text-forest-900"><ArrowLeft className="h-4 w-4" />Products</Link>
      <PageHeader title={id ? 'Edit product' : 'Add a new product'} description={scope === 'farmer' ? 'New and edited products are reviewed by our team before going live.' : undefined} />
    </>
  );

  return (
    <>
      {header}
      {id ? (
        <QueryState query={product}>{(p) => <ProductForm initial={p} submitLabel="Save changes" onSubmit={save.mutateAsync} />}</QueryState>
      ) : (
        <ProductForm submitLabel="Submit product" onSubmit={save.mutateAsync} />
      )}
    </>
  );
}
