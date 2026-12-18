import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store";
import type { AuthPayload, AuthUser } from "../../../types/api";

type TAuthState = {
  user: null | AuthUser;
  /** Short-lived access token. The refresh token lives in an httpOnly cookie the page cannot read. */
  token: null | string;
};

const initialState: TAuthState = { user: null, token: null };

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, { payload }: PayloadAction<AuthPayload>) => {
      state.user = payload.user;
      state.token = payload.accessToken;
    },
    setUserProfile: (state, { payload }: PayloadAction<AuthUser>) => {
      state.user = payload;
    },
    logOut: (state) => {
      state.user = null;
      state.token = null;
    },
  },
});

export const { setCredentials, setUserProfile, logOut } = authSlice.actions;
export default authSlice.reducer;

export const currentToken = (state: RootState) => state.auth.token;
export const user = (state: RootState) => state.auth.user;
