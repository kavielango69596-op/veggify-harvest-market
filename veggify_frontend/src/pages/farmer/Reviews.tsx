import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { farmerService } from '@/services/farmer';
import { ReviewList } from '@/components/common/ReviewList';
import { PageHeader, Stars } from '@/components/ui/Display';
import { QueryState } from '@/components/ui/Feedback';

export default function FarmerReviews() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['farmer-reviews-own'], queryFn: farmerService.reviews });
  const farm = user?.farm;
  return (
    <>
      <PageHeader title="Reviews & ratings" description="What customers say about your farm and produce." />
      <div className="card mb-6 flex items-center gap-6 p-6">
        <p className="font-display text-6xl font-semibold">{(farm?.rating ?? 0).toFixed(1)}</p>
        <div><Stars value={farm?.rating ?? 0} size="lg" /><p className="mt-1 text-sm text-forest-900/55">{farm?.reviewCount ?? 0} farm reviews</p></div>
      </div>
      <QueryState query={query}>{(reviews) => <ReviewList reviews={reviews} emptyText="No reviews yet — they appear after customers receive their orders." />}</QueryState>
    </>
  );
}
