import { Heart } from 'lucide-react';
import { useWishlist } from '@/hooks/useWishlist';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductCard';
import { ButtonLink } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';

export default function Wishlist() {
  const { query } = useWishlist();
  return (
    <>
      <PageHeader title="Wishlist" description="Produce you've saved for later." />
      <QueryState query={query} loader={<ProductGridSkeleton count={6} className="lg:grid-cols-3" />}>
        {(products) => products.length === 0
          ? <EmptyState icon={<Heart className="h-7 w-7" />} title="Nothing saved yet" description="Tap the heart on any product to save it here." action={<ButtonLink to="/products">Explore products</ButtonLink>} />
          : <ProductGrid products={products} className="lg:grid-cols-3" />}
      </QueryState>
    </>
  );
}
