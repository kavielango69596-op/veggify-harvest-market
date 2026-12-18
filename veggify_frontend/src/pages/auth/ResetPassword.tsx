import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api';
import { passwordSchema, withConfirm } from '@/lib/validation';
import { authService } from '@/services/auth';
import { Button } from '@/components/ui/Button';
import { PasswordChecklist, PasswordInput } from '@/components/ui/Field';
import { AuthHeading } from '@/components/layout/AuthLayout';

const schema = withConfirm({ password: passwordSchema });

export default function ResetPassword() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const submit = handleSubmit(async ({ password }) => {
    try {
      await authService.resetPassword(token, password);
      toast.success('Password reset. Please sign in.');
      navigate('/login', { replace: true });
    } catch (e) { toast.error(getErrorMessage(e, 'This reset link is invalid or has expired.')); }
  });

  return (
    <>
      <AuthHeading title="Set a new password" description="For your security, you'll be signed out of all other devices." />
      <form onSubmit={submit} className="space-y-4">
        <PasswordInput label="New password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
        <PasswordInput label="Confirm password" autoComplete="new-password" error={errors.confirm?.message} {...register('confirm')} />
        <PasswordChecklist value={watch('password')} />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Reset password</Button>
      </form>
    </>
  );
}
