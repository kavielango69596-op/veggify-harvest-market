import { useState } from 'react';
import { MapPin, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { accountService } from '@/services/account';
import { AddressFormModal } from '@/components/common/AddressForm';
import { Button } from '@/components/ui/Button';
import { Badge, PageHeader } from '@/components/ui/Display';
import { EmptyState } from '@/components/ui/Feedback';
import type { Address } from '@/types';

export default function Addresses() {
  const { user, setUser } = useAuth();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const addresses = user?.addresses ?? [];

  const remove = useApiMutation(accountService.deleteAddress, { success: 'Address removed', onSuccess: setUser });
  const makeDefault = useApiMutation(({ _id, ...a }: Address) => accountService.updateAddress(_id, { ...a, isDefault: true }), { success: 'Default address updated', onSuccess: setUser });

  const onDelete = async (a: Address) => {
    if (await confirm({ title: 'Delete address?', message: `Remove "${a.label}" from your saved addresses?`, confirmText: 'Delete', danger: true })) remove.mutate(a._id);
  };

  return (
    <>
      <PageHeader title="Addresses" description="Where should we bring the harvest?" actions={<Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add address</Button>} />
      {addresses.length === 0 ? (
        <EmptyState icon={<MapPin className="h-7 w-7" />} title="No saved addresses" description="Add one to speed up checkout." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a._id} className="card flex flex-col p-5">
              <div className="flex items-center gap-2"><p className="font-display text-lg font-semibold">{a.label}</p>{a.isDefault && <Badge tone="green">Default</Badge>}</div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-forest-900/65">{a.fullName} · {a.phone}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} – {a.pincode}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing(a)}><Pencil className="h-3.5 w-3.5" />Edit</Button>
                {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => makeDefault.mutate(a)}><Star className="h-3.5 w-3.5" />Set default</Button>}
                <Button size="sm" variant="ghost" className="ml-auto text-red-600 hover:bg-red-50" onClick={() => onDelete(a)} aria-label="Delete address"><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <AddressFormModal open={!!editing} address={editing === 'new' ? undefined : editing ?? undefined} onClose={() => setEditing(null)} />
    </>
  );
}
