import { NavLink, Outlet } from 'react-router-dom';
import { Bell, Heart, LifeBuoy, MapPin, Package, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/ui/Display';
import { ScrollRow } from '@/components/ui/ScrollRow';
import { cn } from '@/lib/utils';

const TABS = [
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/notifications', label: 'Notifications', icon: Bell },
  { to: '/account/support', label: 'Support', icon: LifeBuoy },
  { to: '/account/profile', label: 'Profile', icon: UserRound },
];

export function AccountLayout() {
  const { user } = useAuth();
  return (
    <div className="container-page grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
        <div className="card mb-3 flex items-center gap-3 p-3 sm:p-4">
          <Avatar src={user?.avatar} name={user?.name ?? ''} className="h-11 w-11 sm:h-12 sm:w-12" />
          <div className="min-w-0"><p className="truncate font-semibold">{user?.name}</p><p className="truncate text-xs text-forest-900/50">{user?.email}</p></div>
        </div>
        <ScrollRow frameClassName="card" className="scrollbar-none flex gap-1 overflow-x-auto p-2 lg:flex-col" role="navigation" aria-label="Account">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => cn('flex shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition',
                isActive ? 'bg-forest-800 text-white' : 'text-forest-900/70 hover:bg-lime-50')}>
              <Icon className="h-4 w-4" />{label}
            </NavLink>
          ))}
        </ScrollRow>
      </aside>
      <section className="min-w-0"><Outlet /></section>
    </div>
  );
}
