import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Banknote, Check, CreditCard, MapPin, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useConfirm } from '@/context/ConfirmContext';
import { getErrorMessage } from '@/lib/api';
import { cn, formatCurrency } from '@/lib/utils';
import { orderService } from '@/services/orders';
import { AddressFormModal } from '@/components/common/AddressForm';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Display';
import { ScrollRow } from '@/components/ui/ScrollRow';
import type { PaymentMethod } from '@/types';

const METHODS: { value: PaymentMethod; label: string; desc: string; icon: typeof Banknote }[] = [
  { value: 'cod', label: 'Cash on Delivery', desc: 'Pay when your order arrives', icon: Banknote },
  { value: 'online', label: 'Pay online', desc: 'UPI, cards & netbanking — confirmed instantly', icon: CreditCard },
];

const Choice = ({ selected, onClick, disabled, children }: { selected: boolean; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} disabled={disabled} aria-pressed={selected}
    className={cn('relative h-full w-full rounded-3xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50', selected ? 'border-forest-700 bg-lime-50' : 'border-forest-900/8 bg-white/70 hover:border-forest-900/25')}>
    {selected && <span className="absolute top-4 right-4 grid h-6 w-6 place-items-center rounded-full bg-forest-700 text-white"><Check className="h-3.5 w-3.5" /></span>}
    {children}
  </button>
);

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const addresses = user?.addresses ?? [];
  const [addressId, setAddressId] = useState(addresses.find((a) => a.isDefault)?._id ?? addresses[0]?._id ?? '');
  const [method, setMethod] = useState<PaymentMethod>('cod');
  const [addressOpen, setAddressOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const confirm = useConfirm();

  if (!items.length && !placing) return <Navigate to="/cart" replace />;
  const selectedAddress = addressId || addresses.find((a) => a.isDefault)?._id || addresses[0]?._id || '';

  const placeOrder = async () => {
    if (!selectedAddress) return void toast.error('Add a delivery address first');
    if (method === 'online') {
      const paid = await confirm({ title: 'Confirm payment', message: `You are paying ${formatCurrency(subtotal)} for ${items.length} item${items.length > 1 ? 's' : ''}. Your order is confirmed as soon as you pay.`, confirmText: `Pay ${formatCurrency(subtotal)}` });
      if (!paid) return;
    }
    setPlacing(true);
    try {
      const res = await orderService.checkout({ items: items.map((i) => ({ product: i.productId, quantity: i.quantity })), addressId: selectedAddress, paymentMethod: method });
      clear();
      toast.success(method === 'online' ? 'Payment successful — order placed! 🌱' : 'Order placed! The farmer has been notified 🌱');
      navigate(res.orders.length === 1 ? `/account/orders/${res.orders[0]!._id}` : '/account/orders');
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="container-page">
      <PageHeader title="Checkout" description="Almost there — confirm where and how." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-semibold"><MapPin className="h-5 w-5 text-forest-600" />Delivery address</h2>
              <Button variant="ghost" size="sm" onClick={() => setAddressOpen(true)}><Plus className="h-4 w-4" />Add new</Button>
            </div>
            {addresses.length === 0 ? (
              <button onClick={() => setAddressOpen(true)} className="w-full rounded-3xl border-2 border-dashed border-forest-900/15 p-8 text-sm font-semibold text-forest-700 hover:border-lime-500">+ Add your first delivery address</button>
            ) : (
              <ScrollRow className="rail gap-3 [--rail-item:80%] sm:[--rail-item:18rem] md:grid-cols-2">
                {addresses.map((a) => (
                  <Choice key={a._id} selected={selectedAddress === a._id} onClick={() => setAddressId(a._id)}>
                    <p className="font-bold">{a.label}</p>
                    <p className="mt-1 text-sm text-forest-900/65">{a.fullName} · {a.phone}<br />{a.line1}, {a.city} – {a.pincode}</p>
                  </Choice>
                ))}
              </ScrollRow>
            )}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold"><CreditCard className="h-5 w-5 text-forest-600" />Payment method</h2>
            <div className="grid grid-cols-2 gap-3">
              {METHODS.map(({ value, label, desc, icon: Icon }) => (
                <Choice key={value} selected={method === value} onClick={() => setMethod(value)}>
                  <Icon className="h-6 w-6 text-forest-700" />
                  <p className="mt-2 pr-6 text-sm font-bold sm:text-base">{label}</p>
                  <p className="text-xs text-forest-900/60 sm:text-sm">{desc}</p>
                </Choice>
              ))}
            </div>
          </section>
        </div>

        <aside className="card h-fit p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="text-2xl font-semibold">Order summary</h2>
          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((i) => (
              <li key={i.productId} className="flex items-center gap-3">
                <img src={i.image} alt="" className="h-12 w-12 rounded-xl bg-sand object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{i.name}</p><p className="text-xs text-forest-900/50">{i.quantity} {i.unit} · {i.farmName}</p></div>
                <p className="text-sm font-bold">{formatCurrency(i.price * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2 border-t border-forest-900/8 pt-4 text-sm">
            <div className="flex justify-between"><span className="text-forest-900/60">Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-forest-900/60">Delivery</span><span className="font-semibold text-forest-600">Free</span></div>
            <div className="flex justify-between pt-2 text-lg font-bold"><span>Total</span><span>{formatCurrency(subtotal)}</span></div>
          </div>
          <Button size="lg" className="mt-5 w-full" loading={placing} onClick={placeOrder}>
            {method === 'online' ? 'Pay & place order' : 'Place order'}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-forest-900/50"><ShieldCheck className="h-3.5 w-3.5" />Prices & stock are verified securely on our servers</p>
        </aside>
      </div>
      <AddressFormModal open={addressOpen} onClose={() => setAddressOpen(false)} />
    </div>
  );
}
