import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/context/AuthContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { accountService, type AddressInput } from '@/services/account';
import { Button } from '@/components/ui/Button';
import { Input, Switch } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import type { Address } from '@/types';
import { phoneSchema } from '@/lib/validation';

const schema = z.object({
  label: z.string().trim().min(1, 'e.g. Home or Work'),
  fullName: z.string().trim().min(2, 'Enter the recipient name'),
  phone: phoneSchema,
  line1: z.string().trim().min(4, 'Enter house / street'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'Enter city'),
  state: z.string().trim().min(2, 'Enter state'),
  pincode: z.string().regex(/^\d{6}$/, 'Enter a 6-digit pincode'),
  isDefault: z.boolean(),
});

/** Add / edit a delivery address in a modal. `address` undefined = create. */
export function AddressFormModal({ open, address, onClose }: { open: boolean; address?: Address; onClose: () => void }) {
  const { setUser } = useAuth();
  const { register, handleSubmit, formState: { errors } } = useForm<AddressInput>({
    resolver: zodResolver(schema),
    values: address ?? { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', isDefault: false },
  });
  const mutation = useApiMutation((data: AddressInput) => (address ? accountService.updateAddress(address._id, data) : accountService.addAddress(data)), {
    success: address ? 'Address updated' : 'Address added',
    onSuccess: (user) => { setUser(user); onClose(); },
  });

  return (
    <Modal open={open} onClose={onClose} title={address ? 'Edit address' : 'New address'} size="lg">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid gap-4 sm:grid-cols-2">
        <Input label="Label" error={errors.label?.message} {...register('label')} />
        <Input label="Full name" error={errors.fullName?.message} {...register('fullName')} />
        <Input label="Phone" inputMode="numeric" error={errors.phone?.message} {...register('phone')} />
        <Input label="Pincode" inputMode="numeric" error={errors.pincode?.message} {...register('pincode')} />
        <Input label="House, street" className="sm:col-span-2" error={errors.line1?.message} {...register('line1')} />
        <Input label="Landmark / area (optional)" className="sm:col-span-2" {...register('line2')} />
        <Input label="City" error={errors.city?.message} {...register('city')} />
        <Input label="State" error={errors.state?.message} {...register('state')} />
        <Switch label="Set as default address" className="sm:col-span-2" {...register('isDefault')} />
        <Button type="submit" className="sm:col-span-2" loading={mutation.isPending}>Save address</Button>
      </form>
    </Modal>
  );
}
