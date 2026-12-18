import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, MapPin, Phone, Star, Tractor, User as UserIcon } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { orderService } from '@/services/orders';
import { CUSTOMER_CANCELLABLE, NEXT_STATUS, ORDER_STATUS, PAYMENT_METHOD_LABEL, PAYMENT_STATUS } from '@/lib/constants';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Display';
import type { Order, OrderStatus, Role } from '@/types';
import { ComplaintDialog, ReviewDialog, type ReviewTargetInfo } from './OrderDialogs';
import { OrderTimeline } from './OrderTimeline';

const Panel = ({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) => (
  <div className="card p-5">
    <h3 className="mb-3 flex items-center gap-2 font-sans text-sm font-bold tracking-wide text-forest-900/60 uppercase">{icon}{title}</h3>
    {children}
  </div>
);

/** One order view for all roles; the available actions depend on `role`. */
export function OrderDetailView({ order, role }: { order: Order; role: Role }) {
  const confirm = useConfirm();
  const [review, setReview] = useState<ReviewTargetInfo | null>(null);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const invalidate = [['order', order._id], ['orders'], ['farmer-orders'], ['farmer-stats']];

  const statusMutation = useApiMutation(
    ({ status, note }: { status: OrderStatus; note?: string }) => orderService.updateStatus(order._id, status, note),
    { success: 'Order updated', invalidate },
  );
  const cancelMutation = useApiMutation((reason: string) => orderService.cancel(order._id, reason), { success: 'Order cancelled', invalidate });

  const cancel = async () => {
    const res = await confirm({ title: 'Cancel this order?', message: 'Stock is released back to the farmer. Prepaid amounts are refunded to your original payment method.', confirmText: 'Cancel order', danger: true, reasonLabel: 'Reason for cancelling' });
    if (res) cancelMutation.mutate(res.reason);
  };
  const reject = async () => {
    const res = await confirm({ title: 'Reject this order?', message: 'The customer will be notified and any payment refunded.', confirmText: 'Reject order', danger: true, reasonLabel: 'Reason for rejecting' });
    if (res) statusMutation.mutate({ status: 'cancelled', note: res.reason });
  };

  const next = NEXT_STATUS[order.status];
  const delivered = order.status === 'delivered';

  return (
    <div className="space-y-5">
      <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-xs font-semibold tracking-widest text-forest-900/50 uppercase">Order</p>
          <h1 className="text-3xl font-semibold">#{order.orderNumber}</h1>
          <p className="text-sm text-forest-900/55">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge meta={ORDER_STATUS[order.status]} />
          <StatusBadge meta={PAYMENT_STATUS[order.paymentStatus]} />
        </div>
      </div>

      <div className="card p-5 sm:p-6"><OrderTimeline order={order} /></div>

      {(role !== 'admin') && (
        <div className="flex flex-wrap gap-2">
          {role === 'farmer' && order.status === 'placed' && (
            <>
              <Button loading={statusMutation.isPending} onClick={() => statusMutation.mutate({ status: 'accepted' })}>Accept order</Button>
              <Button variant="outline" onClick={reject}>Reject</Button>
            </>
          )}
          {role === 'farmer' && next && (
            <Button variant="lime" loading={statusMutation.isPending} onClick={() => statusMutation.mutate({ status: next })}>Mark as {ORDER_STATUS[next].label}</Button>
          )}
          {role === 'customer' && CUSTOMER_CANCELLABLE.includes(order.status) && <Button variant="outline" onClick={cancel} loading={cancelMutation.isPending}>Cancel order</Button>}
          {role === 'customer' && delivered && !order.farmerReviewed && (
            <Button variant="lime" onClick={() => setReview({ targetType: 'farmer', target: order.farmer._id, name: order.farmer.farm.farmName })}><Star className="h-4 w-4" />Rate farmer</Button>
          )}
          {role === 'customer' && order.status !== 'placed' && <Button variant="ghost" onClick={() => setComplaintOpen(true)}>Report an issue</Button>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="card divide-y divide-forest-900/6 p-2">
          {order.items.map((item) => (
            <div key={item.product} className="flex items-center gap-4 p-3">
              <img src={item.image} alt="" className="h-16 w-16 shrink-0 rounded-2xl bg-sand object-cover" />
              <div className="min-w-0 flex-1">
                <Link to={`/products/${item.product}`} className="font-semibold hover:underline">{item.name}</Link>
                <p className="text-sm text-forest-900/55">{item.quantity} {item.unit} × {formatCurrency(item.price)}</p>
                {role === 'customer' && delivered && !item.reviewed && (
                  <button onClick={() => setReview({ targetType: 'product', target: item.product, name: item.name })} className="mt-1 text-xs font-bold text-forest-600 hover:underline">Rate product</button>
                )}
              </div>
              <p className="font-bold">{formatCurrency(item.price * item.quantity)}</p>
            </div>
          ))}
          <div className="space-y-1.5 p-4 text-sm">
            <div className="flex justify-between"><span className="text-forest-900/60">Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
            {order.discount > 0 && <div className="flex justify-between text-forest-600"><span>Discount</span><span>-{formatCurrency(order.discount)}</span></div>}
            <div className="flex justify-between text-forest-900/60"><span>Delivery</span><span>Free</span></div>
            <div className="flex justify-between border-t border-forest-900/8 pt-2 text-base font-bold"><span>Total</span><span>{formatCurrency(order.total)}</span></div>
          </div>
        </div>

        <div className="space-y-5">
          {role !== 'farmer' && (
            <Panel title="Farmer" icon={<Tractor className="h-4 w-4" />}>
              <Link to={`/farmers/${order.farmer._id}`} className="font-semibold hover:underline">{order.farmer.farm.farmName}</Link>
              <p className="text-sm text-forest-900/60">{order.farmer.name} · {order.farmer.farm.city}</p>
            </Panel>
          )}
          {role !== 'customer' && (
            <Panel title="Customer" icon={<UserIcon className="h-4 w-4" />}>
              <p className="font-semibold">{order.customer.name}</p>
              <p className="text-sm text-forest-900/60">{order.customer.email}</p>
            </Panel>
          )}
          <Panel title="Delivery address" icon={<MapPin className="h-4 w-4" />}>
            <p className="font-semibold">{order.address.fullName}</p>
            <p className="text-sm text-forest-900/65">{order.address.line1}{order.address.line2 && `, ${order.address.line2}`}<br />{order.address.city}, {order.address.state} – {order.address.pincode}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm"><Phone className="h-3.5 w-3.5" />{order.address.phone}</p>
          </Panel>
          <Panel title="Payment" icon={<CreditCard className="h-4 w-4" />}>
            <p className="font-semibold">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</p>
            <div className="mt-1"><StatusBadge meta={PAYMENT_STATUS[order.paymentStatus]} /></div>
          </Panel>
        </div>
      </div>

      <ReviewDialog orderId={order._id} info={review} onClose={() => setReview(null)} />
      <ComplaintDialog orderId={order._id} open={complaintOpen} onClose={() => setComplaintOpen(false)} />
    </div>
  );
}
