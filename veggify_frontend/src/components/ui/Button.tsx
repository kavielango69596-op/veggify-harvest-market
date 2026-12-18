import type { ComponentProps } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const VARIANTS = {
  primary: 'bg-forest-800 text-white hover:bg-forest-700 shadow-[0_10px_30px_-12px_rgba(15,61,46,.7)]',
  lime: 'bg-lime-300 text-forest-950 hover:bg-lime-200 shadow-[0_10px_30px_-12px_rgba(132,204,22,.8)]',
  outline: 'border border-forest-900/15 bg-white/70 text-forest-900 hover:border-forest-800 hover:bg-white',
  ghost: 'text-forest-800 hover:bg-forest-900/5',
  danger: 'bg-red-600 text-white hover:bg-red-500',
} as const;

const SIZES = {
  sm: 'h-9 px-4 text-xs',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-base',
  icon: 'h-10 w-10',
} as const;

type Style = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES };

const buttonClasses = ({ variant = 'primary', size = 'md' }: Style = {}, className?: string) =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200',
    'active:scale-[.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime-300/50',
    VARIANTS[variant], SIZES[size], className,
  );

export function Button({ variant, size, loading, className, children, disabled, ...props }: ComponentProps<'button'> & Style & { loading?: boolean }) {
  return (
    <button className={buttonClasses({ variant, size }, className)} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, ...props }: LinkProps & Style) {
  return <Link className={buttonClasses({ variant, size }, className)} {...props} />;
}
