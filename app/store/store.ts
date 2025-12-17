// store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers } from 'redux';

// Import slices
import customerSlice from './slices/customerslice';
import menuReducer from './slices/sentmenuslice';
import responseTimingReducer from './slices/responsetimingslice';
// Remove this import: import responseHistorySlice from "./slices/responsehistoryslice";

// In your store/index.ts
const customerPersistConfig = {
  key: 'customer',
  storage: AsyncStorage,
  whitelist: [
    'currentCustomer', 
    'responseHistory', // Make sure this is included
    'monthlyBill', 
    'providerPreferences',
    'token' // Also persist token
  ],
};

// Create persisted customer reducer
const persistedCustomerReducer = persistReducer(customerPersistConfig, customerSlice);

// Combine all reducers
const rootReducer = combineReducers({
  customer: persistedCustomerReducer,
  menu: menuReducer,
  responseTiming: responseTimingReducer,
  // Remove this: responseHistory: responseHistorySlice,
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
        ignoredActionPaths: ['meta.arg', 'payload.timestamp'],
      },
    }),
});

export const persistor = persistStore(store);
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;