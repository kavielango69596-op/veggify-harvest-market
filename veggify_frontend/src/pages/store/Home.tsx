import { useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, LayoutDashboard, Leaf, MapPin, Package, Percent, ShieldCheck, Sprout, Star, Tractor, Wallet, type LucideIcon } from 'lucide-react';
import { ROLE_PATHS, useAuth, type Audience } from '@/context/AuthContext';
import { catalogService, type ProductQuery } from '@/services/catalog';
import { Reveal } from '@/components/common/Reveal';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductCard';
import { ButtonLink } from '@/components/ui/Button';
import { Avatar, Stars } from '@/components/ui/Display';
import { EmptyState } from '@/components/ui/Feedback';
import { ScrollRow } from '@/components/ui/ScrollRow';
import type { Product } from '@/types';
import { cn, effectivePrice, formatCurrency, timeAgo } from '@/lib/utils';

/** Background tint + glow per spotlight slide. */
const TINTS = [
  { bg: '#ecfccb', glow: '#a3e635' },
  { bg: '#fef3c7', glow: '#fbbf24' },
  { bg: '#ffe4e6', glow: '#fb7185' },
  { bg: '#ede9fe', glow: '#a78bfa' },
];

const TRUST = [
  { Icon: BadgeCheck, label: 'Verified farms' },
  { Icon: CalendarDays, label: 'Harvest-dated' },
  { Icon: Wallet, label: 'Cash or online' },
];

/** The hero's second action — the next useful step for whoever is browsing (only guests are invited to sell). */
const HERO_ACTION: Record<Audience, { to: string; label: string; Icon: LucideIcon }> = {
  guest: { to: '/register?role=farmer', label: 'Sell on Veggify', Icon: Tractor },
  customer: { to: ROLE_PATHS.customer.orders, label: 'Track my orders', Icon: Package },
  farmer: { to: ROLE_PATHS.farmer.home, label: 'Farmer dashboard', Icon: LayoutDashboard },
  admin: { to: ROLE_PATHS.admin.home, label: 'Admin panel', Icon: ShieldCheck },
};

const TABS: { key: string; label: string; query: ProductQuery }[] = [
  { key: 'featured', label: 'Featured', query: { sort: 'rating' } },
  { key: 'popular', label: 'Popular', query: { sort: 'popular' } },
  { key: 'new', label: 'Just harvested', query: { sort: 'newest' } },
];

/** Size of the spotlight "stage" — smaller on phones so the hero fits the first screen. */
const STAGE = 'mx-auto w-full max-w-[20rem] sm:max-w-[30rem]';

const useProducts = (query: ProductQuery, limit = 8) =>
  useQuery({ queryKey: ['products', { ...query, limit }], queryFn: () => catalogService.products({ ...query, limit }) });

/** Every home section below the hero: consistent width and tighter vertical rhythm on phones. */
function Section({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('container-page mt-14 sm:mt-24', className)}>{children}</section>;
}

