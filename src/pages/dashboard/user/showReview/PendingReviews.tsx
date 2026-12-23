import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowRight, Star } from "lucide-react";
import ReactStars from "react-rating-stars-component";
import { toast } from "sonner";
import { useGetPendingReviewsQuery } from "../../../../redux/fetchers/account/accountApi";
import { useCreateReviewMutation } from "../../../../redux/fetchers/products/productApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import type { PendingReview } from "../../../../types/api";
import { Modal } from "../../components/DashboardUi";
import { formatDate } from "../../components/dashboardFormat";

/**
 * Delivered cars the customer hasn't reviewed yet, each with a "Write a review" button.
 * With `limit` (the dashboard), it shows a few and links to My reviews for the rest.
 */
export default function PendingReviews({ limit }: { limit?: number }) {
  const { data = [] } = useGetPendingReviewsQuery();
  const [searchParams, setSearchParams] = useSearchParams();
  const [writing, setWriting] = useState<PendingReview | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [createReview, { isLoading: saving }] = useCreateReviewMutation();
  const wanted = searchParams.get("review");

  const open = (item: PendingReview) => {
    setWriting(item);
    setRating(0);
    setComment("");
  };

  // Links like /user/review?review=<productId> open the form for that car.
  useEffect(() => {
    if (limit || !wanted) return;
    const item = data.find((entry) => entry.productId === wanted);
    if (item) {
      open(item);
      setSearchParams({}, { replace: true });
    }
  }, [wanted, data, limit, setSearchParams]);

  if (data.length === 0) return null;
  const shown = limit ? data.slice(0, limit) : data;

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!writing) return;
    if (rating < 1) return void toast.error("Please choose a star rating.");
    if (comment.trim().length < 5) return void toast.error("Please write at least 5 characters.");
    try {
      await createReview({ productId: writing.productId, rating, comment: comment.trim() }).unwrap();
      toast.success("Thanks for your review!");
      setWriting(null);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't save your review. Please try again."));
    }
  };

  return (
    <section className="admin-panel" aria-labelledby="pending-reviews-title">
      <div className="admin-panel__heading">
        <div>
          <h3 id="pending-reviews-title">Waiting for your review</h3>
          <p>{data.length === 1 ? "You received this car but haven't reviewed it yet." : `You received ${data.length} cars you haven't reviewed yet.`} Your review helps other drivers choose.</p>
        </div>
        {limit && data.length > limit && <Link className="admin-button admin-button--secondary" to="/user/review">See all <ArrowRight aria-hidden="true" /></Link>}
      </div>
      <div className="admin-pending-reviews">
        {shown.map((item) => (
          <article key={item.productId} className="admin-pending-review">
            {item.image ? <img src={item.image} alt="" loading="lazy" /> : <i className="admin-pending-review__blank" aria-hidden="true" />}
            <div>
              <Link to={`/view-details/${item.productSlug}`}>{item.name}</Link>
              <small>{item.variantName ? `${item.variantName} · ` : ""}Order {item.orderNumber}</small>
              {item.deliveredAt && <small>Delivered {formatDate(item.deliveredAt)}</small>}
            </div>
            {limit ? (
              <Link className="admin-button admin-button--primary" to={`/user/review?review=${item.productId}`}><Star aria-hidden="true" />Write a review</Link>
            ) : (
              <button type="button" className="admin-button admin-button--primary" onClick={() => open(item)}><Star aria-hidden="true" />Write a review</button>
            )}
          </article>
        ))}
      </div>

      <Modal open={writing !== null} onOpenChange={(next) => { if (!next) setWriting(null); }} title="Write a review" description={writing?.name ?? ""}>
        <form className="admin-modal__body admin-form" onSubmit={save}>
          <div className="admin-field"><span>Your rating</span><ReactStars key={`${writing?.productId}-${rating}`} count={5} value={rating} onChange={setRating} size={28} activeColor="#f57c1f" /></div>
          <label className="admin-field"><span>Your review</span><textarea rows={5} required minLength={5} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="How does it drive? What do you like about it?" /></label>
          <div className="admin-modal__actions">
            <button type="button" className="admin-button admin-button--secondary" onClick={() => setWriting(null)}>Later</button>
            <button type="submit" className="admin-button admin-button--primary" disabled={saving}>{saving ? "Posting…" : "Post review"}</button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
