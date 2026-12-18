import { Link, useNavigate } from "react-router";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../../components/ui/sheet";
import { useAppSelector } from "../../redux/hooks";
import { currentToken } from "../../redux/fetchers/auth/authSlice";
import { formatMoney, selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import CurrencyToggle from "../checkout/CurrencyToggle";
import CartLine from "./CartLine";
import "../checkout/Checkout.css";
import "./CartDrawer.css";

/** Slide-in cart opened from the header: review cars, then go to the cart page or straight to checkout. */
export default function CartDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const cart = useAppSelector((state) => state.shopping.cart);
  const currency = useAppSelector(selectCurrency);
  const token = useAppSelector(currentToken);
  const units = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price[currency] * item.quantity, 0);
  const close = () => onOpenChange(false);

  const checkout = () => {
    close();
    if (token) navigate("/checkout");
    else navigate("/login", { state: { from: "/checkout" } });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="cart-drawer flex w-full flex-col gap-0 p-0 sm:max-w-[440px]">
        <header className="cart-drawer__header">
          <div>
            <SheetTitle className="cart-drawer__title">Your cart</SheetTitle>
            <SheetDescription className="cart-drawer__subtitle">
              {units ? `${units} ${units === 1 ? "car" : "cars"} selected` : "No cars yet"}
            </SheetDescription>
          </div>
          {cart.length > 0 && <CurrencyToggle />}
        </header>

        {cart.length === 0 ? (
          <div className="cart-drawer__empty">
            <ShoppingBag aria-hidden="true" />
            <p>Your cart is empty. Add a car you love and it will wait for you here.</p>
            <Link className="shop-button" to="/products" onClick={close}>Explore cars <ArrowRight aria-hidden="true" /></Link>
          </div>
        ) : (
          <>
            <div className="cart-drawer__items">
              {cart.map((item) => <CartLine key={item.variantId} item={item} onNavigate={close} />)}
            </div>
            <footer className="cart-drawer__footer">
              <div className="cart-drawer__total"><span>Subtotal</span><strong>{formatMoney(subtotal, currency)}</strong></div>
              <p className="cart-drawer__note">Delivery is arranged after payment. Final prices and stock are confirmed at checkout.</p>
              <button type="button" className="shop-button" onClick={checkout}>Checkout <ArrowRight aria-hidden="true" /></button>
              <Link className="shop-button shop-button--secondary" to="/cart" onClick={close}>View cart</Link>
            </footer>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
