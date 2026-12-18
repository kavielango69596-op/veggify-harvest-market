import { Check, X } from 'lucide-react';
import { ORDER_FLOW, ORDER_STATUS } from '@/lib/constants';
import { cn, formatDateTime } from '@/lib/utils';
import type { Order } from '@/types';

export function OrderTimeline({ order }: { order: Order }) {
  const at = (s: string) => order.statusHistory.find((h) => h.status === s)?.at;
  if (order.status === 'cancelled') {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-4 text-red-700">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-red-600 text-white"><X className="h-4 w-4" /></span>
        <div>
          <p className="font-semibold">Order cancelled {at('cancelled') && <span className="font-normal">· {formatDateTime(at('cancelled')!)}</span>}</p>
          {order.cancelReason && <p className="text-sm">Reason: {order.cancelReason}</p>}
        </div>
      </div>
    );
  }
  const current = ORDER_FLOW.indexOf(order.status);
  return (
    <ol className="grid gap-4 sm:grid-cols-5 sm:gap-0">
      {ORDER_FLOW.map((status, i) => {
        const done = i <= current;
        return (
          <li key={status} className="relative flex items-center gap-3 sm:flex-col sm:text-center">
            {i > 0 && <span className={cn('absolute top-[18px] right-1/2 hidden h-1 w-full -translate-y-1/2 rounded-full sm:block', i <= current ? 'bg-forest-600' : 'bg-forest-900/10')} />}
            <span className={cn('relative grid h-9 w-9 shrink-0 place-items-center rounded-full border-4 border-cream transition',
              done ? 'bg-forest-700 text-white' : 'bg-forest-900/10 text-forest-900/40', i === current && 'ring-4 ring-lime-300')}>
              {done ? <Check className="h-4 w-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
            </span>
            <div className="sm:mt-2">
              <p className={cn('text-sm font-semibold', !done && 'text-forest-900/45')}>{ORDER_STATUS[status].label}</p>
              {at(status) && <p className="text-xs text-forest-900/50">{formatDateTime(at(status)!)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
