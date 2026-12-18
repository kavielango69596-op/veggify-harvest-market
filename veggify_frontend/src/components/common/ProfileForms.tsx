import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { AlertTriangle, Camera, KeyRound, PencilLine, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { getErrorMessage, TOKEN_KEY } from '@/lib/api';
import { GENDERS } from '@/lib/constants';
import { passwordSchema, phoneSchema, withConfirm } from '@/lib/validation';
import { cn, formatDate, toFormData } from '@/lib/utils';
import { accountService } from '@/services/account';
import { authService } from '@/services/auth';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Display';
import { Input, PasswordChecklist, PasswordInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Pickers';
import type { User } from '@/types';

/**
 * Card that shows its fields read-only until "Edit" is pressed; the disabled
 * <fieldset> locks every input inside at once. Shared by profile and farm forms.
 */
export function EditableCard({ title, badge, editLabel = 'Edit', submitLabel = 'Save changes', canEdit = true, editing, submitting, onEdit, onCancel, onSubmit, children }: {
  title: string; badge?: ReactNode; editLabel?: string; submitLabel?: string; canEdit?: boolean;
  editing: boolean; submitting: boolean; onEdit: () => void; onCancel: () => void; onSubmit: (e: FormEvent) => void; children: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5"><h2 className="text-xl font-semibold">{title}</h2>{badge}</div>
        {!editing && canEdit && <Button type="button" variant="outline" size="sm" onClick={onEdit}><PencilLine className="h-3.5 w-3.5" />{editLabel}</Button>}
      </div>
      <fieldset disabled={!editing || submitting} className="min-w-0">{children}</fieldset>
      {editing && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-forest-900/6 pt-5">
          <Button type="submit" loading={submitting}>{submitLabel}</Button>
          {canEdit && <Button type="button" variant="ghost" onClick={onCancel} disabled={submitting}>Cancel</Button>}
        </div>
      )}
    </form>
  );
}

const profileSchema = z.object({ name: z.string().trim().min(2, 'Enter your name'), phone: phoneSchema, gender: z.enum(['', 'male', 'female', 'other']) });
type ProfileValues = z.infer<typeof profileSchema>;
const roleLabel = (u: User) => (u.role !== 'admin' ? u.role : u.isSuperAdmin ? 'Super admin' : 'Admin');
const profileValues = (u: User | null | undefined): ProfileValues => ({ name: u?.name ?? '', phone: u?.phone ?? '', gender: u?.gender ?? '' });

export function ProfileForm() {
  const { user, setUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [avatar, setAvatar] = useState<File>();
  const objectUrl = useMemo(() => (avatar ? URL.createObjectURL(avatar) : undefined), [avatar]);
  useEffect(() => () => { if (objectUrl) URL.revokeObjectURL(objectUrl); }, [objectUrl]);
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema), defaultValues: profileValues(user),
  });

  const close = (next = user) => { reset(profileValues(next)); setAvatar(undefined); setEditing(false); };
  const submit = handleSubmit(async (values) => {
    try {
      const updated = await accountService.updateProfile(toFormData(values, { avatar }));
      setUser(updated);
      close(updated);
      toast.success('Profile updated');
    } catch (e) { toast.error(getErrorMessage(e)); }
  });

  return (
    <EditableCard title="Personal details" editLabel="Edit profile" editing={editing} submitting={isSubmitting}
      onEdit={() => setEditing(true)} onCancel={() => close()} onSubmit={submit}>
      <div className="mb-5 flex items-center gap-4">
        <label className={cn('group relative shrink-0', editing && 'cursor-pointer')}>
          <Avatar src={objectUrl ?? user?.avatar} name={user?.name ?? ''} className="h-16 w-16 text-xl" />
          {editing && <span className="absolute -right-1 -bottom-1 grid h-7 w-7 place-items-center rounded-full bg-lime-300 text-forest-950 shadow-lg transition group-hover:scale-110"><Camera className="h-3.5 w-3.5" /></span>}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => setAvatar(e.target.files?.[0])} />
        </label>
        <div className="min-w-0">
          <p className="truncate font-semibold">{user?.name}</p>
          <p className="text-sm text-forest-900/55">{editing ? 'Tap the photo to change it' : user && <span className="capitalize">{roleLabel(user)} · Member since {formatDate(user.createdAt)}</span>}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <Input label="Mobile number" inputMode="numeric" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
        <Input label="Email" value={user?.email ?? ''} disabled readOnly hint={editing ? "Email can't be changed" : undefined} />
        <Controller control={control} name="gender" render={({ field }) => <Select label="Gender" options={GENDERS} placeholder="Prefer not to say" {...field} />} />
      </div>
    </EditableCard>
  );
}

const changeSchema = withConfirm({ currentPassword: z.string().optional(), newPassword: passwordSchema }, 'newPassword');
type Step = 'idle' | 'verify' | 'new';
/** Copy for both modes: changing an existing password, or a Google-only account setting its first one. */
const COPY = {
  change: {
    action: 'Change password', submit: 'Update password', done: 'Password changed. Other devices have been signed out.',
    hint: { idle: 'Use a strong password that you don’t use anywhere else.', verify: 'First, confirm your current password.', new: 'Choose a new password. Other devices will be signed out.' },
  },
  set: {
    action: 'Set password', submit: 'Set password', done: 'Password set. You can now also sign in with your email.',
    hint: { idle: 'You sign in with Google. Set a password to also sign in with your email.', verify: '', new: 'Choose a password for signing in with your email.' },
  },
} satisfies Record<string, { action: string; submit: string; done: string; hint: Record<Step, string> }>;

