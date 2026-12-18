import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { AlertTriangle, Sprout } from 'lucide-react';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export function PageLoader({ className }: { className?: string }) {
  return (
    <div className={cn('grid min-h-[50vh] place-items-center', className)}>
      <div className="flex flex-col items-center gap-3 text-forest-700">
        <span className="relative grid h-14 w-14 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-lime-300/50" />
          <Sprout className="relative h-7 w-7" />
        </span>
        <span className="text-sm font-medium">Loading fresh things…</span>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-lime-100 text-forest-700">{icon ?? <Sprout className="h-7 w-7" />}</div>
      <h3 className="text-xl font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-forest-900/60">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-3xl bg-red-50 text-red-600"><AlertTriangle className="h-6 w-6" /></div>
      <h3 className="text-lg font-semibold">We couldn't load this</h3>
      <p className="mt-1 max-w-sm text-sm text-forest-900/60">{message}</p>
      {onRetry && <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

/** Renders loading / error states for a query and hands successful data to children. */
export function QueryState<T>({ query, loader, children }: { query: UseQueryResult<T>; loader?: ReactNode; children: (data: T) => ReactNode }) {
  if (query.isPending) return <>{loader ?? <PageLoader />}</>;
  if (query.isError) return <ErrorState message={getErrorMessage(query.error)} onRetry={() => query.refetch()} />;
  return <>{children(query.data)}</>;
}
