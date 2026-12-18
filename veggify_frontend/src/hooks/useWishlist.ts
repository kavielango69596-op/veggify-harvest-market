import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { accountService } from '@/services/account';
import { useApiMutation } from './useApiMutation';

export function useWishlist() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const enabled = user?.role === 'customer';
  const query = useQuery({ queryKey: ['wishlist'], queryFn: accountService.wishlist, enabled });
  const ids = new Set(query.data?.map((p) => p._id));
  const mutation = useApiMutation(
    ({ id, wished }: { id: string; wished: boolean }) => (wished ? accountService.removeFromWishlist(id) : accountService.addToWishlist(id)),
    { invalidate: [['wishlist']], onSuccess: (_, v) => toast.success(v.wished ? 'Removed from wishlist' : 'Saved to wishlist') },
  );

  const toggle = (id: string) => {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    if (!enabled) return toast.info('Wishlist is available for customer accounts');
    mutation.mutate({ id, wished: ids.has(id) });
  };

  return { query, isWished: (id: string) => ids.has(id), toggle };
}
