import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { House, LayoutDashboard, LogIn, Percent, ShoppingBasket, Store, UserRound, type LucideIcon } from 'lucide-react';
import { homeFor, useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { cn } from '@/lib/utils';

type Tab = { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: number };

/** Product pages swap the tab bar for their own buy bar (see ProductDetail) when the visitor can shop. */
const hasBuyBar = (pathname: string) => /^\/products\/[^/]+$/.test(pathname);

/** App-style floating tab bar for the storefront on phones and tablets (hidden from lg up, where the top nav takes over). */
export function MobileTabBar() {
  const { user } = useAuth();
  const { count } = useCart();
  const { pathname, search } = useLocation();
  const canBuy = !user || user.role === 'customer';
  if (canBuy && hasBuyBar(pathname)) return null;

  const tabs: Tab[] = [
    { to: '/', label: 'Home', icon: House, end: true },
    { to: '/products', label: 'Shop', icon: Store },
    { to: '/products?offers=true', label: 'Offers', icon: Percent },
    ...(canBuy ? [{ to: '/cart', label: 'Basket', icon: ShoppingBasket, badge: count }] : []),
    !user ? { to: '/login', label: 'Sign in', icon: LogIn }
      : user.role === 'customer' ? { to: '/account', label: 'Account', icon: UserRound }
      : { to: homeFor(user.role), label: 'Dashboard', icon: LayoutDashboard },
  ];
  // The most specific matching tab wins, so "/products?offers=true" beats "/products".
  const here = pathname + search;
  const active = tabs.filter((t) => (t.end ? pathname === t.to : here.startsWith(t.to))).at(-1)?.to;

  return (
    <nav aria-label="Primary" className="dock lg:hidden">
      <ul className="flex">
        {tabs.map(({ to, label, icon: Icon, badge }) => {
          const isActive = to === active;
          return (
            <li key={to} className="flex-1">
              <Link to={to} aria-current={isActive ? 'page' : undefined}
                className={cn('relative flex flex-col items-center gap-0.5 rounded-[1.35rem] py-2 text-[11px] font-semibold transition-colors active:scale-95',
                  isActive ? 'text-white' : 'text-forest-900/55')}>
                {isActive && <motion.span layoutId="tabbar-pill" className="absolute inset-0 rounded-[1.35rem] bg-forest-800" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
                <span className="relative">
                  <Icon className={cn('h-5 w-5', isActive && 'text-lime-300')} />
                  <AnimatePresence>
                    {!!badge && (
                      <motion.span key={badge} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                        className="absolute -top-1.5 -right-2.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-lime-400 px-1 text-[10px] font-bold text-forest-950 ring-2 ring-white">
                        {badge}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className="relative">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
