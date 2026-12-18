import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { PermissionChips } from '@/components/common/AdminPermissions';
import { PasswordForm, ProfileForm } from '@/components/common/ProfileForms';
import { ButtonLink } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Display';

/** What this admin can do in the panel, and (for the super admin) a way into team management. */
function AccessCard() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <section className="card relative overflow-hidden p-5 sm:p-6">
      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-lime-300/30 blur-2xl" />
      <div className="relative flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest-800 text-lime-300"><ShieldCheck className="h-4.5 w-4.5" /></span>
        <div className="min-w-0">
          <h2 className="text-xl font-semibold">{user.isSuperAdmin ? 'Super admin' : 'Admin access'}</h2>
          <p className="text-sm text-forest-900/55">
            {user.isSuperAdmin ? 'You own this workspace and can manage every section and the admin team.' : 'Sections of the admin panel you can use.'}
          </p>
        </div>
      </div>
      <div className="relative mt-4"><PermissionChips admin={user} /></div>
      {user.isSuperAdmin
        ? <ButtonLink to="/admin/team" variant="outline" size="sm" className="relative mt-5 max-sm:w-full">Manage admin team <ArrowRight className="h-4 w-4" /></ButtonLink>
        : <p className="relative mt-4 text-xs text-forest-900/50">Need access to another section? Ask the super admin.</p>}
    </section>
  );
}

export default function AdminProfile() {
  return (
    <>
      <PageHeader title="Profile" description="Your personal details, access and security." />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5"><ProfileForm /><AccessCard /></div>
        <PasswordForm />
      </div>
    </>
  );
}