/** Change password: verify the current one first, then choose a new one. Google-only accounts skip straight to choosing one. */
export function PasswordForm() {
  const { user, setUser } = useAuth();
  const hasPassword = Boolean(user?.hasPassword);
  const copy = COPY[hasPassword ? 'change' : 'set'];
  const [step, setStep] = useState<Step>('idle');
  const [verifying, setVerifying] = useState(false);
  const { register, handleSubmit, reset, watch, getValues, setError, formState: { errors, isSubmitting } } =
    useForm<z.infer<typeof changeSchema>>({ resolver: zodResolver(changeSchema) });

  const close = () => { reset(); setStep('idle'); };
  const verify = async () => {
    const current = getValues('currentPassword');
    if (!current) return setError('currentPassword', { message: 'Enter your current password' });
    setVerifying(true);
    try {
      await authService.verifyPassword(current);
      setStep('new');
    } catch (e) { setError('currentPassword', { message: getErrorMessage(e) }); }
    finally { setVerifying(false); }
  };
  const save = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      const { token, user: updated } = await authService.changePassword(newPassword, hasPassword ? currentPassword : undefined);
      localStorage.setItem(TOKEN_KEY, token); // other sessions are signed out; keep this one
      setUser(updated);
      toast.success(copy.done);
      close();
    } catch (e) { toast.error(getErrorMessage(e)); }
  });
  const onSubmit = (e: FormEvent) => {
    if (step !== 'verify') return void save(e);
    e.preventDefault();
    void verify();
  };

  return (
    <form onSubmit={onSubmit} className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest-50 text-forest-700"><KeyRound className="h-4.5 w-4.5" /></span>
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="text-xl font-semibold">Password</h2>
          <p className="text-sm text-forest-900/55">{copy.hint[step]}</p>
        </div>
        {step === 'idle' && <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto" onClick={() => setStep(hasPassword ? 'verify' : 'new')}>{copy.action}</Button>}
      </div>

      {step !== 'idle' && (
        <div className="mt-5 space-y-4 border-t border-forest-900/6 pt-5">
          {step === 'verify' ? (
            <PasswordInput key="current" label="Current password" autoFocus autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
          ) : (
            <>
              {hasPassword && <p className="flex items-center gap-2 rounded-2xl bg-lime-50 px-4 py-2.5 text-sm font-semibold text-forest-700"><ShieldCheck className="h-4 w-4" />Current password verified</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <PasswordInput key="new" label={hasPassword ? 'New password' : 'Password'} autoFocus autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
                <PasswordInput label={hasPassword ? 'Confirm new password' : 'Confirm password'} autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
              </div>
              <PasswordChecklist value={watch('newPassword')} />
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={verifying || isSubmitting}>{step === 'verify' ? 'Continue' : copy.submit}</Button>
            <Button type="button" variant="ghost" onClick={close} disabled={verifying || isSubmitting}>Cancel</Button>
          </div>
        </div>
      )}
    </form>
  );
}

/** What deleting removes, per role — shown before the user confirms. */
const DELETE_EFFECTS: Record<'customer' | 'farmer', string[]> = {
  customer: ['Your profile, saved addresses and wishlist are erased', 'You are signed out on every device', 'Past orders stay with the farmers, without your personal details'],
  farmer: ['Your profile and farm details are erased', 'Your listings are removed from the marketplace', 'You are signed out on every device', 'Past orders and earnings records are kept without your personal details'],
};
const CONFIRM_WORD = 'DELETE';

/** "Danger zone" card: permanently deletes a customer or farmer account after password + typed confirmation. */
export function DeleteAccountCard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [typed, setTyped] = useState('');
  const hasPassword = Boolean(user?.hasPassword);
  const remove = useApiMutation(() => accountService.deleteAccount({ password: hasPassword ? password : undefined, confirm: typed.trim() }), {
    onSuccess: () => {
      logout();
      navigate('/', { replace: true });
      toast.success('Your account has been deleted. We’re sorry to see you go.');
    },
  });
  if (user?.role !== 'customer' && user?.role !== 'farmer') return null;

  const close = () => { if (remove.isPending) return; setOpen(false); setPassword(''); setTyped(''); };
  const ready = typed.trim() === CONFIRM_WORD && (!hasPassword || password.length > 0);
  const submit = (e: FormEvent) => { e.preventDefault(); if (ready) remove.mutate(); };

  return (
    <section className="card border-red-200/70 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600"><Trash2 className="h-4.5 w-4.5" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">Delete account</h2>
          <p className="text-sm text-forest-900/55">Permanently remove your {user.role} account and personal data. This can’t be undone.</p>
        </div>
        <Button type="button" variant="outline" size="sm" className="border-red-200 text-red-600 hover:border-red-500 hover:bg-red-50 max-sm:w-full" onClick={() => setOpen(true)}>
          Delete account
        </Button>
      </div>

      <Modal open={open} onClose={close} title="Delete your account?">
        <form onSubmit={submit} className="space-y-4">
          <div className="flex gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-900">
            <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600" />
            <ul className="list-disc space-y-1 pl-4 marker:text-red-400">
              {DELETE_EFFECTS[user.role].map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
          <p className="text-xs text-forest-900/55">Orders still in progress or pending refunds must be completed first.</p>
          {hasPassword && (
            <PasswordInput label="Your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          )}
          <Input label={`Type ${CONFIRM_WORD} to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={close} disabled={remove.isPending}>Keep my account</Button>
            <Button type="submit" variant="danger" disabled={!ready} loading={remove.isPending}><Trash2 className="h-4 w-4" />Delete permanently</Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
