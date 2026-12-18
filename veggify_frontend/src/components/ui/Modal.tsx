import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode; size?: 'md' | 'lg' };

export function Modal({ open, onClose, title, children, size = 'md' }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div className="absolute inset-0 bg-forest-950/40 backdrop-blur-sm" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div role="dialog" aria-modal aria-label={title}
            className={cn('relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[2rem] bg-cream p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-[2rem] sm:p-6',
              size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md')}
            initial={{ y: 60, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 60, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}>
            {/* bottom-sheet grab handle on phones */}
            <span aria-hidden className="mx-auto -mt-1 mb-4 block h-1.5 w-10 rounded-full bg-forest-900/15 sm:hidden" />
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-forest-900/5 transition hover:bg-forest-900/10" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
