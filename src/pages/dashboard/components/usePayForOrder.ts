import { toast } from "sonner";
import { usePayOrderMutation } from "../../../redux/fetchers/orders/orderApi";
import { apiErrorMessage } from "../../../redux/api/baseApi";
import type { Order } from "../../../types/api";

/** Opens the order's existing Stripe Checkout page; the API never creates a second payment for an order. */
export function usePayForOrder() {
  const [payOrder, { isLoading, originalArgs }] = usePayOrderMutation();
  const pay = async (order: Order) => {
    try {
      const { checkoutUrl } = await payOrder(order.id).unwrap();
      window.location.assign(checkoutUrl);
    } catch (error) {
      toast.error(apiErrorMessage(error, "We couldn't open the payment page. Please try again."));
    }
  };
  return { pay, payingId: isLoading ? originalArgs : undefined };
}
