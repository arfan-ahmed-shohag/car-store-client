import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./fetchers/auth/authSlice";
import currencyReducer from "./fetchers/currency/currencySlice";
import shoppingReducer from "./fetchers/shopping/shoppingSlice";
import { baseApi } from "./api/baseApi";
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
  createMigrate,
} from "redux-persist";
import storage from "redux-persist/lib/storage";

// v2: the session now holds the API user profile and a Bearer token. Sessions saved by the
// old backend (decoded JWT claims) are dropped so those visitors simply sign in again.
const persistConfig = {
  key: "auth",
  storage,
  version: 2,
  migrate: createMigrate({ 2: () => ({ user: null, token: null, _persist: { version: 2, rehydrated: false } }) }, { debug: false }),
};

const persistedReducer = persistReducer(persistConfig, authReducer);

const persistedShoppingReducer = persistReducer(
  // v2: cart lines carry a slug, colour and USD/BDT prices; older carts used demo ids, so they are cleared.
  { key: "shopping", storage, whitelist: ["cart", "wishlist", "compare"], version: 2, migrate: createMigrate({ 2: () => ({ cart: [], wishlist: [], _persist: { version: 2, rehydrated: false } }) }, { debug: false }) },
  shoppingReducer,
);

const persistedCurrencyReducer = persistReducer({ key: "currency", storage }, currencyReducer);

export const store = configureStore({
  reducer: {
    [baseApi.reducerPath]: baseApi.reducer,
    auth: persistedReducer,
    shopping: persistedShoppingReducer,
    currency: persistedCurrencyReducer,
  },

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }).concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const persistor = persistStore(store);
