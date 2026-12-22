import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Heart, LayoutDashboard, Search, ShoppingBasket, X } from 'lucide-react';
import { ROLE_PATHS, useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useDebounce } from '@/hooks/useDebounce';
import { catalogService } from '@/services/catalog';
import { cn, effectivePrice, formatCurrency } from '@/lib/utils';
import { Logo } from '@/components/ui/Display';
import { ButtonLink } from '@/components/ui/Button';
import { Popover } from '@/components/ui/Popover';
import { AccountMenu } from './AccountMenu';
import { NotificationBell } from './NotificationBell';

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/products', label: 'Shop' },
  { to: '/products?organic=true', label: 'Organic' },
  { to: '/products?offers=true', label: 'Offers' },
];

/** Product search with live suggestions; Enter opens the highlighted product or the full results page. */
function SearchBox({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const anchor = useRef<HTMLFormElement>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = useDebounce(q.trim(), 250);
  const enabled = term.length >= 2;
  const { data, isFetching } = useQuery({ queryKey: ['search-suggest', term], queryFn: () => catalogService.products({ search: term, limit: 6 }), enabled, staleTime: 30_000 });
  const results = enabled ? data?.items ?? [] : [];
  // keep the box in step with the results page URL
  useEffect(() => { if (pathname === '/products') setQ(params.get('search') ?? ''); }, [pathname, params]);

  const close = useCallback(() => { setOpen(false); setActive(-1); }, []);
  const go = (to: string) => { close(); navigate(to); };
  const resultsPath = (text: string) => (text ? `/products?search=${encodeURIComponent(text)}` : '/products');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const highlighted = results[active];
    go(highlighted ? `/products/${highlighted._id}` : resultsPath(q.trim()));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!results.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    setOpen(true);
    setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % results.length : (i <= 0 ? results.length : i) - 1));
  };

  return (
    <form ref={anchor} onSubmit={submit} className={cn('relative', className)} role="search">
      <Search className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-forest-900/40" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
        placeholder="Search tomatoes, honey, millets…" aria-label="Search produce" aria-autocomplete="list" aria-expanded={open && enabled}
        className="h-11 w-full rounded-full border border-forest-900/10 bg-white/80 pr-10 pl-11 text-base outline-none sm:text-sm transition focus:border-forest-500 focus:ring-4 focus:ring-lime-300/40" />
      {q && (
        <button type="button" onClick={() => { setQ(''); close(); }} aria-label="Clear search"
          className="absolute top-1/2 right-2.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-forest-900/40 transition hover:bg-forest-900/5 hover:text-forest-900">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <Popover anchor={anchor} open={open && enabled} onClose={close} matchWidth>
        {results.length === 0 ? (
          <p className="px-3 py-4 text-sm text-forest-900/55">{isFetching ? 'Searching the fields…' : `No produce matches “${term}”. Try another word.`}</p>
        ) : (
          <ul role="listbox" aria-label="Suggestions">
            {results.map((p, i) => (
              <li key={p._id} role="option" aria-selected={i === active}>
                <button type="button" onPointerEnter={() => setActive(i)} onClick={() => go(`/products/${p._id}`)}
                  className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors', i === active && 'bg-lime-50')}>
                  <img src={p.images[0]} alt="" className="h-10 w-10 shrink-0 rounded-lg bg-sand object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block truncate text-xs text-forest-900/50">{p.category.name} · {p.farmer.farm.farmName}</span>
                  </span>
                  <span className="text-sm font-bold whitespace-nowrap">{formatCurrency(effectivePrice(p))}<span className="text-xs font-medium text-forest-900/45">/{p.unit}</span></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => go(resultsPath(term))}
          className="mt-1 flex w-full items-center justify-between gap-2 rounded-xl border-t border-forest-900/6 px-3 py-2.5 text-sm font-semibold text-forest-700 transition hover:bg-lime-50">
          <span className="truncate">See all results for “{term}”</span><ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </Popover>
    </form>
  );
}

export function Navbar() {
  const { user, canShop } = useAuth();
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      {/* Phones: logo + actions on one row, full-width search below. md+: a single pill. */}
      <nav className="glass container-page flex flex-wrap items-center gap-x-2 gap-y-2.5 rounded-[1.75rem] px-3 py-2.5 shadow-[0_8px_32px_-12px_rgba(6,28,21,.18)] sm:px-4 md:h-16 md:flex-nowrap md:gap-3 md:rounded-full md:py-0">
        <Link to="/" aria-label="Veggify home" className="pl-1 md:pl-0"><Logo className="[&_span]:text-xl sm:[&_span]:text-2xl" /></Link>

        <div className="ml-4 hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink key={l.label} to={l.to} end
              className={({ isActive }) => cn('rounded-full px-4 py-2 text-sm font-semibold transition', isActive && !l.to.includes('?') ? 'bg-forest-800 text-white' : 'text-forest-900/70 hover:text-forest-900')}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <SearchBox className="order-last w-full md:order-none md:mx-auto md:max-w-sm" />

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {user && canShop && (
            <Link to="/account/wishlist" className="grid h-10 w-10 place-items-center rounded-full hover:bg-forest-900/5" aria-label="Wishlist"><Heart className="h-5 w-5" /></Link>
          )}
          <NotificationBell />
          {canShop && (
            <Link to="/cart" className="relative hidden h-10 w-10 place-items-center rounded-full bg-lime-300 text-forest-950 transition hover:bg-lime-200 lg:grid" aria-label={`Basket (${count} items)`}>
              <ShoppingBasket className="h-5 w-5" />
              <AnimatePresence>
                {count > 0 && (
                  <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                    className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-forest-800 px-1 text-[10px] font-bold text-white">
                    {count}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>
          )}
          {/* Farmers and admins only browse the store: keep their workspace one click away */}
          {user && !canShop && (
            <ButtonLink to={ROLE_PATHS[user.role].home} size="sm" variant="outline" className="ml-1 hidden lg:inline-flex"><LayoutDashboard className="h-4 w-4" />Dashboard</ButtonLink>
          )}
          {user ? (
            <div className="ml-1"><AccountMenu /></div>
          ) : (
            <ButtonLink to="/login" size="sm" className="ml-1 hidden lg:inline-flex">Sign in</ButtonLink>
          )}
        </div>
      </nav>
    </header>
  );
}
