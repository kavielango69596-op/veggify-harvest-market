import type { ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { BadgeCheck, Leaf, Wallet } from 'lucide-react';
import { Logo } from '@/components/ui/Display';
import { ScrollRow } from '@/components/ui/ScrollRow';
import { Background } from './Background';

const AUTH_IMAGE = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1100&q=75&auto=format&fit=crop';
const PERKS = [
  { Icon: BadgeCheck, label: 'Verified farmers' },
  { Icon: Leaf, label: 'Harvest-dated produce' },
  { Icon: Wallet, label: 'Cash or online payment' },
];

/** Title block shared by every auth page. */
export function AuthHeading({ title, description, children }: { title: string; description: ReactNode; children?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="mb-6 sm:mb-7">
      {children}
      <h1 className="text-[2rem] leading-tight font-semibold sm:text-4xl">{title}</h1>
      <p className="mt-1.5 text-[15px] text-forest-900/60 sm:mt-2 sm:text-base">{description}</p>
    </motion.div>
  );
}

/**
 * Sign-in / sign-up shell. The photo panel is a short hero banner on phones with the form in a sheet
 * sliding over it, and a sticky side panel from lg up.
 */
export function AuthLayout() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)]">
      <Background />
      <aside className="h-[17rem] sm:h-80 lg:sticky lg:top-0 lg:h-dvh lg:p-3">
        <div className="relative flex h-full flex-col overflow-hidden bg-forest-900 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-12 text-white sm:px-8 lg:rounded-[2rem] lg:p-8">
          <motion.img src={AUTH_IMAGE} alt="" initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/55 to-forest-950/30" />
          <Link to="/" className="relative w-fit" aria-label="Veggify home"><Logo light /></Link>
          <div className="relative mt-auto">
            <h2 className="max-w-sm text-2xl leading-tight font-semibold sm:text-3xl xl:text-4xl">Good food starts with the people who grow it.</h2>
            <p className="mt-3 hidden max-w-sm text-sm text-white/70 lg:block">Buy directly from local farms — fair prices, fresher harvests, zero middlemen.</p>
            <ScrollRow frameClassName="mt-4 lg:mt-6" className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0 lg:flex-wrap" role="list">
              {PERKS.map(({ Icon, label }) => (
                <span key={label} role="listitem" className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur-md">
                  <Icon className="h-3.5 w-3.5 text-lime-300" />{label}
                </span>
              ))}
            </ScrollRow>
          </div>
        </div>
      </aside>
      <main className="relative z-10 -mt-7 flex min-h-[calc(100dvh-17rem+1.75rem)] justify-center rounded-t-[2rem] bg-cream px-5 pt-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] shadow-[0_-16px_40px_-20px_rgba(6,28,21,.35)]
        sm:px-10 lg:mt-0 lg:min-h-dvh lg:items-center lg:rounded-none lg:bg-transparent lg:py-10 lg:shadow-none">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
