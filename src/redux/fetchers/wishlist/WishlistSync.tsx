import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../hooks";
import { clearWishlist } from "../shopping/shoppingSlice";
import { useMergeWishlistMutation } from "./wishlistApi";

/**
 * When a visitor who saved cars signs in, those cars move into their account's wishlist and
 * the copy in this browser is cleared. Renders nothing.
 */
export default function WishlistSync() {
  const dispatch = useAppDispatch();
  const signedIn = useAppSelector((state) => Boolean(state.auth.token));
  const local = useAppSelector((state) => state.shopping.wishlist);
  const [merge] = useMergeWishlistMutation();
  const running = useRef(false);

  useEffect(() => {
    if (!signedIn || local.length === 0 || running.current) return;
    running.current = true;
    const ids = local.map((item) => item.productId);
    merge(ids)
      .unwrap()
      .then(() => {
        dispatch(clearWishlist());
        toast.success(`${ids.length === 1 ? "The car" : `The ${ids.length} cars`} you saved ${ids.length === 1 ? "is" : "are"} now in your account's wishlist.`);
      })
      // Kept in this browser, so the next visit tries again.
      .catch(() => undefined)
      .finally(() => { running.current = false; });
  }, [dispatch, local, merge, signedIn]);

  return null;
}
