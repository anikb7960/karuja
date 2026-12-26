import { useState, type FormEvent } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getReadableErrorMessage } from '../lib/firebase';
import { formatOrderDate, type Review, type Sari } from '../types';

interface ReviewsSectionProps {
  saris: Sari[];
  reviews: Review[];
  purchasedSariIds: Set<string>;
  defaultSariId?: string;
  onAddReview: (payload: {
    sariId: string;
    sariName: string;
    rating: number;
    title: string;
    comment: string;
    verifiedPurchase: boolean;
  }) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
}

export function ReviewsSection({
  saris,
  reviews,
  purchasedSariIds,
  defaultSariId,
  onAddReview,
  onDeleteReview,
}: ReviewsSectionProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [selectedSariId, setSelectedSariId] = useState(defaultSariId || saris[0]?.id || '');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '0.0';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (!user) {
      const signedIn = await signInWithGoogle();
      if (!signedIn) return;
    }

    const sari = saris.find((s) => s.id === (selectedSariId || saris[0]?.id));
    if (!sari) {
      setError('Please choose a sari to review.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Please include a concise review headline.');
      return;
    }
    if (comment.trim().length < 5) {
      setError('Please share a few words about the drape and fabric.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddReview({
        sariId: sari.id,
        sariName: sari.name,
        rating,
        title: title.trim(),
        comment: comment.trim(),
        verifiedPurchase: purchasedSariIds.has(sari.id),
      });
      setTitle('');
      setComment('');
      setRating(5);
      setFormOpen(false);
      setFeedback('Your review has been published.');
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews-section" className="py-12 md:py-20 bg-[#F3F1ED]/60 border-t border-[#1F1D1B]/10">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#1F1D1B]/10">
          <div>
            <p className="text-xs text-[#6B655E] mb-2">Customer Reviews</p>
            <h2 className="font-serif text-4xl font-semibold text-[#1F1D1B]">
              Worn &amp; Reviewed
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-8">
            <div className="flex items-baseline gap-2.5">
              <span className="font-serif text-4xl text-[#1F1D1B] tabular-nums">{avgRating}</span>
              <span className="text-xs text-[#6B655E] tabular-nums">
                out of 5 · {reviews.length} review{reviews.length === 1 ? '' : 's'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen((prev) => !prev)}
              className="px-5 py-2.5 text-xs font-medium bg-[#1F1D1B] text-[#FAF9F7] hover:bg-[#7A232E] transition-colors whitespace-nowrap cursor-pointer"
            >
              {formOpen ? 'Close Form' : 'Write a Review'}
            </button>
          </div>
        </div>

        {feedback && (
          <p className="mt-6 text-xs text-[#105B3D] bg-[#105B3D]/10 px-4 py-3 border border-[#105B3D]/20">
            {feedback}
          </p>
        )}

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="mt-8 bg-white border border-[#1F1D1B]/10 p-6 sm:p-8 max-w-2xl space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="rev-sari">
                  Sari Design
                </label>
                <select
                  id="rev-sari"
                  value={selectedSariId || saris[0]?.id || ''}
                  onChange={(e) => setSelectedSariId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
                >
                  {saris.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#1F1D1B] mb-1.5">Rating</span>
                <div className="flex items-center gap-1.5 h-[42px]">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`Rate ${value} star${value > 1 ? 's' : ''}`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          value <= rating
                            ? 'fill-[#7A232E] text-[#7A232E]'
                            : 'text-[#C8C2B8]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="rev-title">
                Headline
              </label>
              <input
                id="rev-title"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Rich weave and graceful fall"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F1D1B] mb-1.5" htmlFor="rev-comment">
                Your Experience
              </label>
              <textarea
                id="rev-comment"
                required
                rows={3}
                maxLength={800}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How did the fabric drape, and how was delivery?"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#1F1D1B]/20 focus:outline-none focus:border-[#7A232E]"
              />
            </div>

            {error && (
              <p className="text-xs text-[#7A232E] bg-[#7A232E]/10 px-3 py-2">{error}</p>
            )}

            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#6B655E]">
                {user
                  ? `Posting as ${user.displayName || user.email}`
                  : 'You will be prompted to sign in with Google when submitting.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 text-xs font-medium bg-[#7A232E] text-white hover:bg-[#5E1A23] disabled:bg-[#B8B1A8] transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Publishing…' : 'Publish Review'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          {reviews.map((rev) => {
            const canDelete = !rev.isStarterLocal && user && (user.uid === rev.authorId || isAdmin);
            return (
              <article
                key={rev.id}
                className="bg-white border border-[#1F1D1B]/10 p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-0.5" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= rev.rating
                              ? 'fill-[#7A232E] text-[#7A232E]'
                              : 'text-[#D6D0C6]'
                          }`}
                        />
                      ))}
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void onDeleteReview(rev.id)}
                        aria-label="Delete review"
                        className="text-[#6B655E] hover:text-[#7A232E] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#1F1D1B] mb-2">
                    {rev.title}
                  </h3>
                  <p className="text-sm text-[#3F3A35] leading-relaxed mb-6">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-[#1F1D1B]/10 text-xs text-[#6B655E] space-y-1">
                  <p className="font-medium text-[#1F1D1B]">{rev.authorName}</p>
                  <p className="truncate">
                    {rev.sariName}
                    {rev.verifiedPurchase ? ' · Verified Buyer' : ''}
                    {!rev.isStarterLocal && rev.createdAt ? ` · ${formatOrderDate(rev.createdAt)}` : ''}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