/** Eyebrow + title, with a "View all" link (`to`) or custom controls (`children`) on the right. */
function SectionHeading({ eyebrow, title, to, children, light }: { eyebrow: ReactNode; title: string; to?: string; children?: ReactNode; light?: boolean }) {
  return (
    <div className={cn('mb-5 flex gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between', children ? 'flex-col' : 'items-end justify-between', light && 'text-white')}>
      <div className="min-w-0">
        {typeof eyebrow === 'string' ? <span className="eyebrow">{eyebrow}</span> : eyebrow}
        <h2 className="mt-2.5 text-[1.75rem] leading-tight font-semibold sm:mt-3 sm:text-5xl">{title}</h2>
      </div>
      {children ?? (to && (
        <Link to={to} className="group flex shrink-0 items-center gap-2 text-sm font-bold">
          View all
          <span className={cn('grid h-8 w-8 place-items-center rounded-full transition group-hover:rotate-45 sm:h-9 sm:w-9', light ? 'bg-lime-300 text-forest-950' : 'bg-forest-800 text-white')}>
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Rotating showcase of top-rated real listings: circular photo, outlined name, floating detail chips. */
function Spotlight({ product, glow }: { product: Product; glow: string }) {
  const chip = 'flex items-center gap-1.5 rounded-2xl bg-white/85 px-2.5 py-1.5 text-[11px] font-semibold text-forest-900 shadow-lg backdrop-blur-xl sm:gap-2 sm:px-3 sm:py-2 sm:text-xs';
  const enter = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };
  return (
    <div className={cn(STAGE, 'relative aspect-square')}>
      <motion.div animate={{ backgroundColor: glow }} transition={{ duration: 0.8 }} className="absolute inset-[10%] rounded-full opacity-50 blur-3xl" />
      <AnimatePresence mode="popLayout">
        <motion.span key={`word-${product._id}`} {...enter} transition={{ duration: 0.5 }} aria-hidden
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display text-[4.5rem] leading-none font-bold whitespace-nowrap text-transparent select-none [-webkit-text-stroke:1.5px_rgba(6,28,21,.2)] sm:text-[8rem]">
          {product.name.split(' ')[0]}
        </motion.span>
        <motion.div key={`img-${product._id}`} initial={{ opacity: 0, scale: 0.8, rotate: -25 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 1.08, rotate: 15 }}
          transition={{ type: 'spring', stiffness: 110, damping: 18 }}
          className="absolute inset-[12%] overflow-hidden rounded-full border-[6px] border-white/85 sm:border-[10px] bg-sand shadow-[0_40px_80px_-30px_rgba(6,28,21,.55)]">
          <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover" />
        </motion.div>
        <motion.div key={`chips-${product._id}`} {...enter} transition={{ duration: 0.45, delay: 0.25 }} className="absolute inset-0">
          <span className={cn(chip, 'absolute top-[10%] left-0 sm:-left-2')}><CalendarDays className="h-3.5 w-3.5 text-forest-600 sm:h-4 sm:w-4" />Picked {timeAgo(product.harvestDate)}</span>
          <span className={cn(chip, 'absolute top-[24%] right-0')}>
            {product.reviewCount > 0
              ? <><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{product.rating.toFixed(1)} · {product.reviewCount} review{product.reviewCount > 1 ? 's' : ''}</>
              : <><Leaf className="h-4 w-4 text-forest-600" />{product.isOrganic ? 'Certified organic' : product.category.name}</>}
          </span>
          <Link to={`/products/${product._id}`} className="group absolute right-[4%] bottom-[4%] flex items-center gap-3 rounded-3xl bg-forest-900 p-1.5 pl-3.5 text-white sm:p-2 sm:pl-4 shadow-2xl transition hover:bg-forest-800">
            <span className="min-w-0">
              <span className="block max-w-36 truncate text-sm font-semibold sm:max-w-40">{product.name}</span>
              <span className="block text-xs text-white/60"><b className="text-lime-300">{formatCurrency(effectivePrice(product))}</b> /{product.unit} · {product.farmer.farm.farmName}</span>
            </span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lime-300 sm:h-10 sm:w-10 text-forest-950 transition group-hover:rotate-45"><ArrowUpRight className="h-4 w-4" /></span>
          </Link>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Spotlight + thumbnail strip; each thumbnail's progress bar advances to the next slide. */
function HeroSlides({ slides, index, setIndex, isPending, glow }: { slides: Product[]; index: number; setIndex: Dispatch<SetStateAction<number>>; isPending: boolean; glow: string }) {
  const active = slides[index];
  return (
    <>
      {isPending ? <div className={cn(STAGE, 'skeleton aspect-square rounded-full')} />
        : active ? <Spotlight product={active} glow={glow} />
        : <div className={cn(STAGE, 'grid aspect-square place-items-center rounded-full bg-white/60')}><Sprout className="h-12 w-12 text-forest-600" /></div>}
      {slides.length > 1 && (
        <div className={cn(STAGE, 'mt-4 grid grid-cols-4 gap-2 sm:mt-6')}>
          {slides.map((p, i) => (
            <button key={p._id} onClick={() => setIndex(i)} aria-label={`Show ${p.name}`} aria-current={i === index}
              className={cn('relative overflow-hidden rounded-2xl p-1.5 transition', i === index ? 'bg-white shadow-md' : 'bg-white/50 opacity-70 hover:opacity-100')}>
              <img src={p.images[0]} alt="" className="h-12 w-full rounded-xl object-cover" />
              <span className="absolute inset-x-2 bottom-0.5 h-0.5 overflow-hidden rounded-full bg-forest-900/10">
                {i === index && <span onAnimationEnd={() => setIndex((n) => (n + 1) % slides.length)} className="block h-full animate-progress rounded-full bg-forest-700 group-hover/hero:[animation-play-state:paused]" />}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Hero() {
  const { audience } = useAuth();
  const action = HERO_ACTION[audience];
  const { data, isPending } = useProducts({ sort: 'rating' }, 4);
  const slides = data?.items ?? [];
  const [index, setIndex] = useState(0);
  const tint = TINTS[index % TINTS.length]!;
  const rise = (delay: number) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay } });

  return (
    <section className="container-page">
      <motion.div initial={false} animate={{ backgroundColor: tint.bg }} transition={{ duration: 0.8 }}
        className="group/hero panel grid grid-cols-1 gap-7 p-5 pb-6 sm:gap-10 sm:p-10 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-0 lg:p-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(6,28,21,.08)_1px,transparent_0)] bg-[size:22px_22px]" />

        {/* Phones: intro → spotlight → actions. lg+: intro and actions stacked on the left, spotlight on the right. */}
        <div className="relative lg:col-span-7 lg:self-end">
          <motion.span {...rise(0)} className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-xs font-bold tracking-widest text-forest-800 uppercase backdrop-blur">
            <span className="relative flex h-2 w-2"><span className="absolute h-full w-full animate-ping rounded-full bg-lime-500 opacity-75" /><span className="relative h-2 w-2 rounded-full bg-lime-600" /></span>
            Season&apos;s spotlight
          </motion.span>
          <motion.h1 {...rise(0.08)} className="mt-5 text-[2.2rem] leading-[1.05] font-semibold tracking-tight text-forest-950 min-[380px]:text-[2.45rem] sm:mt-6 sm:text-6xl sm:leading-[1.02] lg:text-[3.6rem] xl:text-[4.25rem]">
            Fresh from the soil,<br /><span className="text-forest-600 italic">straight to your door.</span>
          </motion.h1>
          <motion.p {...rise(0.16)} className="mt-4 max-w-md text-[15px] text-forest-900/70 sm:mt-5 sm:text-lg">
            Seasonal produce listed by verified local farmers — harvest-dated, fairly priced, with no middlemen in between.
          </motion.p>
        </div>

        <motion.div {...rise(0.2)} className="relative lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center">
          <HeroSlides slides={slides} index={index} setIndex={setIndex} isPending={isPending} glow={tint.glow} />
        </motion.div>

        <div className="relative lg:col-span-7 lg:self-start">
          {/* full-width stacked buttons on phones, inline from sm */}
          <motion.div {...rise(0.24)} className="grid gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-4 lg:mt-8">
            <ButtonLink to="/products" size="lg">Explore the harvest <ArrowRight className="h-4 w-4" /></ButtonLink>
            <Link to={action.to}
              className="group inline-flex h-13 items-center justify-center gap-3 rounded-full border border-forest-900/15 bg-white/60 text-sm font-bold text-forest-900 transition hover:bg-white sm:h-auto sm:border-0 sm:bg-transparent sm:hover:bg-transparent">
              <span className="grid h-9 w-9 place-items-center rounded-full transition group-hover:bg-forest-900 group-hover:text-white sm:h-11 sm:w-11 sm:border sm:border-forest-900/15 sm:bg-white/60"><action.Icon className="h-4 w-4" /></span>
              {action.label}
            </Link>
          </motion.div>
          <motion.ul {...rise(0.32)} className="mt-6 grid grid-cols-3 gap-2 border-t border-forest-900/10 pt-5 sm:mt-10 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-3 sm:pt-6">
            {TRUST.map(({ Icon, label }) => (
              <li key={label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/55 px-1 py-2.5 text-center text-[11px] leading-tight font-semibold text-forest-900/75 sm:flex-row sm:gap-2 sm:bg-transparent sm:p-0 sm:text-sm">
                <Icon className="h-4 w-4 text-forest-600" />{label}
              </li>
            ))}
          </motion.ul>
        </div>
      </motion.div>
    </section>
  );
}

/** Endless strip of the newest real listings with their harvest age; pauses on hover. */
function HarvestTicker() {
  const { data } = useProducts({ sort: 'newest' }, 12);
  const items = data?.items ?? [];
  if (items.length < 3) return null;
  return (
    <section className="mt-8 mb-12 sm:mt-12 sm:mb-16" aria-label="Fresh off the farm">
      <p className="container-page mb-3 flex items-center gap-2 text-xs font-bold tracking-widest text-forest-700 uppercase">
        <span className="h-2 w-2 animate-pulse rounded-full bg-lime-500" />Fresh off the farm
      </p>
      <div className="group flex overflow-hidden border-y border-forest-900/8 bg-white/40 py-3 [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)]">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 animate-marquee gap-3 pr-3 group-hover:[animation-play-state:paused]">
            {items.map((p) => (
              <li key={p._id}>
                <Link to={`/products/${p._id}`} tabIndex={copy ? -1 : undefined} className="flex items-center gap-3 rounded-full bg-white py-1.5 pr-5 pl-1.5 shadow-sm transition hover:shadow-md">
                  {p.images[0] && <img src={p.images[0]} alt="" loading="lazy" className="h-10 w-10 rounded-full object-cover" />}
                  <span className="whitespace-nowrap">
                    <span className="block text-sm font-semibold">{p.name}</span>
                    <span className="block text-xs text-forest-900/55"><b className="text-forest-700">{formatCurrency(effectivePrice(p))}</b>/{p.unit} · picked {timeAgo(p.harvestDate)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

function Categories() {
  const { data = [], isPending } = useQuery({ queryKey: ['categories'], queryFn: catalogService.categories });
  return (
    <section className="container-page">
      <Reveal><SectionHeading eyebrow="Browse" title="Shop by category" to="/products" /></Reveal>
      <ScrollRow className="rail gap-3 [--rail-item:6.5rem] sm:gap-4 sm:[--rail-item:8rem] md:grid-cols-6 lg:grid-cols-8">
        {isPending && Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-36 rounded-[1.75rem]" />)}
        {data.map((c, i) => (
          <Reveal key={c._id} delay={i * 0.04}>
            <Link to={`/products?category=${c._id}`} className="group flex h-full flex-col items-center gap-2.5 rounded-[1.75rem] bg-white/70 p-2.5 pb-3.5 backdrop-blur transition hover:-translate-y-1 hover:bg-white">
              <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-full bg-gradient-to-br from-lime-100 to-forest-100">
                {c.image ? <img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" /> : <Sprout className="h-8 w-8 text-forest-600" />}
              </span>
              <span className="flex min-h-8 items-center text-center text-xs leading-tight font-bold sm:text-sm">{c.name}</span>
            </Link>
          </Reveal>
        ))}
      </ScrollRow>
    </section>
  );
}

function TabbedProducts() {
  const [tab, setTab] = useState(TABS[0]!);
  const { data, isPending } = useProducts(tab.query);
  return (
    <Section>
      <Reveal>
        <SectionHeading eyebrow="Fresh picks" title="From the fields this week">
          <ScrollRow frameClassName="max-w-full self-start rounded-full bg-white/70 p-1 backdrop-blur" className="scrollbar-none flex gap-1 overflow-x-auto" role="group" aria-label="Product filters">
            {TABS.map((t) => (
              <button key={t.key} onClick={() => setTab(t)} aria-pressed={tab.key === t.key} className="relative shrink-0 rounded-full px-3.5 py-2 text-sm font-bold whitespace-nowrap sm:px-4">
                {tab.key === t.key && <motion.span layoutId="home-tab" className="absolute inset-0 rounded-full bg-forest-800" />}
                <span className={cn('relative', tab.key === t.key ? 'text-white' : 'text-forest-900/60')}>{t.label}</span>
              </button>
            ))}
          </ScrollRow>
        </SectionHeading>
      </Reveal>
      <AnimatePresence mode="wait">
        <motion.div key={tab.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.25 }}>
          {isPending ? <ProductGridSkeleton scroll /> : data?.items.length
            ? <ProductGrid products={data.items} scroll />
            : <EmptyState title="Fresh harvests are on the way" description="Our farmers are listing their produce. Check back very soon!" />}
        </motion.div>
      </AnimatePresence>
    </Section>
  );
}

function Offers() {
  const { data } = useProducts({ offers: true }, 4);
  if (!data?.items.length) return null;
  return (
    <Section>
      <div className="panel bg-forest-900 p-5 sm:p-10">
        <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative">
          <SectionHeading light title="Fresh deals, fair to farmers" to="/products?offers=true"
            eyebrow={<span className="eyebrow bg-amber-400 text-forest-950"><Percent className="h-3.5 w-3.5" />Offers</span>} />
          <ProductGrid products={data.items} scroll />
        </div>
      </div>
    </Section>
  );
}

function Seasonal() {
  const { data } = useProducts({ seasonal: true }, 4);
  if (!data?.items.length) return null;
  return (
    <Section>
      <Reveal><SectionHeading eyebrow="In season" title="Nature's timing, at its best" to="/products?seasonal=true" /></Reveal>
      <ProductGrid products={data.items} scroll />
    </Section>
  );
}

function NearbyFarmers() {
  const { user } = useAuth();
  const city = user?.addresses.find((a) => a.isDefault)?.city ?? user?.addresses[0]?.city;
  const { data = [] } = useQuery({ queryKey: ['farmers', city], queryFn: () => catalogService.farmers({ near: city, limit: 6 }) });
  if (!data.length) return null;
  return (
    <Section>
      <Reveal><SectionHeading eyebrow="Our growers" title="Meet the farmers" /></Reveal>
      <ScrollRow className="rail gap-3 [--rail-item:82%] sm:gap-4 sm:[--rail-item:20rem] md:grid-cols-2 lg:grid-cols-3">
        {data.map((f, i) => (
          <Reveal key={f._id} delay={i * 0.05}>
            <Link to={`/farmers/${f._id}`} className="card group flex h-full items-center gap-4 p-4 transition hover:-translate-y-1 hover:bg-white">
              <Avatar src={f.avatar} name={f.name} className="h-14 w-14 rounded-2xl text-lg sm:h-16 sm:w-16 sm:rounded-3xl" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-display text-lg font-semibold"><span className="truncate">{f.farm.farmName}</span><BadgeCheck className="h-4 w-4 shrink-0 text-forest-600" /></p>
                <p className="flex items-center gap-1 text-sm text-forest-900/55">
                  <MapPin className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{f.farm.city}, {f.farm.state}</span>
                  {f.isNear && <span className="shrink-0 rounded-full bg-lime-200 px-2 py-0.5 text-[10px] font-bold tracking-wide text-forest-800 uppercase">Near you</span>}
                </p>
                <Stars value={f.farm.rating} count={f.farm.reviewCount} />
              </div>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-forest-900/30 transition group-hover:rotate-45 group-hover:text-forest-900" />
            </Link>
          </Reveal>
        ))}
      </ScrollRow>
    </Section>
  );
}

/** Farmer sign-up pitch — only for guests; signed-in accounts already have their role. */
function FarmerCta() {
  if (useAuth().user) return null;
  return (
    <Section>
      <Reveal>
        <div className="panel bg-gradient-to-br from-lime-300 to-lime-200 p-6 sm:p-14">
          <Tractor className="absolute -right-6 -bottom-8 h-40 w-40 text-forest-900/10 sm:h-56 sm:w-56" />
          <h2 className="max-w-xl text-3xl font-semibold sm:text-5xl">Grow it. List it. Get paid fairly.</h2>
          <p className="mt-3 max-w-lg text-[15px] text-forest-900/70 sm:mt-4 sm:text-base">Join Veggify as a farmer, set your own prices and sell directly to families in your region.</p>
          <ButtonLink to="/register?role=farmer" size="lg" className="relative mt-6 sm:mt-7">Start selling <ArrowRight className="h-4 w-4" /></ButtonLink>
        </div>
      </Reveal>
    </Section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <HarvestTicker />
      <Categories />
      <TabbedProducts />
      <Offers />
      <Seasonal />
      <NearbyFarmers />
      <FarmerCta />
    </>
  );
}
