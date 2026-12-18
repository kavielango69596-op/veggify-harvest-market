import { useState, type ReactNode } from 'react';
import { Star } from 'lucide-react';
import type { Tone } from '@/lib/constants';
import { cn, initials } from '@/lib/utils';
import { ScrollRow } from './ScrollRow';

const TONES: Record<Tone, string> = {
  green: 'bg-forest-100 text-forest-800 ring-forest-600/20',
  lime: 'bg-lime-100 text-lime-800 ring-lime-600/25',
  amber: 'bg-amber-100 text-amber-800 ring-amber-600/20',
  red: 'bg-red-100 text-red-700 ring-red-600/20',
  blue: 'bg-sky-100 text-sky-800 ring-sky-600/20',
  violet: 'bg-violet-100 text-violet-800 ring-violet-600/20',
  gray: 'bg-stone-100 text-stone-700 ring-stone-500/20',
};

export function Badge({ tone = 'gray', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset', TONES[tone], className)}>
      {children}
    </span>
  );
}

export const StatusBadge = ({ meta }: { meta: { label: string; tone: Tone } }) => <Badge tone={meta.tone}>{meta.label}</Badge>;

/** Profile photo with an initials fallback when there is no photo or it fails to load. */
export function Avatar({ src, name, className }: { src?: string; name: string; className?: string }) {
  const [failed, setFailed] = useState<string>();
  return src && failed !== src ? (
    // no-referrer: Google profile photos refuse hot-linked requests that send a referrer
    <img src={src} alt={name} referrerPolicy="no-referrer" onError={() => setFailed(src)} className={cn('h-10 w-10 shrink-0 rounded-full object-cover', className)} />
  ) : (
    <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-lime-300 to-forest-400 text-sm font-bold text-forest-950', className)}>
      {initials(name)}
    </span>
  );
}

export function Stars({ value, count, size = 'sm' }: { value: number; count?: number; size?: 'sm' | 'lg' }) {
  const cls = size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5';
  return (
    <span className="inline-flex items-center gap-1">
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} className={cn(cls, i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-forest-900/10 text-transparent')} />
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-forest-900/55">{value.toFixed(1)} ({count})</span>}
    </span>
  );
}

export function RatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" onClick={() => onChange(i)} aria-label={`${i} star`} className="transition hover:scale-110">
          <Star className={cn('h-8 w-8', i <= value ? 'fill-amber-400 text-amber-400' : 'text-forest-900/20')} />
        </button>
      ))}
    </div>
  );
}

export function Logo({ light, markOnly, className }: { light?: boolean; markOnly?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden>
        <rect width="48" height="48" rx="14" fill={light ? '#a3e635' : '#0f3d2e'} />
        <path d="M11 12c7.5.6 12.6 6.4 13 15.5V37C15.6 34.2 10.4 25 11 12z" fill={light ? '#0f3d2e' : '#a3e635'} />
        <path d="M37 12c-7.5.6-12.6 6.4-13 15.5V37c8.4-2.8 13.6-12 13-25z" fill={light ? '#17523a' : '#d9f99d'} />
        <circle cx="24" cy="11.5" r="3.2" fill="#fbbf24" />
      </svg>
      {!markOnly && (
        <span className={cn('font-display text-2xl font-semibold tracking-tight', light ? 'text-white' : 'text-forest-900')}>
          veggify<span className="text-lime-500">.</span>
        </span>
      )}
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-forest-950 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-forest-900/60">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon, hint, accent }: { label: string; value: ReactNode; icon: ReactNode; hint?: string; accent?: boolean }) {
  return (
    <div className={cn('card group relative overflow-hidden p-4 transition hover:-translate-y-0.5', accent && 'border-transparent bg-forest-800 text-white')}>
      <div className={cn('absolute -top-8 -right-8 h-24 w-24 rounded-full blur-2xl transition group-hover:scale-125', accent ? 'bg-lime-400/30' : 'bg-lime-300/30')} />
      <div className={cn('mb-3 grid h-9 w-9 place-items-center rounded-xl', accent ? 'bg-lime-300 text-forest-950' : 'bg-forest-50 text-forest-700')}>{icon}</div>
      <p className={cn('text-sm font-medium', accent ? 'text-white/70' : 'text-forest-900/55')}>{label}</p>
      <p className="mt-0.5 truncate font-display text-2xl font-semibold">{value}</p>
      {hint && <p className={cn('mt-1 text-xs', accent ? 'text-lime-200' : 'text-forest-900/45')}>{hint}</p>}
    </div>
  );
}

/** Row of StatCards: swipeable on phones, a grid from md up (pass wider breakpoints via className, e.g. `lg:grid-cols-5`). */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ScrollRow className={cn('rail gap-3 [--rail-item:42%] sm:gap-4 sm:[--rail-item:13rem] md:grid-cols-3', className)}>{children}</ScrollRow>;
}

/** Pill filter row for statuses; scrolls sideways on phones with edge hints when it doesn't fit. */
export function FilterTabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollRow frameClassName="mb-4" className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2" role="group" aria-label="Filter">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition',
            value === o.value ? 'bg-forest-800 text-white shadow-md shadow-forest-900/20' : 'bg-white/70 text-forest-900/70 hover:bg-white')}>
          {o.label}
        </button>
      ))}
    </ScrollRow>
  );
}
