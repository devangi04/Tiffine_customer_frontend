// store/appSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AppState {
  hasCompletedWelcome: boolean;
}

const initialState: AppState = {
  hasCompletedWelcome: false,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setHasCompletedWelcome: (state, action: PayloadAction<boolean>) => {
      state.hasCompletedWelcome = action.payload;
    },
    resetAppState: () => initialState,
  },
});

export const { setHasCompletedWelcome, resetAppState } = appSlice.actions;
export default appSlice.reducer;