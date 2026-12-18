import { Sprout } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="container-page grid min-h-[60vh] place-items-center text-center">
      <div>
        <Sprout className="mx-auto h-14 w-14 text-forest-600" />
        <p className="mt-4 font-display text-8xl font-semibold text-forest-900">404</p>
        <h1 className="mt-2 text-2xl font-semibold">This field is still growing</h1>
        <p className="mt-2 text-forest-900/60">The page you're looking for doesn't exist or has moved.</p>
        <ButtonLink to="/" className="mt-6">Back to the market</ButtonLink>
      </div>
    </div>
  );
}
