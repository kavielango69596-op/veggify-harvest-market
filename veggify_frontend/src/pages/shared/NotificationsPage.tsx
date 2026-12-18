import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, CreditCard, Package, Settings, Trash2, Truck, X } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { accountService } from '@/services/account';
import { cn, timeAgo } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Display';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import type { Notification } from '@/types';

const ICONS = { order: Package, payment: CreditCard, delivery: Truck, system: Settings };
const invalidate = [['notifications']];

export default function NotificationsPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const query = useQuery({ queryKey: ['notifications'], queryFn: accountService.notifications });
  const markRead = useApiMutation(accountService.markRead, { invalidate });
  const markAll = useApiMutation(accountService.markAllRead, { success: 'All caught up!', invalidate });
  const remove = useApiMutation(accountService.deleteNotification, { invalidate });
  const clearAll = useApiMutation(accountService.clearNotifications, { success: 'Notifications cleared', invalidate });

  const list = query.data ?? [];
  const unread = list.filter((n) => !n.read).length;

  const open = (n: Notification) => {
    if (!n.read) markRead.mutate(n._id);
    if (n.link) navigate(n.link);
  };
  const clear = async () => {
    if (await confirm({ title: 'Clear all notifications?', message: 'This permanently deletes every notification. It can’t be undone.', confirmText: 'Clear all', danger: true })) {
      clearAll.mutate(undefined);
    }
  };

  return (
    <>
      <PageHeader title="Notifications" description={unread ? `${unread} unread update${unread > 1 ? 's' : ''}` : 'Order, payment and delivery updates.'}
        actions={list.length > 0 && (
          <>
            {unread > 0 && <Button variant="outline" size="sm" loading={markAll.isPending} onClick={() => markAll.mutate(undefined)}><CheckCheck className="h-3.5 w-3.5" />Mark all read</Button>}
            <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50" loading={clearAll.isPending} onClick={clear}><Trash2 className="h-3.5 w-3.5" />Clear all</Button>
          </>
        )} />
      <QueryState query={query}>
        {(items) => items.length === 0 ? <EmptyState icon={<Bell className="h-7 w-7" />} title="You're all caught up" description="Updates about your orders and account will appear here." /> : (
          <ul className="card divide-y divide-forest-900/6 overflow-hidden">
            <AnimatePresence initial={false}>
              {items.map((n) => {
                const Icon = ICONS[n.type];
                return (
                  <motion.li key={n._id} layout exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }}
                    className={cn('group flex items-start gap-1 pr-2 transition hover:bg-lime-50/60', !n.read && 'bg-lime-50/70')}>
                    <button onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left">
                      <span className={cn('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl', n.read ? 'bg-forest-900/5 text-forest-900/50' : 'bg-forest-800 text-lime-300')}><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">{n.title}</span>
                          {!n.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime-500" aria-label="Unread" />}
                          <span className="ml-auto shrink-0 text-[11px] text-forest-900/40">{timeAgo(n.createdAt)}</span>
                        </span>
                        <span className="line-clamp-2 text-[13px] leading-snug text-forest-900/60">{n.message}</span>
                      </span>
                    </button>
                    <button onClick={() => remove.mutate(n._id)} disabled={remove.isPending && remove.variables === n._id} aria-label="Delete notification" title="Delete"
                      className="mt-3 grid h-7 w-7 shrink-0 place-items-center rounded-full text-forest-900/35 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </QueryState>
    </>
  );
}
