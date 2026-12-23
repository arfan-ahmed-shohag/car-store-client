import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import ReactStars from "react-rating-stars-component";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { useCreateReviewMutation, useGetReviewEligibilityQuery } from "../../redux/fetchers/products/productApi";
import { currentToken } from "../../redux/fetchers/auth/authSlice";
import { useAppSelector } from "../../redux/hooks";
import { apiErrorMessage } from "../../redux/api/baseApi";

const MIN_COMMENT = 5;
const MAX_COMMENT = 2000;

/** Only customers who have received this car can review it, once (the API enforces both). */
export default function ReviewForm({ productId }: { productId: string }) {
  const token = useAppSelector(currentToken);
  const location = useLocation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [createReview, { isLoading }] = useCreateReviewMutation();
  const eligibility = useGetReviewEligibilityQuery(productId, { skip: !token });

  if (!token) {
    return (
      <div className="car-review-form">
        <p className="car-details__empty">
          Bought this car? <Link to="/login" state={{ from: location.pathname }}>Sign in</Link> to review it once it has been delivered.
        </p>
      </div>
    );
  }
  if (eligibility.isLoading) return null;
  const reason = eligibility.data?.reason;
  if (reason === "ALREADY_REVIEWED") {
    return (
      <div className="car-review-form">
        <p className="car-details__empty">Thanks, you've reviewed this car. You can change your review in <Link to="/user/review">My reviews</Link>.</p>
      </div>
    );
  }
  if (reason === "NOT_DELIVERED") {
    return (
      <div className="car-review-form">
        <p className="car-details__empty">Your car is on its way. You can review it once it has been delivered. <Link to="/user/order">Track your order</Link></p>
      </div>
    );
  }
  if (reason === "NOT_PURCHASED" || !eligibility.data?.canReview) {
    return (
      <div className="car-review-form">
        <p className="car-details__empty">Reviews come only from customers who bought this car and received it, so you can trust every one.</p>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (rating < 1) {
      toast.error("Please choose a star rating.");
      return;
    }
    if (comment.trim().length < MIN_COMMENT) {
      toast.error(`Please write at least ${MIN_COMMENT} characters.`);
      return;
    }
    try {
      await createReview({ productId, rating, comment: comment.trim() }).unwrap();
      toast.success("Thanks for your review!");
      setRating(0);
      setComment("");
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't save your review. Please try again."));
    }
  };

  return (
    <div className="car-review-form">
      <form className="car-review-form__fields" onSubmit={handleSubmit} aria-busy={isLoading}>
        <h2>Write a review</h2>
        <ReactStars count={5} onChange={setRating} value={rating} size={24} key={rating} activeColor="#f57c1f" />
        <label className="sr-only" htmlFor="review">Your review</label>
        <textarea
          id="review"
          name="review"
          rows={4}
          required
          minLength={MIN_COMMENT}
          maxLength={MAX_COMMENT}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className="car-review-form__input"
          placeholder="What did you like about this car?"
        />
        <div>
          <Button type="submit" className="car-review-form__submit" disabled={isLoading}>
            {isLoading ? "Submitting…" : "Submit review"}
          </Button>
        </div>
      </form>
    </div>
  );
}
