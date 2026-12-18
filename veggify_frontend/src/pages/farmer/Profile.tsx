import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';
import { VERIFICATION_STATUS } from '@/lib/constants';
import { accountService } from '@/services/account';
import { DeleteAccountCard, EditableCard, PasswordForm, ProfileForm } from '@/components/common/ProfileForms';
import { PageHeader, StatusBadge } from '@/components/ui/Display';
import { Input, Textarea } from '@/components/ui/Field';
import type { User } from '@/types';

const schema = z.object({
  farmName: z.string().trim().min(2, 'Enter your farm name'),
  description: z.string().trim().max(600, 'Keep it under 600 characters'),
  farmSize: z.string().trim(),
  address: z.string().trim().min(4, 'Enter the farm address'),
  city: z.string().trim().min(2, 'Enter city / district'),
  state: z.string().trim().min(2, 'Enter state'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit pincode'),
});
type FarmValues = z.infer<typeof schema>;
const farmValues = ({ farm }: Partial<User> = {}): FarmValues => ({
  farmName: farm?.farmName ?? '', description: farm?.description ?? '', farmSize: farm?.farmSize ?? '',
  address: farm?.address ?? '', city: farm?.city ?? '', state: farm?.state ?? '', pincode: farm?.pincode ?? '',
});

function FarmForm() {
  const { user, setUser } = useAuth();
  const status = user?.farm?.verificationStatus ?? 'unsubmitted';
  const mustSubmit = status === 'unsubmitted' || status === 'rejected';
  const [editing, setEditing] = useState(mustSubmit);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FarmValues>({ resolver: zodResolver(schema), defaultValues: farmValues(user ?? undefined) });

  const submit = handleSubmit(async (values) => {
    try {
      const updated = await accountService.updateFarm(values);
      setUser(updated);
      reset(farmValues(updated));
      setEditing(false);
      toast.success(status === 'approved' ? 'Farm details updated' : 'Submitted for verification');
    } catch (e) { toast.error(getErrorMessage(e)); }
  });

  return (
    <EditableCard title="Farm details" badge={<StatusBadge meta={VERIFICATION_STATUS[status]} />} editLabel="Edit farm"
      submitLabel={status === 'approved' ? 'Save changes' : 'Submit for verification'}
      canEdit={!mustSubmit && status !== 'pending'} editing={editing} submitting={isSubmitting}
      onEdit={() => setEditing(true)} onCancel={() => { reset(); setEditing(false); }} onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-6">
        <Input label="Farm name" className="sm:col-span-4" error={errors.farmName?.message} {...register('farmName')} />
        <Input label="Farm size" placeholder="e.g. 3 acres" className="sm:col-span-2" {...register('farmSize')} />
        <Textarea label="About your farm" rows={3} className="sm:col-span-6" placeholder="What you grow, how you grow it…" error={errors.description?.message} {...register('description')} />
        <Input label="Farm address" className="sm:col-span-6" error={errors.address?.message} {...register('address')} />
        <Input label="City / district" className="sm:col-span-2" error={errors.city?.message} {...register('city')} />
        <Input label="State" className="sm:col-span-2" error={errors.state?.message} {...register('state')} />
        <Input label="Pincode" inputMode="numeric" className="sm:col-span-2" error={errors.pincode?.message} {...register('pincode')} />
      </div>
    </EditableCard>
  );
}

export default function FarmerProfile() {
  return (
    <>
      <PageHeader title="Profile" description="Your personal, farm and security settings." />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <FarmForm />
        <div className="space-y-5"><ProfileForm /><PasswordForm /><DeleteAccountCard /></div>
      </div>
    </>
  );
}
