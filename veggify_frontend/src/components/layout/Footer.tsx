import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck, Truck } from 'lucide-react';
import { ROLE_PATHS, useAuth, type Audience } from '@/context/AuthContext';
import { Logo } from '@/components/ui/Display';
import { cn } from '@/lib/utils';

const BADGES = [
  { icon: Leaf, label: 'Farm direct' },
  { icon: ShieldCheck, label: 'Verified farmers' },
  { icon: Truck, label: 'Doorstep delivery' },
];

type FooterLink = [label: string, to: string];
type Column = { title: string; links: FooterLink[] };

const SHOP: Column = { title: 'Shop', links: [['All produce', '/products'], ['Organic', '/products?organic=true'], ['Seasonal', '/products?seasonal=true'], ['Offers', '/products?offers=true']] };

/** Per audience: extra columns for the full footer and quick links for the slim one — only pages that audience can open. */
const FOOTER: Record<Audience, { columns: Column[]; quick: FooterLink[] }> = {
  guest: {
    columns: [
      { title: 'Account', links: [['Sign in', '/login'], ['Create account', '/register'], ['Basket', '/cart']] },
      { title: 'Farmers', links: [['Sell on Veggify', '/register?role=farmer'], ['Farmer login', '/login?role=farmer']] },
    ],
    quick: [['Sign in', '/login'], ['Sell on Veggify', '/register?role=farmer']],
  },
  customer: {
    columns: [{ title: 'My account', links: [['My orders', ROLE_PATHS.customer.orders], ['Wishlist', '/account/wishlist'], ['Addresses', '/account/addresses'], ['Basket', '/cart'], ['Help & support', '/account/support']] }],
    quick: [['My orders', ROLE_PATHS.customer.orders], ['Support', '/account/support']],
  },
  farmer: {
    columns: [{ title: 'Your farm', links: [['Dashboard', ROLE_PATHS.farmer.home], ['Products', '/farmer/products'], ['Orders', ROLE_PATHS.farmer.orders], ['Earnings', '/farmer/earnings']] }],
    quick: [['Farmer dashboard', ROLE_PATHS.farmer.home]],
  },
  admin: {
    columns: [{ title: 'Admin', links: [['Admin panel', ROLE_PATHS.admin.home], ['Notifications', ROLE_PATHS.admin.notifications], ['Profile', ROLE_PATHS.admin.profile]] }],
    quick: [['Admin panel', ROLE_PATHS.admin.home]],
  },
};

const linkCls = 'text-[13px] text-white/65 transition hover:text-white sm:text-sm';
const copyright = `© ${new Date().getFullYear()} Veggify. All rights reserved.`;

/** Full footer on the home page; a single slim strip everywhere else. */
export function Footer({ slim = false }: { slim?: boolean }) {
  const { columns: roleColumns, quick } = FOOTER[useAuth().audience];
  const columns = [SHOP, ...roleColumns];
  const quickLinks: FooterLink[] = [['Shop', '/products'], ...quick];
  return (
    <footer className={cn('relative overflow-hidden bg-forest-900 text-white max-lg:pb-tabbar', slim ? 'mt-14 rounded-t-3xl' : 'mt-16 rounded-t-[2rem]')}>
      <div className="absolute -top-24 right-0 h-56 w-56 rounded-full bg-lime-400/15 blur-3xl" />
      {slim ? (
        <div className="container-page relative flex flex-col items-center gap-3 py-5 text-center md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-3">
            <Logo light markOnly />
            <p className="text-xs text-white/50">{copyright}</p>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-5 gap-y-1.5">
            {quickLinks.map(([label, to]) => <Link key={label} to={to} className={linkCls}>{label}</Link>)}
          </nav>
        </div>
      ) : (
        <div className="container-page relative pt-10 pb-6">
          <div style={{ '--cols': columns.length } as CSSProperties}
            className="grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-[1.4fr_repeat(var(--cols),minmax(0,1fr))]">
            <div className="col-span-full lg:col-span-1">
              <Logo light />
              <p className="mt-3 max-w-sm text-sm text-white/60">Fresh produce straight from the people who grow it. Fair prices for farmers, honest food for you.</p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/80">
                {BADGES.map(({ icon: Icon, label }) => (
                  <span key={label} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1"><Icon className="h-3.5 w-3.5 text-lime-300" />{label}</span>
                ))}
              </div>
            </div>
            {columns.map((col) => (
              <div key={col.title} className="min-w-0">
                <h4 className="mb-3 text-[11px] font-bold tracking-widest text-lime-300 uppercase sm:text-xs">{col.title}</h4>
                <ul className="space-y-2.5 sm:space-y-2">
                  {col.links.map(([label, to]) => <li key={label}><Link to={to} className={linkCls}>{label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-col justify-between gap-1.5 border-t border-white/10 pt-5 text-xs text-white/50 sm:flex-row">
            <p>{copyright}</p>
            <p>Grown with care · Delivered fresh</p>
          </div>
        </div>
      )}
    </footer>
  );
}
