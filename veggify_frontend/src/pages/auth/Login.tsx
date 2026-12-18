import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { homeFor, useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';
import { GoogleButton } from '@/components/common/GoogleButton';
import { RoleSwitch, type PublicRole } from '@/components/common/RoleSwitch';
import { AuthHeading } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Input, PasswordInput } from '@/components/ui/Field';

const schema = z.object({ email: z.email('Enter a valid email'), password: z.string().min(1, 'Enter your password') });

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [role, setRole] = useState<PublicRole>(params.get('role') === 'farmer' ? 'farmer' : 'customer');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      const u = await login(email, password, role);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
      navigate(from && u.role === 'customer' ? from : homeFor(u.role), { replace: true });
    } catch (e) { toast.error(getErrorMessage(e, 'Invalid email or password')); }
  });

  return (
    <>
      <AuthHeading title="Welcome back" description="Choose how you use Veggify, then sign in." />
      <RoleSwitch value={role} onChange={setRole} />
      <form onSubmit={submit} className="mt-6 space-y-4">
        <Input label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <PasswordInput label="Password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-semibold text-forest-600 hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Sign in as {role === 'farmer' ? 'Farmer' : 'Customer'}</Button>
      </form>
      <GoogleButton role={role} mode="login" redirectTo={from} />
      <p className="mt-6 text-center text-sm text-forest-900/60">New to Veggify? <Link to={`/register?role=${role}`} className="font-bold text-forest-700 hover:underline">Create a {role} account</Link></p>
    </>
  );
}
