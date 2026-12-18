import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  danger?: boolean;
  /** When set, asks the user for a reason (e.g. rejection reason) before confirming. */
  reasonLabel?: string;
};
type ConfirmResult = { reason: string } | null;

const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<ConfirmResult>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [reason, setReason] = useState('');
  const resolver = useRef<(r: ConfirmResult) => void>(undefined);

  const confirm = useCallback((o: ConfirmOptions) => {
    setReason('');
    setOptions(o);
    return new Promise<ConfirmResult>((resolve) => { resolver.current = resolve; });
  }, []);

  const close = (result: ConfirmResult) => { resolver.current?.(result); setOptions(null); };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={!!options} onClose={() => close(null)} title={options?.title ?? ''}>
        <p className="text-sm text-forest-900/70">{options?.message}</p>
        {options?.reasonLabel && (
          <Textarea className="mt-4" label={options.reasonLabel} value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => close(null)}>Go back</Button>
          <Button variant={options?.danger ? 'danger' : 'primary'} disabled={!!options?.reasonLabel && !reason.trim()}
            onClick={() => close({ reason: reason.trim() })}>
            {options?.confirmText ?? 'Confirm'}
          </Button>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}
