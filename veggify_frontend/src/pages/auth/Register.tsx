import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { homeFor, useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';
import { passwordSchema, phoneSchema, withConfirm } from '@/lib/validation';
import { GoogleButton } from '@/components/common/GoogleButton';
import { RoleSwitch } from '@/components/common/RoleSwitch';
import { AuthHeading } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input, PasswordChecklist, PasswordInput } from '@/components/ui/Field';

const schema = withConfirm({
  role: z.enum(['customer', 'farmer']),
  name: z.string().trim().min(2, 'Enter your full name'),
  email: z.email('Enter a valid email'),
  phone: phoneSchema,
  password: passwordSchema,
});

export default function Register() {
  const { user, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { role: params.get('role') === 'farmer' ? 'farmer' : 'customer' },
  });
  const role = watch('role');

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = handleSubmit(async ({ confirm: _confirm, ...payload }) => {
    try {
      const u = await signUp(payload);
      toast.success('Account created — welcome to Veggify!');
      navigate(u.role === 'farmer' ? '/farmer/profile' : '/', { replace: true });
    } catch (e) { toast.error(getErrorMessage(e)); }
  });

  return (
    <>
      <AuthHeading title="Create your account" description="Join a marketplace that pays farmers fairly." />
      <RoleSwitch value={role} onChange={(r) => setValue('role', r)} />
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Input label={role === 'farmer' ? 'Your full name (farm owner)' : 'Full name'} autoComplete="name" error={errors.name?.message} {...register('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <Input label="Mobile number" inputMode="numeric" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
          <PasswordInput label="Password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
          <PasswordInput label="Confirm password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
        </div>
        <PasswordChecklist value={watch('password')} />
        {role === 'farmer' && <p className="rounded-2xl bg-amber-50 p-3 text-xs text-amber-900">Next, you'll add farm details. An admin verifies every farm before products go live.</p>}
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Create {role} account</Button>
      </form>
      <GoogleButton role={role} mode="register" />
      <p className="mt-6 text-center text-sm text-forest-900/60">Already have an account? <Link to={`/login?role=${role}`} className="font-bold text-forest-700 hover:underline">Sign in</Link></p>
    </>
  );
}
