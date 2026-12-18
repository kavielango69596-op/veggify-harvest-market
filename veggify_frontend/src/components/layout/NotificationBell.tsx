import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { accountService } from '@/services/account';

const notificationsPath = (role?: string) =>
  role === 'farmer' ? '/farmer/notifications' : role === 'admin' ? '/admin/notifications' : '/account/notifications';

/** Bell with unread badge; polls so order/payment/delivery updates surface without a reload. */
export function NotificationBell({ className = '' }: { className?: string }) {
  const { user } = useAuth();
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: accountService.notifications, enabled: !!user, refetchInterval: 60_000 });
  const unread = data?.filter((n) => !n.read).length ?? 0;
  return (
    <Link to={notificationsPath(user?.role)} aria-label={`Notifications (${unread} unread)`}
      className={`relative grid h-10 w-10 place-items-center rounded-full transition hover:bg-forest-900/5 ${className}`}>
      <Bell className="h-5 w-5" />
      {unread > 0 && (
        <span className="absolute top-1 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  );
}
