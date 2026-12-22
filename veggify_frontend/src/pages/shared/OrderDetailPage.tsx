import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { canAccess, ROLE_PATHS, useAuth } from '@/context/AuthContext';
import { orderService } from '@/services/orders';
import { OrderDetailView } from '@/components/order/OrderDetailView';
import { QueryState } from '@/components/ui/Feedback';

export default function OrderDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const role = user!.role;
  // Sub-admins can reach an order from Payments or Complaints without access to the Orders list
  const back = role !== 'admin' || canAccess(user, 'orders')
    ? { to: ROLE_PATHS[role].orders, label: 'All orders' }
    : { to: ROLE_PATHS.admin.home, label: 'Dashboard' };
  const query = useQuery({ queryKey: ['order', id], queryFn: () => orderService.detail(id) });
  return (
    <>
      <Link to={back.to} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-forest-900/60 hover:text-forest-900"><ArrowLeft className="h-4 w-4" />{back.label}</Link>
      <QueryState query={query}>{(order) => <OrderDetailView order={order} role={role} />}</QueryState>
    </>
  );
}
