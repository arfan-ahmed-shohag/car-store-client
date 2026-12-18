import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";
import type { Currency, Money } from "../../../types/api";

interface CurrencyState {
  currency: Currency;
}

const initialState: CurrencyState = { currency: "USD" };

const currencySlice = createSlice({
  name: "currency",
  initialState,
  reducers: {
    setCurrency: (state, { payload }: PayloadAction<Currency>) => {
      state.currency = payload;
    },
  },
});

export const { setCurrency } = currencySlice.actions;
export default currencySlice.reducer;

export const selectCurrency = (state: RootState) => state.currency.currency;

const formatters: Record<Currency, Intl.NumberFormat> = {
  USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
  BDT: new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }),
};

export const formatMoney = (amount: number, currency: Currency) => formatters[currency].format(amount);
export const formatPrice = (price: Money | null | undefined, currency: Currency) =>
  price ? formatMoney(price[currency], currency) : "";
