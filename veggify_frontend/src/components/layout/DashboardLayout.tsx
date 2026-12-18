import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Store, X, type LucideIcon } from 'lucide-react';
import { canAccess, useAuth, type Access } from '@/context/AuthContext';
import { authService } from '@/services/auth';
import { Logo } from '@/components/ui/Display';
import { cn } from '@/lib/utils';
import { AccountMenu } from './AccountMenu';
import { NotificationBell } from './NotificationBell';

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; access?: Access };

const COLLAPSED_KEY = 'veggify_sidebar_collapsed';

const linkClass = (collapsed: boolean, extra?: string) =>
  cn('relative flex items-center gap-3 rounded-xl py-2.5 text-sm font-semibold transition', collapsed ? 'justify-center px-0' : 'px-3', extra);

function Sidebar({ items, collapsed = false, onNavigate }: { items: NavItem[]; collapsed?: boolean; onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const label = (text: string) => <span className={cn('relative truncate', collapsed && 'sr-only')}>{text}</span>;
  const muted = 'text-white/65 hover:bg-white/5 hover:text-white';

  return (
    <div className="flex h-full flex-col bg-forest-900 p-4 text-white">
      <Link to="/" onClick={onNavigate} className={cn('flex h-10 items-center', collapsed ? 'justify-center' : 'px-1')} aria-label="Veggify home">
        <Logo light markOnly={collapsed} />
      </Link>
      {collapsed
        ? <span className="mx-auto mt-6 mb-3 h-px w-8 bg-white/10" />
        : <p className="mt-6 mb-2 px-3 text-[11px] font-bold tracking-widest text-lime-300/80 uppercase">{user?.isSuperAdmin ? 'Super admin' : user?.role === 'admin' ? 'Admin' : user?.role} workspace</p>}
      <nav className="scrollbar-none -mx-1 flex flex-col gap-0.5 overflow-y-auto px-1">
        {items.map(({ to, label: text, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} title={collapsed ? text : undefined}
            className={({ isActive }) => linkClass(collapsed, isActive ? 'text-forest-950' : muted)}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId={`nav-pill-${onNavigate ? 'm' : 'd'}`} className="absolute inset-0 rounded-xl bg-lime-300" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
                <Icon className="relative h-4.5 w-4.5 shrink-0" />{label(text)}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-0.5 border-t border-white/10 pt-3">
        <Link to="/" title={collapsed ? 'View store' : undefined} className={linkClass(collapsed, muted)}><Store className="h-4.5 w-4.5 shrink-0" />{label('View store')}</Link>
        <button onClick={logout} title={collapsed ? 'Log out' : undefined} className={linkClass(collapsed, 'w-full text-white/65 hover:bg-white/5 hover:text-red-300')}>
          <LogOut className="h-4.5 w-4.5 shrink-0" />{label('Log out')}
        </button>
      </div>
    </div>
  );
}

/** Shared shell for the Farmer and Admin workspaces — each passes its own navigation. */
export function DashboardLayout({ items: allItems }: { items: NavItem[] }) {
  const { user, setUser } = useAuth();
  const items = allItems.filter((i) => canAccess(user, i.access));
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1');
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }); }, [pathname]);
  useEffect(() => { localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0'); }, [collapsed]);

  const verification = user?.role === 'farmer' ? user.farm?.verificationStatus ?? 'unsubmitted' : null;
  // Pick up admin verification decisions without a reload
  const { data: freshUser } = useQuery({ queryKey: ['me'], queryFn: authService.me, refetchInterval: 60_000, enabled: verification === 'pending' });
  useEffect(() => {
    if (freshUser) setUser(freshUser);
  }, [freshUser, setUser]);

  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div className={cn('min-h-screen bg-cream transition-[padding] duration-300', collapsed ? 'lg:pl-24' : 'lg:pl-64')}>
      <aside className={cn('fixed inset-y-0 left-0 z-40 hidden p-3 transition-[width] duration-300 lg:block', collapsed ? 'w-24' : 'w-64')}>
        <div className="h-full overflow-hidden rounded-[1.75rem]"><Sidebar items={items} collapsed={collapsed} /></div>
      </aside>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside className="absolute inset-y-0 left-0 w-64" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 28, stiffness: 300 }}>
              <button onClick={() => setOpen(false)} className="absolute top-4 right-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white" aria-label="Close menu"><X className="h-4 w-4" /></button>
              <Sidebar items={items} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-30 bg-cream/80 backdrop-blur-xl">
        <div className="container-page flex h-16 items-center gap-3">
          <button onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-full bg-white lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <Link to="/" className="sm:hidden" aria-label="Veggify home"><Logo markOnly /></Link>
          <button onClick={() => setCollapsed((c) => !c)} className="hidden h-10 w-10 place-items-center rounded-full bg-white text-forest-900/70 transition hover:text-forest-900 lg:grid"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <ToggleIcon className="h-4.5 w-4.5" />
          </button>
          <p className="hidden truncate text-sm text-forest-900/60 sm:block">Welcome back, <span className="font-semibold text-forest-900">{user?.name.split(' ')[0]}</span> 🌱</p>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell className="bg-white" />
            <AccountMenu />
          </div>
        </div>
      </header>

      <main className="container-page pt-2 pb-12">
        {verification && verification !== 'approved' && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 sm:flex-row sm:items-center">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm text-amber-900">
              {verification === 'pending' && 'Your farm is under review. You can start selling once an admin verifies your account.'}
              {verification === 'unsubmitted' && 'Complete your farm details to request verification. Only verified farmers can list products.'}
              {verification === 'rejected' && `Verification was rejected${user?.farm?.rejectionReason ? `: ${user.farm.rejectionReason}` : ''}. Update your farm details to re-apply.`}
            </p>
            {verification !== 'pending' && <Link to="/farmer/profile" className="text-sm font-bold whitespace-nowrap text-amber-900 underline sm:ml-auto">Update farm details</Link>}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}
