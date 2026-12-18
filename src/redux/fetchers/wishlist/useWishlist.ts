import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../hooks";
import { apiErrorMessage } from "../../api/baseApi";
import { toShoppingItem, toggleWishlist, type ShoppingItem } from "../shopping/shoppingSlice";
import type { Money, ProductCard } from "../../../types/api";
import { useGetWishlistQuery, useRemoveFromWishlistMutation, useSaveToWishlistMutation } from "./wishlistApi";

/** One saved car, whichever list it came from. Stock and the old price are only known for signed-in lists. */
export interface WishlistEntry extends ShoppingItem {
  brand?: string;
  year?: number;
  previousPrice?: Money | null;
  inStock?: boolean;
  savedAt?: string;
}

/**
 * The wishlist, wherever it lives: on the server for signed-in customers (so it follows them
 * to every device), in this browser for visitors. Visitors' cars move to their account when
 * they sign in (see WishlistSync).
 */
export function useWishlist() {
  const dispatch = useAppDispatch();
  const signedIn = useAppSelector((state) => Boolean(state.auth.token));
  const local = useAppSelector((state) => state.shopping.wishlist);
  const { data: remote = [], isLoading } = useGetWishlistQuery(undefined, { skip: !signedIn });
  const [save] = useSaveToWishlistMutation();
  const [remove] = useRemoveFromWishlistMutation();

  const items = useMemo<WishlistEntry[]>(
    () => (signedIn
      ? remote.map((car) => ({ ...toShoppingItem(car, car.variants.find((variant) => variant.isDefault) ?? car.variants[0]), brand: car.brand, year: car.year, previousPrice: car.previousPrice, inStock: car.inStock, savedAt: car.savedAt }))
      : local),
    [signedIn, remote, local],
  );
  const savedIds = useMemo(() => new Set(items.map((item) => item.productId)), [items]);

  /** Saves or removes a car and tells the customer which happened. */
  const toggle = useCallback(async (car: ProductCard, item: ShoppingItem) => {
    const wasSaved = savedIds.has(car.id);
    if (!signedIn) {
      dispatch(toggleWishlist(item));
    } else {
      try {
        if (wasSaved) await remove(car.id).unwrap();
        else await save(car).unwrap();
      } catch (error) {
        toast.error(apiErrorMessage(error, "We couldn't update your wishlist. Please try again."));
        return;
      }
    }
    toast.success(wasSaved ? "Removed from your wishlist" : "Saved to your wishlist", { description: car.name });
  }, [dispatch, remove, save, savedIds, signedIn]);

  const removeItem = useCallback(async (item: ShoppingItem) => {
    if (!signedIn) {
      dispatch(toggleWishlist(item));
      return;
    }
    try {
      await remove(item.productId).unwrap();
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't remove this car. Please try again."));
    }
  }, [dispatch, remove, signedIn]);

  return { items, savedIds, isLoading: signedIn && isLoading, signedIn, toggle, removeItem };
}
