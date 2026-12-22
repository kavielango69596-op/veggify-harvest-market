import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, LayoutDashboard, LogOut, Package, User as UserIcon, type LucideIcon } from 'lucide-react';
import { ROLE_PATHS, useAuth } from '@/context/AuthContext';
import type { User } from '@/types';
import { Avatar } from '@/components/ui/Display';
import { Popover } from '@/components/ui/Popover';

type MenuLink = { to: string; label: string; icon: LucideIcon };

const linksFor = (user: User): MenuLink[] =>
  user.role === 'customer'
    ? [
        { to: ROLE_PATHS.customer.orders, label: 'My orders', icon: Package },
        { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
        { to: ROLE_PATHS.customer.profile, label: 'Profile', icon: UserIcon },
      ]
    : [
        { to: ROLE_PATHS[user.role].home, label: 'Dashboard', icon: LayoutDashboard },
        { to: ROLE_PATHS[user.role].profile, label: 'Profile', icon: UserIcon },
      ];

const itemClass = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors';

/** Avatar button with the signed-in user's menu. Closes on outside tap, Escape, or navigation. Shared by the store and dashboard headers. */
export function AccountMenu() {
  const { user, logout } = useAuth();
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { pathname, search } = useLocation();
  useEffect(close, [pathname, search, close]);

  if (!user) return null;
  return (
    <>
      <button ref={anchor} type="button" onClick={() => setOpen((o) => !o)} aria-label="Account menu" aria-haspopup="menu" aria-expanded={open}
        className="rounded-full ring-2 ring-transparent transition hover:ring-lime-300 aria-expanded:ring-lime-300">
        <Avatar src={user.avatar} name={user.name} />
      </button>
      <Popover anchor={anchor} open={open} onClose={close} align="end" panelWidth={232}>
        <div className="border-b border-forest-900/8 px-3 pt-2 pb-3">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-forest-900/50">{user.email}</p>
        </div>
        <nav role="menu" className="pt-1">
          {linksFor(user).map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} role="menuitem" onClick={close} className={`${itemClass} hover:bg-lime-50`}><Icon className="h-4 w-4" />{label}</Link>
          ))}
          <button type="button" role="menuitem" onClick={() => { close(); logout(); }} className={`${itemClass} text-red-600 hover:bg-red-50`}>
            <LogOut className="h-4 w-4" />Log out
          </button>
        </nav>
      </Popover>
    </>
  );
}
