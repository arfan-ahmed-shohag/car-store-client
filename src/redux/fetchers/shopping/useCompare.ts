import { useCallback } from "react";
import { toast } from "sonner";
import { useAppDispatch, useAppSelector } from "../../hooks";
import { MAX_COMPARE, toggleCompare, type CompareItem } from "./shoppingSlice";

const EMPTY: CompareItem[] = [];

/** The cars picked for comparison (kept in this browser), and a toggle that explains a full list. */
export function useCompare() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.shopping.compare ?? EMPTY);

  const has = useCallback((productId: string) => items.some((item) => item.productId === productId), [items]);

  const toggle = useCallback((item: CompareItem) => {
    const comparing = items.some((entry) => entry.productId === item.productId);
    if (!comparing && items.length >= MAX_COMPARE) {
      toast.error(`You can compare up to ${MAX_COMPARE} cars`, { description: "Remove one from the compare bar first." });
      return;
    }
    dispatch(toggleCompare(item));
    toast.success(comparing ? "Removed from compare" : "Added to compare", { description: item.name });
  }, [dispatch, items]);

  return { items, has, toggle };
}
