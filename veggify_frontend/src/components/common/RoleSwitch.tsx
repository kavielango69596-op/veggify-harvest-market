import { motion } from 'motion/react';
import { ShoppingBasket, Tractor } from 'lucide-react';
import { cn } from '@/lib/utils';

import type { PublicRole } from '@/services/auth';

export type { PublicRole };

const ROLES = [
  { value: 'customer', label: 'Customer', hint: 'Buy fresh produce', icon: ShoppingBasket },
  { value: 'farmer', label: 'Farmer', hint: 'Sell your harvest', icon: Tractor },
] as const;

/** Customer / Farmer selector shared by sign-in and sign-up. */
export function RoleSwitch({ value, onChange }: { value: PublicRole; onChange: (r: PublicRole) => void }) {
  return (
    <div role="radiogroup" aria-label="Account type" className="grid grid-cols-2 gap-2 rounded-[1.75rem] bg-forest-900/5 p-1.5">
      {ROLES.map(({ value: v, label, hint, icon: Icon }) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className="relative flex flex-col items-center gap-2 rounded-3xl px-2 py-3 text-center min-[400px]:flex-row min-[400px]:gap-3 min-[400px]:px-3 min-[400px]:text-left">
          {value === v && <motion.span layoutId="role-switch" className="absolute inset-0 rounded-3xl bg-white shadow-[0_8px_24px_-12px_rgba(6,28,21,.35)]" transition={{ type: 'spring', damping: 28, stiffness: 380 }} />}
          <span className={cn('relative grid h-10 w-10 shrink-0 place-items-center rounded-2xl transition', value === v ? 'bg-forest-800 text-lime-300' : 'bg-white/60 text-forest-900/50')}>
            <Icon className="h-5 w-5" />
          </span>
          <span className="relative">
            <span className={cn('block text-sm font-bold', value !== v && 'text-forest-900/60')}>{label}</span>
            <span className="block text-xs text-forest-900/50">{hint}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
