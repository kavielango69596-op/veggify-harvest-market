import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { orderService } from '@/services/orders';
import { OrderDetailView } from '@/components/order/OrderDetailView';
import { QueryState } from '@/components/ui/Feedback';

const BACK = { customer: '/account/orders', farmer: '/farmer/orders', admin: '/admin/orders' } as const;

export default function OrderDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const role = user!.role;
  const query = useQuery({ queryKey: ['order', id], queryFn: () => orderService.detail(id) });
  return (
    <>
      <Link to={BACK[role]} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-forest-900/60 hover:text-forest-900"><ArrowLeft className="h-4 w-4" />All orders</Link>
      <QueryState query={query}>{(order) => <OrderDetailView order={order} role={role} />}</QueryState>
    </>
  );
}
