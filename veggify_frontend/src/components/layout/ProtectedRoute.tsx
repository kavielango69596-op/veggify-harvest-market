import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { canAccess, homeFor, useAuth, type Access } from '@/context/AuthContext';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, PageLoader } from '@/components/ui/Feedback';
import type { Role } from '@/types';

/** Guards a route subtree by role; `allowGuest` also lets signed-out visitors through (e.g. the basket). */
export function ProtectedRoute({ roles, allowGuest = false }: { roles: Role[]; allowGuest?: boolean }) {
  const { user, initializing } = useAuth();
  const location = useLocation();
  if (initializing) return <PageLoader className="min-h-screen" />;
  if (!user) return allowGuest ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

/** Admin-panel page gate: sub-admins without the section's permission see a friendly notice. */
export function RequireAccess({ access, children }: { access: Access; children: ReactNode }) {
  const { user } = useAuth();
  if (canAccess(user, access)) return <>{children}</>;
  return (
    <EmptyState icon={<Lock className="h-7 w-7" />} title="You don't have access to this section"
      description="Your admin role doesn't include it. Ask the super admin to update your permissions."
      action={<ButtonLink to="/admin">Back to dashboard</ButtonLink>} />
  );
}
