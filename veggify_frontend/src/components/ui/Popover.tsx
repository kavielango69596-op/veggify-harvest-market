import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils';

type Placement = { top: number; left: number; width: number; above: boolean };
const GAP = 8;

/**
 * Floating panel anchored to an element. Rendered in a portal with fixed positioning so cards,
 * modals and blurred headers never clip it; flips above when there is no room below.
 * Closes on outside pointer-down or Escape. `align="end"` lines its right edge up with the anchor's.
 */
export function Popover({ anchor, open, onClose, matchWidth, panelWidth = 300, align = 'start', className, children }: {
  anchor: RefObject<HTMLElement | null>; open: boolean; onClose: () => void;
  matchWidth?: boolean; panelWidth?: number; align?: 'start' | 'end'; className?: string; children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Placement>();

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (!r) return;
      const roomBelow = window.innerHeight - r.bottom;
      const above = roomBelow < 340 && r.top > roomBelow;
      const width = matchWidth ? r.width : panelWidth;
      const left = align === 'end' ? r.right - width : r.left;
      setPlace({ top: above ? r.top - GAP : r.bottom + GAP, left: Math.max(GAP, Math.min(left, window.innerWidth - width - GAP)), width, above });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => { window.removeEventListener('resize', update); window.removeEventListener('scroll', update, true); };
  }, [open, anchor, matchWidth, panelWidth, align]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!anchor.current?.contains(target) && !panel.current?.contains(target)) onClose();
    };
    // capture phase so Escape closes only this panel, not a surrounding modal
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey, true); };
  }, [open, onClose, anchor]);

  return createPortal(
    <AnimatePresence>
      {open && place && (
        <motion.div ref={panel} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.14 }}
          style={{ position: 'fixed', top: place.top, left: place.left, width: place.width, transformOrigin: place.above ? 'bottom' : 'top' }}
          className={cn('z-[80] rounded-2xl border border-forest-900/10 bg-white p-1.5 text-forest-950 shadow-[0_24px_60px_-18px_rgba(6,28,21,.35)]', place.above && '-translate-y-full', className)}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
