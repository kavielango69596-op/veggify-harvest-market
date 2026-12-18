import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The selected item of a row, whichever way the row marks it. */
const ACTIVE = '[aria-current="page"],[aria-pressed="true"],[aria-selected="true"]';
const EDGE = 4; // px of slack before an edge counts as "more content"

type Props = HTMLAttributes<HTMLDivElement> & {
  /** Classes for the outer frame (spacing, visibility, card surface). `className` styles the scrolling row itself. */
  frameClassName?: string;
};

/**
 * Horizontal scroller that tells people there's more: the edge with hidden content fades out and gets an arrow
 * button, and the selected item (aria-current / aria-pressed / aria-selected) is kept in view.
 * When the row fits (e.g. a `.rail` that becomes a grid from md up) it renders exactly like a plain div.
 */
export function ScrollRow({ frameClassName, className, children, ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ start: false, end: false });
  const lastActive = useRef<Element | null>(null);

  const measure = () => {
    const el = ref.current;
    if (!el) return;
    const start = el.scrollLeft > EDGE;
    const end = el.scrollLeft + el.clientWidth < el.scrollWidth - EDGE;
    setMore((m) => (m.start === start && m.end === end ? m : { start, end }));
  };

  // Re-measure after every render (content may have changed) and centre a newly selected item.
  useLayoutEffect(() => {
    measure();
    const el = ref.current;
    const active = el?.querySelector(ACTIVE) ?? null;
    if (!el || !active || active === lastActive.current) return;
    const first = lastActive.current === null;
    lastActive.current = active;
    const box = el.getBoundingClientRect();
    const item = active.getBoundingClientRect();
    if (first && item.left >= box.left && item.right <= box.right) return; // already visible on load: leave the row at its start
    el.scrollBy({ left: item.left + item.width / 2 - (box.left + box.width / 2), behavior: first ? 'instant' : 'smooth' });
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener('scroll', measure, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener('scroll', measure); };
  }, []);

  const page = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <div className={cn('relative min-w-0', frameClassName)}>
      <div ref={ref} data-more-start={more.start || undefined} data-more-end={more.end || undefined} className={cn('scroll-hint', className)} {...rest}>
        {children}
      </div>
      <AnimatePresence>
        {(['start', 'end'] as const).filter((side) => more[side]).map((side) => {
          const Icon = side === 'start' ? ChevronLeft : ChevronRight;
          return (
            <motion.button key={side} type="button" tabIndex={-1} aria-hidden onClick={() => page(side === 'start' ? -1 : 1)}
              initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.15 }}
              className={cn('absolute top-1/2 z-10 -mt-4 grid h-8 w-8 place-items-center rounded-full border border-forest-900/10 bg-white text-forest-900 shadow-[0_6px_18px_-6px_rgba(6,28,21,.45)] transition-colors hover:bg-lime-50',
                side === 'start' ? 'left-1' : 'right-1')}>
              <Icon className="h-4 w-4" />
            </motion.button>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
