import { useState } from 'react';
import { accountService } from '@/services/account';
import { useApiMutation } from '@/hooks/useApiMutation';
import { Button } from '@/components/ui/Button';
import { RatingInput } from '@/components/ui/Display';
import { Input, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import type { ReviewTarget } from '@/types';

export type ReviewTargetInfo = { targetType: ReviewTarget; target: string; name: string };

export function ReviewDialog({ orderId, info, onClose }: { orderId: string; info: ReviewTargetInfo | null; onClose: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const mutation = useApiMutation(accountService.createReview, {
    success: 'Thanks for your feedback!',
    invalidate: [['order', orderId], ['orders'], ['product'], ['product-reviews'], ['review-order']],
    onSuccess: () => { setComment(''); setRating(5); onClose(); },
  });
  return (
    <Modal open={!!info} onClose={onClose} title={info?.targetType === 'farmer' ? 'Rate your farmer' : 'Rate this product'}>
      <p className="mb-4 text-sm text-forest-900/60">How was <span className="font-semibold text-forest-900">{info?.name}</span>?</p>
      <RatingInput value={rating} onChange={setRating} />
      <Textarea className="mt-4" label="Your review" placeholder="Freshness, taste, packaging, delivery…" value={comment} onChange={(e) => setComment(e.target.value)} />
      <Button className="mt-5 w-full" loading={mutation.isPending} disabled={comment.trim().length < 5}
        onClick={() => info && mutation.mutate({ targetType: info.targetType, target: info.target, order: orderId, rating, comment: comment.trim() })}>
        Submit review
      </Button>
    </Modal>
  );
}

export function ComplaintDialog({ orderId, open, onClose }: { orderId: string; open: boolean; onClose: () => void }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const mutation = useApiMutation(accountService.createComplaint, {
    success: 'Complaint raised. Our team will get back to you.',
    invalidate: [['complaints']],
    onSuccess: () => { setSubject(''); setMessage(''); onClose(); },
  });
  return (
    <Modal open={open} onClose={onClose} title="Report an issue">
      <div className="space-y-4">
        <Input label="Subject" placeholder="e.g. Damaged items received" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <Textarea label="Describe the issue" value={message} onChange={(e) => setMessage(e.target.value)} />
        <Button className="w-full" loading={mutation.isPending} disabled={subject.trim().length < 3 || message.trim().length < 10}
          onClick={() => mutation.mutate({ order: orderId, subject: subject.trim(), message: message.trim() })}>
          Submit complaint
        </Button>
      </div>
    </Modal>
  );
}
