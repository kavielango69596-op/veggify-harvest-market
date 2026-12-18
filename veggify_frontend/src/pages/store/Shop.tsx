import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SlidersHorizontal, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { catalogService } from '@/services/catalog';
import { SORT_OPTIONS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { Input, Switch } from '@/components/ui/Field';
import { Select } from '@/components/ui/Pickers';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Table';
import { ScrollRow } from '@/components/ui/ScrollRow';

const FLAGS = [
  { key: 'organic', label: 'Organic only' },
  { key: 'seasonal', label: 'Seasonal' },
  { key: 'offers', label: 'On offer' },
] as const;

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const get = (k: string) => params.get(k) ?? '';
  const debounced = useDebounce(params.toString());

  /** Updates URL params (resetting pagination) so filters are shareable and survive refresh. */
  const setMany = (updates: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    if (!('page' in updates)) next.delete('page');
    setParams(next, { replace: true });
  };
  const set = (key: string, value: string) => setMany({ [key]: value });

  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: catalogService.categories });
  const query = useQuery({
    queryKey: ['products', debounced],
    queryFn: () => {
      const p = new URLSearchParams(debounced);
      const num = (k: string) => (p.get(k) ? Number(p.get(k)) : undefined);
      return catalogService.products({
        search: p.get('search') || undefined, category: p.get('category') || undefined, location: p.get('location') || undefined,
        minPrice: num('minPrice'), maxPrice: num('maxPrice'), organic: p.get('organic') === 'true' || undefined,
        seasonal: p.get('seasonal') === 'true' || undefined, offers: p.get('offers') === 'true' || undefined,
        sort: p.get('sort') || 'newest', page: num('page') ?? 1, limit: 12,
      });
    },
    placeholderData: keepPreviousData,
  });

  const activeCount = ['category', 'location', 'minPrice', 'maxPrice', ...FLAGS.map((f) => f.key)].filter((k) => params.get(k)).length;
  const categoryName = categories.find((c) => c._id === get('category'))?.name;

  const filters = (
    <div className="space-y-5">
      <Select label="Category" placeholder="All categories" value={get('category')} onChange={(v) => set('category', v)}
        options={categories.map((c) => ({ value: c._id, label: c.name }))} />
      <div>
        <p className="label">Price range (₹)</p>
        <div className="grid grid-cols-2 gap-2">
          <Input type="number" min={0} placeholder="Min" value={get('minPrice')} onChange={(e) => set('minPrice', e.target.value)} aria-label="Minimum price" />
          <Input type="number" min={0} placeholder="Max" value={get('maxPrice')} onChange={(e) => set('maxPrice', e.target.value)} aria-label="Maximum price" />
        </div>
      </div>
      <Input label="Location" placeholder="City or district" value={get('location')} onChange={(e) => set('location', e.target.value)} />
      <div className="space-y-2">
        {FLAGS.map((f) => <Switch key={f.key} label={f.label} checked={get(f.key) === 'true'} onChange={(e) => set(f.key, e.target.checked ? 'true' : '')} />)}
      </div>
      {activeCount > 0 && <Button variant="ghost" className="w-full" onClick={() => setParams({}, { replace: true })}>Clear all filters</Button>}
    </div>
  );

  return (
    <div className="container-page">
      <div className="panel mb-5 bg-forest-900 px-5 py-7 text-white sm:mb-8 sm:px-10 sm:py-10">
        <div className="absolute -top-16 -right-16 h-56 w-56 rounded-full bg-lime-400/20 blur-3xl" />
        <span className="eyebrow bg-white/10 text-lime-200">The market</span>
        <h1 className="mt-3 truncate text-3xl font-semibold sm:text-6xl">{get('search') ? `“${get('search')}”` : categoryName ?? 'All fresh produce'}</h1>
        <p className="relative mt-2 text-sm text-white/60 sm:text-base">{query.data ? `${query.data.total} products from verified farms` : 'Finding the freshest picks…'}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
        <aside className="card hidden self-start p-5 lg:sticky lg:top-28 lg:block">
          <h2 className="mb-5 text-xl font-semibold">Filters</h2>
          {filters}
        </aside>

        <section className="min-w-0">
          {/* Phones use the header search; here they get Filters + Sort side by side. */}
          <div className="mb-4 flex items-center gap-2 sm:mb-5 sm:gap-3">
            <Input className="hidden flex-1 md:block" placeholder="Search products…" value={get('search')} onChange={(e) => set('search', e.target.value)} aria-label="Search products" />
            <Button variant="outline" className="flex-1 md:flex-none lg:hidden" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal className="h-4 w-4" />Filters{activeCount > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-forest-800 text-[10px] text-white">{activeCount}</span>}
            </Button>
            <Select className="flex-1 md:w-52 md:flex-none" value={get('sort') || 'newest'} onChange={(v) => set('sort', v)} options={SORT_OPTIONS} aria-label="Sort products" />
          </div>

          {categories.length > 0 && (
            <ScrollRow frameClassName="mb-4 lg:hidden" className="scrollbar-none -mx-4 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 sm:-mx-6 sm:px-6" role="group" aria-label="Categories">
              {[{ _id: '', name: 'All' }, ...categories].map((c) => (
                <button key={c._id} onClick={() => set('category', c._id)} aria-pressed={get('category') === c._id}
                  className={cn('shrink-0 snap-start rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition',
                    get('category') === c._id ? 'bg-forest-800 text-white shadow-lg shadow-forest-900/20' : 'bg-white/75 text-forest-900/70')}>
                  {c.name}
                </button>
              ))}
            </ScrollRow>
          )}

          {activeCount > 0 && (
            <div className="mb-5 flex flex-wrap gap-2">
              {categoryName && <Chip label={categoryName} onClear={() => set('category', '')} />}
              {get('location') && <Chip label={`📍 ${get('location')}`} onClear={() => set('location', '')} />}
              {(get('minPrice') || get('maxPrice')) && <Chip label={`₹${get('minPrice') || 0} – ${get('maxPrice') || '∞'}`} onClear={() => setMany({ minPrice: '', maxPrice: '' })} />}
              {FLAGS.filter((f) => get(f.key)).map((f) => <Chip key={f.key} label={f.label} onClear={() => set(f.key, '')} />)}
            </div>
          )}

          {query.isPending ? <ProductGridSkeleton count={9} className="lg:grid-cols-3" />
            : query.isError ? <ErrorState message="We couldn't load products right now." onRetry={() => query.refetch()} />
            : query.data.items.length === 0 ? <EmptyState title="Nothing matches yet" description="Try a different search or loosen the filters." />
            : (
              <div className={cn('transition-opacity', query.isFetching && 'opacity-60')}>
                <ProductGrid products={query.data.items} className="lg:grid-cols-3" />
                <Pagination page={query.data.page} pages={query.data.pages} onChange={(p) => { set('page', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
              </div>
            )}
        </section>
      </div>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        {filters}
        <Button className="mt-5 w-full" onClick={() => setFiltersOpen(false)}>Show results</Button>
      </Modal>
    </div>
  );
}

function Chip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <button onClick={onClear} className="inline-flex items-center gap-1.5 rounded-full bg-lime-200 px-3 py-1.5 text-xs font-bold text-forest-900 transition hover:bg-lime-300">
      {label}<X className="h-3.5 w-3.5" />
    </button>
  );
}
