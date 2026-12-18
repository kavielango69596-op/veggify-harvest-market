import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, BadgeCheck, CalendarDays, Heart, Leaf, MapPin, Package, PenLine, ShoppingBasket, Sun } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/hooks/useWishlist';
import { accountService } from '@/services/account';
import { catalogService } from '@/services/catalog';
import { cn, effectivePrice, formatCurrency, formatDate, timeAgo } from '@/lib/utils';
import { QuantityStepper } from '@/components/common/QuantityStepper';
import { ReviewList } from '@/components/common/ReviewList';
import { ReviewDialog } from '@/components/order/OrderDialogs';
import { ProductGrid } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { Avatar, Stars } from '@/components/ui/Display';
import { QueryState } from '@/components/ui/Feedback';
import { ScrollRow } from '@/components/ui/ScrollRow';
import type { Product } from '@/types';

function Gallery({ product, canBuy }: { product: Product; canBuy: boolean }) {
  const [active, setActive] = useState(0);
  const { isWished, toggle } = useWishlist();
  const wished = isWished(product._id);
  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <div className="panel aspect-square bg-sand">
        <AnimatePresence mode="wait">
          <motion.img key={active} src={product.images[active]} alt={product.name} className="h-full w-full object-cover"
            initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
        </AnimatePresence>
        {product.discountPercent > 0 && <span className="absolute top-4 left-4 rounded-full bg-amber-400 px-3.5 py-1.5 text-sm font-bold sm:top-5 sm:left-5 sm:px-4">Save {product.discountPercent}%</span>}
        {canBuy && (
          <button onClick={() => toggle(product._id)} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
            className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white/85 shadow-lg backdrop-blur transition hover:scale-105 sm:top-5 sm:right-5 sm:h-12 sm:w-12">
            <Heart className={cn('h-5 w-5', wished && 'fill-red-500 text-red-500')} />
          </button>
        )}
      </div>
      {product.images.length > 1 && (
        <ScrollRow frameClassName="mt-3" className="scrollbar-none flex gap-2 overflow-x-auto p-0.5 sm:gap-3">
          {product.images.map((src, i) => (
            <button key={src} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-pressed={i === active} className={cn('h-16 w-16 shrink-0 sm:h-20 sm:w-20 overflow-hidden rounded-2xl ring-2 transition', i === active ? 'ring-forest-700' : 'opacity-60 ring-transparent hover:opacity-100')}>
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </ScrollRow>
      )}
    </div>
  );
}

function ProductInfo({ product, canBuy }: { product: Product; canBuy: boolean }) {
  const { add, items } = useCart();
  const navigate = useNavigate();
  const inCart = items.find((i) => i.productId === product._id)?.quantity ?? 0;
  const maxQty = Math.max(1, product.stock - inCart);
  const [qty, setQty] = useState(1);
  const inStock = product.isAvailable && product.stock > inCart;
  const facts = [
    { icon: CalendarDays, label: 'Harvested', value: `${formatDate(product.harvestDate)} · ${timeAgo(product.harvestDate)}` },
    { icon: Package, label: 'Availability', value: product.isAvailable && product.stock > 0 ? `${product.stock} ${product.unit} in stock` : 'Out of stock' },
    { icon: MapPin, label: 'Origin', value: `${product.farmer.farm.city}, ${product.farmer.farm.state}` },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Link to={`/products?category=${product.category._id}`} className="eyebrow">{product.category.name}</Link>
        {product.isOrganic && <span className="eyebrow bg-forest-800 text-lime-200"><Leaf className="h-3.5 w-3.5" />Organic</span>}
        {product.isSeasonal && <span className="eyebrow bg-amber-200 text-amber-900"><Sun className="h-3.5 w-3.5" />Seasonal</span>}
      </div>
      <h1 className="mt-3 text-[2rem] leading-tight font-semibold sm:mt-4 sm:text-5xl">{product.name}</h1>
      {product.reviewCount > 0 && <div className="mt-2"><Stars value={product.rating} count={product.reviewCount} size="lg" /></div>}

      <div className="mt-4 flex flex-wrap items-end gap-x-3 sm:mt-6">
        <p className="font-display text-4xl font-semibold sm:text-5xl">{formatCurrency(effectivePrice(product))}</p>
        <p className="pb-2 text-forest-900/55">per {product.unit}</p>
        {product.discountPercent > 0 && <p className="pb-2 text-forest-900/40 line-through">{formatCurrency(product.price)}</p>}
      </div>

      <ScrollRow frameClassName="mt-5 sm:mt-6" className="rail gap-3 [--rail-item:62%] sm:[--rail-item:14rem] md:grid-cols-3">
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label} className="card p-4">
            <Icon className="h-5 w-5 text-forest-600" />
            <p className="mt-2 text-xs font-semibold text-forest-900/50 uppercase">{label}</p>
            <p className="text-sm font-semibold">{value}</p>
          </div>
        ))}
      </ScrollRow>

      {canBuy && (
        // Phones/tablets: always-visible buy bar docked where the tab bar normally sits; inline from lg up.
        <div className="dock flex items-center gap-2 sm:gap-3 lg:static lg:mx-0 lg:mt-6 lg:max-w-none lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
          <QuantityStepper value={qty} max={maxQty} onChange={setQty} />
          <Button size="lg" className="flex-1 px-4 lg:flex-none lg:px-7" disabled={!inStock} onClick={() => add(product, qty)}>
            <ShoppingBasket className="h-4 w-4" />Add<span className="max-sm:hidden"> to basket</span>
          </Button>
          <Button size="lg" variant="lime" className="flex-1 px-4 lg:flex-none lg:px-7" disabled={!inStock} onClick={() => { add(product, qty); navigate('/cart'); }}>Buy now</Button>
        </div>
      )}
      {inCart > 0 && <p className="mt-3 text-sm text-forest-600">{inCart} {product.unit} already in your basket.</p>}

      <Link to={`/farmers/${product.farmer._id}`} className="card group mt-6 flex items-center gap-4 p-4 transition hover:bg-white sm:mt-8">
        <Avatar src={product.farmer.avatar} name={product.farmer.name} className="h-14 w-14 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-forest-900/50 uppercase">Grown by</p>
          <p className="flex items-center gap-1.5 font-display text-lg font-semibold"><span className="truncate">{product.farmer.farm.farmName}</span><BadgeCheck className="h-4 w-4 shrink-0 text-forest-600" /></p>
          <p className="truncate text-sm text-forest-900/55">{product.farmer.name}</p>
        </div>
        <span className="hidden sm:block"><Stars value={product.farmer.farm.rating} count={product.farmer.farm.reviewCount} /></span>
        <ArrowUpRight className="h-5 w-5 shrink-0 text-forest-900/30 transition group-hover:rotate-45 group-hover:text-forest-900 sm:hidden" />
      </Link>

      <div className="mt-6 sm:mt-8">
        <h2 className="text-2xl font-semibold">About this produce</h2>
        <p className="mt-3 text-[15px] leading-relaxed sm:text-base whitespace-pre-line text-forest-900/75">{product.description}</p>
      </div>
    </div>
  );
}

