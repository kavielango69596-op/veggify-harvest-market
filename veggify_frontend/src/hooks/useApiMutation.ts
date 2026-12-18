import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api';

/**
 * Thin wrapper around useMutation: shows success/error toasts and invalidates
 * the given query keys — keeps every page's mutation code to one line.
 */
export function useApiMutation<TVars, TData = unknown>(
  fn: (vars: TVars) => Promise<TData>,
  { success, invalidate = [], onSuccess }: { success?: string; invalidate?: unknown[][]; onSuccess?: (data: TData, vars: TVars) => void } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      if (success) toast.success(success);
      invalidate.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
      onSuccess?.(data, vars);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}
