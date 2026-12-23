import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Money, ProductCard, ProductVariant } from "../../../types/api";

/** The API allows at most this many units of one colour per order. */
export const MAX_QUANTITY_PER_ITEM = 5;
/** The API allows at most this many different lines per order. */
export const MAX_CART_LINES = 10;

/**
 * Prices here are for display only. The server prices every order itself, so a stale
 * or edited cart can never change what the customer is charged.
 */
export interface ShoppingItem {
  productId: string;
  slug: string;
  name: string;
  variantId: string;
  variantName: string;
  color: string | null;
  price: Money;
  image: string | null;
}

export interface CartItem extends ShoppingItem {
  quantity: number;
}

/** A car picked for side-by-side comparison; the full specs are loaded on the compare page. */
export interface CompareItem {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
}

/** The compare page shows at most this many cars side by side (the API enforces it too). */
export const MAX_COMPARE = 4;

interface ShoppingState {
  cart: CartItem[];
  /** A visitor's wishlist. Signed-in customers keep theirs on the server (see useWishlist). */
  wishlist: ShoppingItem[];
  compare: CompareItem[];
  /** The header's cart drawer. Not persisted: adding a car opens it, so shoppers see what they added. */
  cartDrawerOpen: boolean;
}

const initialState: ShoppingState = { cart: [], wishlist: [], compare: [], cartDrawerOpen: false };

export function toShoppingItem(product: Pick<ProductCard, "id" | "slug" | "name" | "price" | "image">, variant: ProductVariant | undefined, price?: Money): ShoppingItem {
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    variantId: variant?.id ?? "",
    variantName: variant?.name ?? "",
    color: variant?.color ?? null,
    price: price ?? product.price,
    image: variant?.images[0] ?? product.image,
  };
}

const shoppingSlice = createSlice({
  name: "shopping",
  initialState,
  reducers: {
    setCartDrawerOpen: (state, { payload }: PayloadAction<boolean>) => {
      state.cartDrawerOpen = payload;
    },
    addToCart: (state, { payload }: PayloadAction<ShoppingItem & { quantity?: number }>) => {
      const { quantity = 1, ...item } = payload;
      state.cartDrawerOpen = true;
      const existing = state.cart.find((line) => line.variantId === item.variantId);
      if (existing) {
        existing.quantity = Math.min(MAX_QUANTITY_PER_ITEM, existing.quantity + quantity);
        existing.price = item.price;
      } else if (state.cart.length < MAX_CART_LINES) {
        state.cart.push({ ...item, quantity: Math.min(MAX_QUANTITY_PER_ITEM, quantity) });
      }
    },
    setCartQuantity: (state, { payload }: PayloadAction<{ variantId: string; quantity: number }>) => {
      const line = state.cart.find((item) => item.variantId === payload.variantId);
      if (line) line.quantity = Math.max(1, Math.min(MAX_QUANTITY_PER_ITEM, Math.floor(payload.quantity)));
    },
    removeFromCart: (state, { payload }: PayloadAction<string>) => {
      state.cart = state.cart.filter((item) => item.variantId !== payload);
    },
    clearCart: (state) => {
      state.cart = [];
    },
    toggleWishlist: (state, { payload }: PayloadAction<ShoppingItem>) => {
      const index = state.wishlist.findIndex((item) => item.productId === payload.productId);
      if (index >= 0) state.wishlist.splice(index, 1);
      else state.wishlist.push(payload);
    },
    clearWishlist: (state) => {
      state.wishlist = [];
    },
    /** Adds or removes a car. Adding is ignored once the list is full: callers check MAX_COMPARE first. */
    toggleCompare: (state, { payload }: PayloadAction<CompareItem>) => {
      state.compare ??= [];
      const index = state.compare.findIndex((item) => item.productId === payload.productId);
      if (index >= 0) state.compare.splice(index, 1);
      else if (state.compare.length < MAX_COMPARE) state.compare.push(payload);
    },
    removeFromCompare: (state, { payload }: PayloadAction<string>) => {
      state.compare = (state.compare ?? []).filter((item) => item.productId !== payload);
    },
    clearCompare: (state) => {
      state.compare = [];
    },
  },
});

export const { setCartDrawerOpen, addToCart, setCartQuantity, removeFromCart, clearCart, toggleWishlist, clearWishlist, toggleCompare, removeFromCompare, clearCompare } = shoppingSlice.actions;
export default shoppingSlice.reducer;
