// store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers } from 'redux';

// Import slices
import customerSlice from './slices/customerslice';
import menuReducer from './slices/sentmenuslice';
import responseTimingReducer from './slices/responsetimingslice';
import appReducer from './slices/appslice'; // ✅ This import is correct

// Customer persist config
const customerPersistConfig = {
  key: 'customer',
  storage: AsyncStorage,
  whitelist: [
    'currentCustomer', 
    'responseHistory',
    'monthlyBill', 
    'providerPreferences',
    'token'
  ],
};

// App persist config (ADD THIS)
const appPersistConfig = {
  key: 'app',
  storage: AsyncStorage,
  whitelist: ['hasCompletedWelcome'], // Only persist welcome status
};

// Create persisted reducers
const persistedCustomerReducer = persistReducer(customerPersistConfig, customerSlice);
const persistedAppReducer = persistReducer(appPersistConfig, appReducer); // ✅ Create persisted app reducer

// Combine all reducers (UPDATE THIS)
const rootReducer = combineReducers({
  customer: persistedCustomerReducer,
  menu: menuReducer,
  responseTiming: responseTimingReducer,
  app: persistedAppReducer, // ✅ Add app reducer here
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