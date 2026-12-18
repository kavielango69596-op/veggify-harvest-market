import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, MapPin, Package } from 'lucide-react';
import { catalogService } from '@/services/catalog';
import { ReviewList } from '@/components/common/ReviewList';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductCard';
import { Avatar, Stars } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';

export default function FarmerProfile() {
  const { id = '' } = useParams();
  const farmer = useQuery({ queryKey: ['farmer', id], queryFn: () => catalogService.farmer(id) });
  const products = useQuery({ queryKey: ['products', { farmer: id, limit: 24 }], queryFn: () => catalogService.products({ farmer: id, limit: 24 }) });
  const reviews = useQuery({ queryKey: ['farmer-reviews', id], queryFn: () => catalogService.farmerReviews(id) });

  return (
    <div className="container-page">
      <QueryState query={farmer}>
        {(f) => (
          <div className="panel bg-forest-900 p-6 text-white sm:p-12">
            <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-lime-400/25 blur-3xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
              <Avatar src={f.avatar} name={f.name} className="h-20 w-20 rounded-3xl text-2xl ring-4 ring-lime-300/40 sm:h-28 sm:w-28 sm:rounded-[2rem] sm:text-3xl" />
              <div className="min-w-0">
                <span className="eyebrow bg-lime-300 text-forest-950"><BadgeCheck className="h-3.5 w-3.5" />Verified farmer</span>
                <h1 className="mt-3 text-3xl font-semibold sm:text-5xl">{f.farm.farmName}</h1>
                <p className="mt-1 text-white/65">by {f.name}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/80">
                  <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-lime-300" />{f.farm.city}, {f.farm.state}</span>
                  <span className="flex items-center gap-1.5"><Package className="h-4 w-4 text-lime-300" />{products.data?.total ?? f.productCount ?? 0} products</span>
                  <Stars value={f.farm.rating} count={f.farm.reviewCount} />
                </div>
              </div>
            </div>
            {f.farm.description && <p className="relative mt-5 max-w-3xl text-[15px] text-white/75 sm:mt-6 sm:text-base">{f.farm.description}</p>}
          </div>
        )}
      </QueryState>

      <section className="mt-10 sm:mt-12">
        <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">Fresh from this farm</h2>
        {products.isPending ? <ProductGridSkeleton count={4} scroll /> : products.data?.items.length
          ? <ProductGrid products={products.data.items} scroll />
          : <EmptyState title="No products listed right now" description="Check back soon — new harvests are on the way." />}
      </section>

      <section className="mt-10 sm:mt-14">
        <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">What customers say</h2>
        <ReviewList scroll reviews={reviews.data ?? []} />
      </section>
    </div>
  );
}