/** Reviews list + “Write a review” for customers who received this product and haven't reviewed it yet. */
function Reviews({ product }: { product: Product }) {
  const { user } = useAuth();
  const [writing, setWriting] = useState(false);
  const reviews = useQuery({ queryKey: ['product-reviews', product._id], queryFn: () => catalogService.productReviews(product._id) });
  const eligible = useQuery({ queryKey: ['review-order', product._id], queryFn: () => accountService.reviewableOrder(product._id), enabled: user?.role === 'customer' });
  const orderId = eligible.data?.order;
  return (
    <section className="mt-12 sm:mt-16">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">Customer reviews</h2>
          {product.reviewCount > 0 && <div className="mt-1.5"><Stars value={product.rating} count={product.reviewCount} /></div>}
        </div>
        {orderId && <Button variant="lime" onClick={() => setWriting(true)}><PenLine className="h-4 w-4" />Write a review</Button>}
      </div>
      <ReviewList scroll reviews={reviews.data ?? []} emptyText={orderId ? 'Be the first to review this — you bought it!' : 'No reviews yet. Customers can review a product once their order is delivered.'} />
      {orderId && <ReviewDialog orderId={orderId} info={writing ? { targetType: 'product', target: product._id, name: product.name } : null} onClose={() => setWriting(false)} />}
    </section>
  );
}

export default function ProductDetail() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const canBuy = !user || user.role === 'customer';
  const product = useQuery({ queryKey: ['product', id], queryFn: () => catalogService.product(id) });
  const farmerId = product.data?.farmer._id;
  const more = useQuery({ queryKey: ['products', { farmer: farmerId, limit: 5 }], queryFn: () => catalogService.products({ farmer: farmerId, limit: 5 }), enabled: !!farmerId });
  const related = more.data?.items.filter((p) => p._id !== id).slice(0, 4) ?? [];

  return (
    <div className="container-page">
      <QueryState query={product}>
        {(p) => (
          <>
            <div className="grid grid-cols-1 gap-6 sm:gap-10 lg:grid-cols-2">
              <Gallery product={p} canBuy={canBuy} />
              <ProductInfo product={p} canBuy={canBuy} />
            </div>
            <Reviews product={p} />
            {related.length > 0 && (
              <section className="mt-12 sm:mt-16">
                <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">More from {p.farmer.farm.farmName}</h2>
                <ProductGrid products={related} scroll />
              </section>
            )}
          </>
        )}
      </QueryState>
    </div>
  );
}
