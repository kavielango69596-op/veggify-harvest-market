import { DeleteAccountCard, PasswordForm, ProfileForm } from '@/components/common/ProfileForms';
import { PageHeader } from '@/components/ui/Display';

export default function Profile() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Profile" description="Manage your personal details and security." />
      <div className="space-y-5"><ProfileForm /><PasswordForm /><DeleteAccountCard /></div>
    </div>
  );
}
