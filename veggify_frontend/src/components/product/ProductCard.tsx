import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Heart, Leaf, MapPin, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/hooks/useWishlist';
import { cn, effectivePrice, formatCurrency } from '@/lib/utils';
import { Stars } from '@/components/ui/Display';
import { ScrollRow } from '@/components/ui/ScrollRow';
import type { Product } from '@/types';

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { add } = useCart();
  const { isWished, toggle } = useWishlist();
  const price = effectivePrice(product);
  const inStock = product.isAvailable && product.stock > 0;
  const canBuy = !user || user.role === 'customer';
  const wished = isWished(product._id);

  return (
    <motion.article whileHover={{ y: -6 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-forest-900/6 bg-white/85 p-1.5 shadow-[0_10px_30px_-18px_rgba(6,28,21,.35)] backdrop-blur sm:rounded-[1.75rem] sm:p-2">
      <Link to={`/products/${product._id}`} className="relative block aspect-[4/4.2] overflow-hidden rounded-[1.1rem] bg-sand sm:rounded-[1.4rem]">
        {product.images[0] && <img src={product.images[0]} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1 sm:top-2.5 sm:left-2.5 sm:gap-1.5">
          {product.discountPercent > 0 && <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-forest-950 sm:px-2.5 sm:py-1 sm:text-[11px]">-{product.discountPercent}%</span>}
          {product.isOrganic && <span className="inline-flex items-center gap-1 rounded-full bg-forest-800/90 px-2 py-0.5 text-[10px] font-bold text-lime-200 backdrop-blur sm:px-2.5 sm:py-1 sm:text-[11px]"><Leaf className="h-3 w-3" />Organic</span>}
        </div>
        {!inStock && <div className="absolute inset-0 grid place-items-center bg-white/60 backdrop-blur-[2px]"><span className="rounded-full bg-forest-950 px-3 py-1 text-xs font-bold text-white">Out of stock</span></div>}
      </Link>
      <button onClick={() => toggle(product._id)} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
        className="absolute top-3.5 right-3.5 grid h-8 w-8 place-items-center rounded-full bg-white/85 backdrop-blur transition hover:scale-110 sm:top-4.5 sm:right-4.5 sm:h-9 sm:w-9">
        <Heart className={cn('h-4 w-4', wished ? 'fill-red-500 text-red-500' : 'text-forest-900')} />
      </button>

      <div className="flex flex-1 flex-col px-1.5 pt-2.5 pb-1 sm:px-2 sm:pt-3 sm:pb-1.5">
        <p className="flex items-center gap-1 truncate text-[10px] font-semibold tracking-wide text-forest-600 uppercase sm:text-[11px]">
          <MapPin className="h-3 w-3 shrink-0" /><span className="truncate">{product.farmer.farm.farmName} · {product.farmer.farm.city}</span>
        </p>
        <Link to={`/products/${product._id}`} className="mt-1 line-clamp-1 font-display text-base leading-snug font-semibold hover:text-forest-600 sm:text-lg">{product.name}</Link>
        {product.reviewCount > 0 && <div className="mt-1"><Stars value={product.rating} count={product.reviewCount} /></div>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5 sm:pt-3">
          <div className="min-w-0">
            <p className="truncate text-base leading-none font-bold sm:text-lg">{formatCurrency(price)}<span className="text-xs font-medium text-forest-900/50"> /{product.unit}</span></p>
            {product.discountPercent > 0 && <p className="mt-1 text-xs text-forest-900/40 line-through">{formatCurrency(product.price)}</p>}
          </div>
          {canBuy && (
            <button disabled={!inStock} onClick={() => add(product)} aria-label={`Add ${product.name} to basket`}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest-800 text-white transition hover:rotate-90 hover:bg-lime-300 hover:text-forest-950 active:scale-90 disabled:opacity-30 sm:h-11 sm:w-11 sm:rounded-2xl">
              <Plus className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

/** Thumbnail, name and category — the first column of the farmer and admin product tables. */
export function ProductCell({ product, to }: { product: Product; to?: string }) {
  return (
    <div className="flex items-center gap-3">
      <img src={product.images[0]} alt="" className="h-12 w-12 rounded-xl bg-sand object-cover" />
      <div>
        {to ? <Link to={to} className="font-semibold hover:underline">{product.name}</Link> : <p className="font-semibold">{product.name}</p>}
        <p className="text-xs text-forest-900/50">{product.category.name}</p>
      </div>
    </div>
  );
}

/** `scroll` turns the grid into a swipeable row on mobile (see `.rail` in index.css). */
type GridProps = { scroll?: boolean; className?: string };

function Grid({ scroll, className, children }: GridProps & { children: ReactNode }) {
  const Row = scroll ? ScrollRow : 'div';
  return <Row className={cn(scroll ? 'rail' : 'grid grid-cols-2', 'gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4', className)}>{children}</Row>;
}

export function ProductGrid({ products, ...grid }: GridProps & { products: Product[] }) {
  return <Grid {...grid}>{products.map((p) => <ProductCard key={p._id} product={p} />)}</Grid>;
}

/** Loading placeholder laid out exactly like the ProductGrid it stands in for. */
export function ProductGridSkeleton({ count = 8, ...grid }: GridProps & { count?: number }) {
  return <Grid {...grid}>{Array.from({ length: count }, (_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-3xl" />)}</Grid>;
}
