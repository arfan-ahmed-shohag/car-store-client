import { useState, type FormEvent } from "react";
import { TableSkeleton } from "../../components/DashboardSkeletons";
import { Link } from "react-router";
import { Check, Pencil, Trash2 } from "lucide-react";
import ReactStars from "react-rating-stars-component";
import { toast } from "sonner";
import { useDeleteMyReviewMutation, useGetMyReviewsQuery, useUpdateMyReviewMutation } from "../../../../redux/fetchers/account/accountApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import type { Review } from "../../../../types/api";
import DashboardPagination from "../../components/DashboardPagination";
import { EmptyState, Modal, PageHeading, Stars } from "../../components/DashboardUi";
import { formatDate } from "../../components/dashboardFormat";
import PendingReviews from "./PendingReviews";

const PAGE_SIZE = 8;

const ShowReview = () => {
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Review | null>(null);
  const [deleting, setDeleting] = useState<Review | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const { data, isLoading, isError, refetch } = useGetMyReviewsQuery({ page, limit: PAGE_SIZE });
  const [updateReview, { isLoading: saving }] = useUpdateMyReviewMutation();
  const [deleteReview, { isLoading: removing }] = useDeleteMyReviewMutation();
  const reviews = data?.items ?? [];

  const startEdit = (review: Review) => {
    setEditing(review);
    setRating(review.rating);
    setComment(review.comment);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    if (comment.trim().length < 5) {
      toast.error("Please write at least 5 characters.");
      return;
    }
    try {
      await updateReview({ id: editing.id, rating, comment: comment.trim() }).unwrap();
      toast.success("Your review was updated.");
      setEditing(null);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't update your review. Please try again."));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteReview(deleting.id).unwrap();
      toast.success("Your review was deleted.");
      setDeleting(null);
      if (reviews.length === 1 && page > 1) setPage(page - 1);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't delete your review. Please try again."));
    }
  };

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Your voice" title="My reviews" description="Review the cars you've bought once they're delivered to you." />

      <PendingReviews />

      <section className="admin-panel" aria-label="Your reviews">
        {isLoading ? <TableSkeleton lead="media" label="Loading your reviews…" columns={["Car", "Rating", "Review", "Date", { label: "Actions", right: true }]} /> : isError ? (
          <EmptyState title="We couldn't load your reviews" description="Please check your connection and try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
        ) : reviews.length === 0 ? (
          <EmptyState title="No reviews yet" description="When a car you bought is delivered, you can review it here."><Link className="admin-button admin-button--primary" to="/products">Browse cars</Link></EmptyState>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Car</th><th>Rating</th><th>Review</th><th>Date</th><th className="admin-table__right">Actions</th></tr></thead>
              <tbody>
                {reviews.map((review) => (
                  <tr key={review.id}>
                    <td>
                      <div className="admin-person">
                        {review.product.image && <img src={review.product.image} alt="" style={{ width: 48, height: 36, borderRadius: 4, objectFit: "cover" }} />}
                        <div><Link to={`/view-details/${review.product.slug}`}>{review.product.name}</Link>{review.isVerifiedPurchase && <span className="admin-cell-note"><Check aria-hidden="true" style={{ width: 12, height: 12, display: "inline" }} /> Verified buyer</span>}</div>
                      </div>
                    </td>
                    <td><Stars value={review.rating} /></td>
                    <td style={{ maxWidth: 360 }}>{review.comment}</td>
                    <td>{formatDate(review.createdAt)}</td>
                    <td>
                      <div className="admin-table__actions">
                        <button type="button" className="admin-icon-button" aria-label={`Edit review for ${review.product.name}`} onClick={() => startEdit(review)}><Pencil aria-hidden="true" /></button>
                        <button type="button" className="admin-icon-button" aria-label={`Delete review for ${review.product.name}`} onClick={() => setDeleting(review)}><Trash2 aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.meta.total > 0 && <div className="admin-table-pagination"><DashboardPagination current={page} pageSize={PAGE_SIZE} total={data.meta.total} onChange={setPage} /></div>}
      </section>

      <Modal open={editing !== null} onOpenChange={(open) => { if (!open) setEditing(null); }} title="Edit review" description={editing?.product.name ?? ""}>
        <form className="admin-modal__body admin-form" onSubmit={save}>
          <div className="admin-field"><span>Rating</span><ReactStars key={`${editing?.id}-${rating}`} count={5} value={rating} onChange={setRating} size={26} activeColor="#f57c1f" /></div>
          <label className="admin-field"><span>Your review</span><textarea rows={5} required minLength={5} maxLength={2000} value={comment} onChange={(event) => setComment(event.target.value)} /></label>
          <div className="admin-modal__actions">
            <button type="button" className="admin-button admin-button--secondary" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" className="admin-button admin-button--primary" disabled={saving}>{saving ? "Saving…" : "Save review"}</button>
          </div>
        </form>
      </Modal>

      <Modal open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }} title="Delete this review?" description="This cannot be undone.">
        <div className="admin-modal__body">
          <div className="admin-modal__actions">
            <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeleting(null)}>Keep review</button>
            <button type="button" className="admin-button admin-button--primary" onClick={remove} disabled={removing}>{removing ? "Deleting…" : "Delete review"}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ShowReview;
