import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { passwordSchema, phoneSchema } from '@/lib/validation';
import { formatDate } from '@/lib/utils';
import { adminService } from '@/services/admin';
import { PermissionChips, PermissionPicker } from '@/components/common/AdminPermissions';
import { Button } from '@/components/ui/Button';
import { Avatar, Badge, PageHeader } from '@/components/ui/Display';
import { Input, PasswordChecklist, PasswordInput, Toggle } from '@/components/ui/Field';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import type { AdminPermission, User } from '@/types';

const KEY = ['admin-team'];

const createSchema = z.object({
  name: z.string().trim().min(2, 'Enter their name'),
  permissions: z.array(z.custom<AdminPermission>()).min(1, 'Choose at least one section'),
  email: z.email('Enter a valid email'),
  phone: phoneSchema.or(z.literal('')),
  password: passwordSchema,
});
type Values = z.infer<typeof createSchema>;
/** Editing changes only name + access; the sign-in fields aren't shown, so they aren't validated. */
const editSchema: z.ZodType<Values, Values> = createSchema.extend({ email: z.string(), phone: z.string(), password: z.string() });

/** Add a sub-admin (all fields), or edit an existing one's name and access. */
function AdminFormModal({ admin, open, onClose }: { admin?: User; open: boolean; onClose: () => void }) {
  const editing = Boolean(admin);
  const { register, control, handleSubmit, watch, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(editing ? editSchema : createSchema),
    values: { name: admin?.name ?? '', email: '', phone: '', password: '', permissions: admin?.permissions ?? [] },
  });
  const close = () => { reset(); onClose(); };
  const save = useApiMutation((v: Values) => (admin
    ? adminService.updateAdmin(admin._id, { name: v.name, permissions: v.permissions })
    : adminService.createAdmin({ ...v, phone: v.phone || undefined })), {
    success: editing ? 'Admin updated' : 'Admin added — they’ve been emailed a welcome note',
    invalidate: [KEY],
    onSuccess: close,
  });

  return (
    <Modal open={open} onClose={close} title={editing ? `Edit ${admin?.name}` : 'Add an admin'} size="lg">
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" autoComplete="off" error={errors.name?.message} {...register('name')} className={editing ? 'sm:col-span-2' : undefined} />
          {!editing && (
            <>
              <Input label="Email" type="email" autoComplete="off" error={errors.email?.message} {...register('email')} />
              <Input label="Mobile number (optional)" inputMode="numeric" error={errors.phone?.message} {...register('phone')} />
              <PasswordInput label="Temporary password" autoComplete="new-password" hint="Share it with them privately; they can change it later." error={errors.password?.message} {...register('password')} />
              <div className="sm:col-span-2"><PasswordChecklist value={watch('password')} /></div>
            </>
          )}
        </div>
        <Controller control={control} name="permissions" render={({ field }) => <PermissionPicker value={field.value} onChange={field.onChange} error={errors.permissions?.message} />} />
        <div className="flex flex-col-reverse gap-2 border-t border-forest-900/6 pt-5 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={close} disabled={save.isPending}>Cancel</Button>
          <Button type="submit" loading={save.isPending}>{editing ? 'Save changes' : <><UserPlus className="h-4 w-4" />Add admin</>}</Button>
        </div>
      </form>
    </Modal>
  );
}

function AdminCard({ admin, isMe, onEdit }: { admin: User; isMe: boolean; onEdit: () => void }) {
  const confirm = useConfirm();
  const setActive = useApiMutation((isActive: boolean) => adminService.updateAdmin(admin._id, { isActive }), { success: 'Access updated', invalidate: [KEY] });
  const remove = useApiMutation(() => adminService.deleteAdmin(admin._id), { success: 'Admin removed', invalidate: [KEY] });
  const managed = !admin.isSuperAdmin && !isMe;

  const onToggle = async (isActive: boolean) => {
    if (isActive || await confirm({ title: `Deactivate ${admin.name}?`, message: 'They are signed out right away and can’t sign in until you reactivate them.', confirmText: 'Deactivate', danger: true })) setActive.mutate(isActive);
  };
  const onDelete = async () => {
    if (await confirm({ title: `Remove ${admin.name}?`, message: 'This permanently deletes their admin account. You can add them again later.', confirmText: 'Remove admin', danger: true })) remove.mutate();
  };

  return (
    <article className="card flex flex-col p-5">
      <div className="flex items-start gap-3">
        <Avatar src={admin.avatar} name={admin.name} className="h-12 w-12" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold"><span className="truncate">{admin.name}</span>{isMe && <span className="shrink-0 text-xs font-medium text-forest-900/45">(you)</span>}</p>
          <p className="truncate text-sm text-forest-900/55">{admin.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone={admin.isSuperAdmin ? 'violet' : 'blue'}>{admin.isSuperAdmin ? 'Super admin' : 'Sub-admin'}</Badge>
            <Badge tone={admin.isActive ? 'green' : 'red'}>{admin.isActive ? 'Active' : 'Deactivated'}</Badge>
          </div>
        </div>
      </div>
      <div className="mt-4 flex-1"><PermissionChips admin={admin} /></div>
      <div className="mt-5 flex items-center gap-2 border-t border-forest-900/6 pt-4">
        {managed ? (
          <>
            <label className="mr-auto inline-flex items-center gap-2.5 text-xs font-semibold text-forest-900/60">
              <Toggle checked={admin.isActive} disabled={setActive.isPending} label={`${admin.name} can sign in`} onChange={onToggle} />
              {admin.isActive ? 'Can sign in' : 'Blocked'}
            </label>
            <Button variant="outline" size="sm" onClick={onEdit}><Pencil className="h-3.5 w-3.5" />Edit</Button>
            <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50" loading={remove.isPending} onClick={onDelete} aria-label={`Remove ${admin.name}`}>
              {!remove.isPending && <Trash2 className="h-4 w-4" />}
            </Button>
          </>
        ) : <p className="text-xs text-forest-900/50">Added {formatDate(admin.createdAt)} · managed from Profile</p>}
      </div>
    </article>
  );
}

export default function AdminTeam() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: KEY, queryFn: adminService.admins });
  const [form, setForm] = useState<{ admin?: User } | null>(null);
  const subAdmins = query.data?.filter((a) => !a.isSuperAdmin) ?? [];

  return (
    <>
      <PageHeader title="Admin team" description="Add sub-admins and choose exactly which sections each one can use."
        actions={<Button onClick={() => setForm({})} className="max-sm:w-full"><UserPlus className="h-4 w-4" />Add admin</Button>} />
      <QueryState query={query}>
        {(admins) => (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {admins.map((a) => <AdminCard key={a._id} admin={a} isMe={a._id === user?._id} onEdit={() => setForm({ admin: a })} />)}
            </div>
            {subAdmins.length === 0 && (
              <div className="mt-5">
                <EmptyState icon={<ShieldCheck className="h-7 w-7" />} title="No sub-admins yet"
                  description="Share the workload — give teammates access to only the sections they need, like orders or farm verification."
                  action={<Button onClick={() => setForm({})}><UserPlus className="h-4 w-4" />Add your first admin</Button>} />
              </div>
            )}
          </>
        )}
      </QueryState>
      <AdminFormModal open={!!form} admin={form?.admin} onClose={() => setForm(null)} />
    </>
  );
}
