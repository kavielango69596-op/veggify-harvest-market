import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ShoppingBasket, Tractor, Trash2 } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatCurrency } from '@/lib/utils';
import { QuantityStepper } from '@/components/common/QuantityStepper';
import { ButtonLink } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Display';
import { EmptyState } from '@/components/ui/Feedback';
import type { CartItem } from '@/types';

export default function Cart() {
  const { items, subtotal, update, remove } = useCart();
  const byFarm = Object.values(
    items.reduce<Record<string, CartItem[]>>((acc, i) => ((acc[i.farmerId] ??= []).push(i), acc), {}),
  );

  if (!items.length) {
    return (
      <div className="container-page max-w-2xl">
        <EmptyState icon={<ShoppingBasket className="h-7 w-7" />} title="Your basket is empty" description="Fill it with something fresh from our farmers."
          action={<ButtonLink to="/products">Start shopping</ButtonLink>} />
      </div>
    );
  }

  return (
    <div className="container-page">
      <PageHeader title="Your basket" description={`${items.length} item${items.length > 1 ? 's' : ''} from ${byFarm.length} farm${byFarm.length > 1 ? 's' : ''}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {byFarm.map((group) => (
            <div key={group[0]!.farmerId} className="card p-2">
              <p className="flex items-center gap-2 px-4 pt-3 pb-2 text-sm font-bold text-forest-700"><Tractor className="h-4 w-4" />{group[0]!.farmName}</p>
              <AnimatePresence initial={false}>
                {group.map((item) => (
                  <motion.div key={item.productId} layout exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 border-t border-forest-900/6 p-3 sm:gap-4">
                    <Link to={`/products/${item.productId}`} className="shrink-0"><img src={item.image} alt="" className="h-20 w-20 rounded-2xl bg-sand object-cover" /></Link>
                    {/* phones: name over [stepper · total]; sm+: everything on one line */}
                    <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <Link to={`/products/${item.productId}`} className="line-clamp-1 font-display text-base font-semibold hover:underline sm:text-lg">{item.name}</Link>
                        <p className="text-sm text-forest-900/55">{formatCurrency(item.price)} / {item.unit}</p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:gap-4">
                        <QuantityStepper value={item.quantity} max={item.stock} onChange={(q) => update(item.productId, q)} />
                        <p className="font-bold sm:w-24 sm:text-right">{formatCurrency(item.price * item.quantity)}</p>
                      </div>
                    </div>
                    <button onClick={() => remove(item.productId)} className="grid h-9 w-9 shrink-0 place-items-center self-start rounded-full text-forest-900/40 transition hover:bg-red-50 hover:text-red-600 sm:self-center" aria-label={`Remove ${item.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ))}
        </div>

        <aside className="card h-fit p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="text-2xl font-semibold">Summary</h2>
          <div className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-forest-900/60">Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-forest-900/60">Delivery</span><span className="font-semibold text-forest-600">Free</span></div>
            <div className="flex justify-between border-t border-forest-900/8 pt-3 text-lg font-bold"><span>Total</span><span>{formatCurrency(subtotal)}</span></div>
          </div>
          {byFarm.length > 1 && <p className="mt-4 rounded-2xl bg-lime-100 p-3 text-xs text-forest-800">Your basket has items from {byFarm.length} farms — each farm ships its part as a separate order.</p>}
          <ButtonLink to="/checkout" size="lg" className="mt-5 w-full">Checkout <ArrowRight className="h-4 w-4" /></ButtonLink>
          <p className="mt-3 text-center text-xs text-forest-900/45">Final prices and stock are confirmed at checkout.</p>
        </aside>
      </div>
    </div>
  );
}
