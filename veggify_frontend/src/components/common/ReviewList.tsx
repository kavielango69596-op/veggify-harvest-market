import { MessageSquareQuote } from 'lucide-react';
import { Avatar, Stars } from '@/components/ui/Display';
import { ScrollRow } from '@/components/ui/ScrollRow';
import { cn, timeAgo } from '@/lib/utils';
import type { Review } from '@/types';

/** `scroll` shows the reviews as a swipeable row on mobile instead of a long stack. */
export function ReviewList({ reviews, emptyText = 'No reviews yet.', scroll }: { reviews: Review[]; emptyText?: string; scroll?: boolean }) {
  if (!reviews.length) {
    return <div className="card flex items-center gap-3 p-6 text-sm text-forest-900/55"><MessageSquareQuote className="h-5 w-5" />{emptyText}</div>;
  }
  const Row = scroll ? ScrollRow : 'div';
  return (
    <Row className={cn(scroll ? 'rail [--rail-item:85%] sm:[--rail-item:22rem]' : 'grid', 'gap-3 sm:gap-4 md:grid-cols-2')}>
      {reviews.map((r) => (
        <article key={r._id} className="card p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <Avatar src={r.user.avatar} name={r.user.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.user.name}</p>
              <p className="text-xs text-forest-900/50">{timeAgo(r.createdAt)}{r.product && ` · ${r.product.name}`}</p>
            </div>
            <Stars value={r.rating} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-forest-900/75">{r.comment}</p>
        </article>
      ))}
    </Row>
  );
}
