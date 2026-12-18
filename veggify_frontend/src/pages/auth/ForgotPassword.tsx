import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api';
import { authService } from '@/services/auth';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { AuthHeading } from '@/components/layout/AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try { await authService.forgotPassword(email); setSent(true); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setLoading(false); }
  };

  if (sent) {
    return (
      <>
        <AuthHeading title="Check your inbox" description={<>If an account exists for <b className="break-all">{email}</b>, a reset link is on its way. It expires in 30 minutes.</>}>
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-lime-100 text-forest-700"><MailCheck className="h-7 w-7" /></span>
        </AuthHeading>
        <ButtonLink to="/login" size="lg" className="w-full">Back to sign in</ButtonLink>
      </>
    );
  }
  return (
    <>
      <AuthHeading title="Forgot password?" description="Enter your email and we'll send you a link to reset it." />
      <form onSubmit={submit} className="space-y-4">
        <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm"><Link to="/login" className="font-bold text-forest-700 hover:underline">Back to sign in</Link></p>
    </>
  );
}
