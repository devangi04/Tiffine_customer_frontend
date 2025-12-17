  import { CUSTOMER_API_URL_VALUE } from '@/app/config';
  import {  } from '@env';
  import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
  import axios from 'axios';

  const CUSTOMER_API = CUSTOMER_API_URL_VALUE;

  // -------------------------
  // Interfaces
  // -------------------------
  export interface MealPreference {
    enabled: boolean;
    price: number;
    cutoffTime: string;
  }

  export interface MealService {
    lunch: MealPreference;
    dinner: MealPreference;
  }

  export interface ProviderPreferences {
    _id: string;
    name: string;
    mealService: MealService;
    isActive?: boolean;
  }

  export interface Customer {
    _id?: string;
    providerId: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    area: string;
    preference: 'veg' | 'non-veg' | 'jain';
    tiffinRate: number;
    isActive: boolean;
    totalDue?: number;
    totalPaid?: number;
    createdAt?: string;
    updatedAt?: string;
    providerPreferences?: ProviderPreferences;
  }

  export interface TiffinResponsePayload {
    customerId: string;
    menuDate: string;
    status: 'yes' | 'no' | 'pending';
    source?: 'manual' | 'whatsapp';
    mealType?: 'lunch' | 'dinner';
  }

  export interface TiffinResponse {
    _id: string;
    customerId: string;
    providerId: string;
    phoneNumber: string;
    status: 'yes' | 'no' | 'pending';
    mealType: 'lunch' | 'dinner';
    source: string;
    responseReceivedAt: string;
    isAutoDetected: boolean;
    createdAt: string;
    updatedAt: string;
  }

  export interface Payment {
    _id: string;
    amount: number;
    method: string;
    status: string;
    paidOn: string;
    createdAt: string;
    updatedAt: string;
    transactionId?: string;      // Add this
    upiReference?: string;       // Add this
    metadata?: any;              // Add this
  }

  export interface MonthlyBill {
    // For actual bills
    billing?: {
      totalAmount: number;
      ratePerTiffin: number;
      year: number;
      month: number;
      breakdown?: {
        lunch: { count: number; amount: number };
        dinner: { count: number; amount: number };
        specialPrice: { count: number; amount: number };
      };
    };
    stats?: {
      yesCount: number;
      noCount: number;
      pendingCount: number;
    };
    paidAmount?: number;
    remainingAmount?: number;
    isFullyPaid?: boolean;
    payments?: Payment[];
    
    // For preview bills
    preview?: boolean;
    exists?: boolean;
    isGenerated?: boolean;
    message?: string;
    
    tiffinCount?: number;
    lunchCount?: number;
    dinnerCount?: number;
    specialLunchCount?: number;
    specialDinnerCount?: number;
    lunchAmount?: number;
    dinnerAmount?: number;
    specialLunchAmount?: number;
    specialDinnerAmount?: number;
    regularLunchAmount?: number;
    regularDinnerAmount?: number;
    ratePerTiffin?: number;
    totalAmount?: number;
    todaysMenuPrice?: number;
    mealTypeBreakdown?: {
      lunch: number;
      dinner: number;
      total: number;
    };
    providerMealService?: {
      servesLunch: boolean;
      servesDinner: boolean;
      servesOnlyLunch: boolean;
      servesOnlyDinner: boolean;
      servesBoth: boolean;
      lunchPrice: number;
      dinnerPrice: number;
    };
    breakdown?: {
      lunch: { count: number; amount: number };
      dinner: { count: number; amount: number };
      specialPrice: { count: number; amount: number };
    };
  }

  interface CustomerState {
    currentCustomer: Customer | null;
    token: string | null;
    loading: boolean;
    error: string | null;
    responseLoading: boolean;
    lastResponse?: TiffinResponse;
    responseHistory?: TiffinResponse[];
      responseHistoryPagination: {
      hasMore: boolean;
      loadingMore: boolean;
      lastDate?: string; // cursor for next fetch
    };
    monthlyBill?: MonthlyBill;
    billingLoading?: boolean;
    providerPreferences: ProviderPreferences | null;
    preferencesLoading: boolean;
    
  }

  const initialState: CustomerState = {
    currentCustomer: null,
    token: null,
    loading: false,
    error: null,
    responseLoading: false,
    monthlyBill: undefined,
    billingLoading: false,
    providerPreferences: null,
    preferencesLoading: false,
    responseHistory: undefined,
    responseHistoryPagination: {
      hasMore: true,
      loadingMore: false,
      lastDate: undefined
    },
  };

  // -------------------------
  // Async Thunks
  // -------------------------

  export const loginCustomer = createAsyncThunk<
    { customer: Customer; token: string },
    { email: string; password: string },
    { rejectValue: string }
  >('customer/loginCustomer', async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${CUSTOMER_API}/customers/login`, { email, password });
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Login failed');
    }
  });

  export const fetchCustomer = createAsyncThunk<Customer, string, { rejectValue: string }>(
    'customer/fetchCustomer',
    async (customerId, { rejectWithValue }) => {
      try {
        const response = await axios.get(`${CUSTOMER_API}/customers/${customerId}`);
        return response.data.data;
      } catch (err: any) {
        return rejectWithValue(err.response?.data?.message || 'Fetch customer failed');
      }
    }
  );

  export const fetchProviderPreferences = createAsyncThunk<
    ProviderPreferences,
    string,
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/fetchProviderPreferences',
    async (providerId, { getState, rejectWithValue }) => {
      const { token } = getState().customer;
      
      try {
        const response = await axios.get(
          `${CUSTOMER_API}/customers/${providerId}/preferences`,
          { 
            headers: token ? { Authorization: `Bearer ${token}` } : undefined 
          }
        );
        
        if (response.data.success) {
          return response.data.data;
        } else {
          throw new Error(response.data.message || 'Failed to fetch provider preferences');
        }
      } catch (err: any) {
        return rejectWithValue(
          err.response?.data?.message || 'Failed to fetch provider preferences'
        );
      }
    }
  );

  export const sendTiffinResponse = createAsyncThunk<
    TiffinResponse,
    TiffinResponsePayload,
    { rejectValue: string; state: { customer: CustomerState } }
  >('customer/sendTiffinResponse', async (payload, { rejectWithValue, getState }) => {
    const { token } = getState().customer;
    try {
      const response = await axios.post(`${CUSTOMER_API}/responses/record`, payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      
      return response.data.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Failed to send response');
    }
  });

  export const updateProfile = createAsyncThunk<
    Customer,
    Partial<Customer>,
    { rejectValue: string; state: { customer: CustomerState } }
  >('customer/updateProfile', async (payload, { rejectWithValue, getState }) => {
    const { token } = getState().customer;
    if (!token) return rejectWithValue('Not authorized');

    try {
      const response = await axios.put(`${CUSTOMER_API}/customers/profile`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data.customer;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update profile');
    }
  });

  // ---------------------
  // Billing Thunks
  // ---------------------

  export const fetchMonthlyBill = createAsyncThunk<
    MonthlyBill,
    { customerId: string; year: number; month: number },
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/fetchMonthlyBill',
    async ({ customerId, year, month }, { getState, rejectWithValue }) => {
      const { token } = getState().customer;
      if (!token) return rejectWithValue('Not authorized');

      try {
        const response = await axios.get(
          `${CUSTOMER_API}/bill/${year}/${month}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data.data;
      } catch (err: any) {
        return rejectWithValue(err.response?.data?.message || 'Failed to fetch bill');
      }
    }
  );

  export const payMonthlyBill = createAsyncThunk<
    any,
    { 
      customerId: string; 
      year: number; 
      month: number; 
      amount: number; 
      method?: string;
      transactionId?: string;
      upiReference?: string;
      metadata?: any;
    },
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/payMonthlyBill',
    async ({ 
      customerId, 
      year, 
      month, 
      amount, 
      method,
      transactionId,
      upiReference,
      metadata 
    }, { getState, rejectWithValue, dispatch }) => {
      const { token } = getState().customer;
      if (!token) return rejectWithValue('Not authorized');

      try {
        // Create payment payload with all optional fields
        const paymentPayload: any = { amount, method };
        
        // Add optional fields if they exist
        if (transactionId) paymentPayload.transactionId = transactionId;
        if (upiReference) paymentPayload.upiReference = upiReference;
        if (metadata) paymentPayload.metadata = metadata;

        const response = await axios.post(
          `${CUSTOMER_API}/bill/${year}/${month}/payment`,
          paymentPayload,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        // Refresh bill data after payment
        await dispatch(fetchMonthlyBill({ customerId, year, month })).unwrap();

        return response.data.data;
      } catch (err: any) {
        return rejectWithValue(err.response?.data?.message || 'Failed to pay bill');
      }
    }
  );

  export const fetchBillPreview = createAsyncThunk<
    MonthlyBill,
    { customerId: string },
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/fetchBillPreview',
    async ({ customerId }, { getState, rejectWithValue }) => {
      const { token } = getState().customer;
      
      if (!token) return rejectWithValue("Not authorized");

      try {
        const res = await axios.get(
          `${CUSTOMER_API}/bill/preview/${customerId}`,
          { 
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000
          }
        );

        if (!res.data.success) {
          throw new Error(res.data.message || 'API request failed');
        }

        return {
          ...res.data.data,
          preview: true,
          exists: false,
          isGenerated: false
        };
        
      } catch (err: any) {
        return rejectWithValue(err.response?.data?.message || "Preview failed");
      }
    }
  );

  export const generatePaymentDeepLink = createAsyncThunk<
    any,
    { customerId: string; year: number; month: number },
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/generatePaymentDeepLink',
    async ({ customerId, year, month }, { getState, rejectWithValue }) => {
      const { token } = getState().customer;
      if (!token) return rejectWithValue('Not authorized');

      try {
        const response = await axios.get(
          `${CUSTOMER_API}/bill/${year}/${month}/payment-link`,
          { 
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000
          }
        );
        
        // Check if UPI ID is configured
        if (response.data.success) {
          return response.data.data;
        } else {
          // Handle case where UPI is not configured
          return rejectWithValue(response.data.message || 'UPI not configured');
        }
        
      } catch (err: any) {
        // Handle different error cases
        if (err.response?.status === 400) {
          // This is when UPI ID is not configured
          return rejectWithValue(err.response?.data?.message || 'UPI ID not configured');
        }
        
        if (err.code === 'ECONNABORTED') {
          return rejectWithValue('Request timeout. Please try again.');
        }
        
        return rejectWithValue(err.response?.data?.message || 'Failed to generate payment link');
      }
    }
  );


  // Add alternative UPI info thunk
  export const getUPIPaymentInfo = createAsyncThunk<
    any,
    { customerId: string; year: number; month: number },
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/getUPIPaymentInfo',
    async ({ customerId, year, month }, { getState, rejectWithValue }) => {
      const { token } = getState().customer;
      if (!token) return rejectWithValue('Not authorized');

      try {
        const response = await axios.get(
          `${CUSTOMER_API}/bill/${year}/${month}/upi-info`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        return response.data.data;
      } catch (err: any) {
        return rejectWithValue(err.response?.data?.message || 'Failed to get UPI info');
      }
    }
  );
  // FIXED: fetchBillOrPreview thunk
export const fetchBillOrPreview = createAsyncThunk<
  MonthlyBill,
  { customerId: string; year: number; month: number },
  { rejectValue: string; state: { customer: CustomerState } }
>(
  'customer/fetchBillOrPreview',
  async ({ customerId, year, month }, { getState, rejectWithValue }) => {
    const { token } = getState().customer;
    if (!token) return rejectWithValue('Not authorized');
    
    const now = new Date();
    const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
    
    try {
      // First try to fetch actual bill
      try {
        const billResponse = await axios.get(
          `${CUSTOMER_API}/bill/${year}/${month}`,
          { 
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000
          }
        );
        
        console.log('Actual bill response:', billResponse.data);
        
        // If successful and bill exists
        if (billResponse.data.success && billResponse.data.exists) {
          return {
            ...billResponse.data.data,
            preview: false,
            exists: true,
            isGenerated: true
          };
        }
      } catch (billError: any) {
        console.log('Actual bill fetch error:', billError.message);
        // If 404, it means no bill exists - this is expected
        if (billError.response?.status !== 404) {
          throw billError;
        }
      }
      
      // If no bill exists and it's current month, fetch preview
      if (isCurrentMonth) {
        try {
          console.log('Fetching bill preview...');
          const previewRes = await axios.get(
            `${CUSTOMER_API}/bill/preview/${customerId}`,
            { 
              headers: { Authorization: `Bearer ${token}` },
              timeout: 10000
            }
          );
          
          console.log('Preview response:', previewRes.data);
          
          if (previewRes.data.success) {
            return {
              ...previewRes.data.data,
              preview: true,
              exists: false,
              isGenerated: false
            };
          } else {
            // If preview returns success: false
            return {
              preview: true,
              exists: false,
              isGenerated: false,
              message: previewRes.data.message || "Preview unavailable",
              tiffinCount: 0,
              totalAmount: 0,
              paidAmount: 0,
              remainingAmount: 0,
              isFullyPaid: true
            };
          }
        } catch (previewError: any) {
          console.log('Preview fetch failed:', previewError.message);
          // Return empty preview instead of throwing
          return {
            preview: true,
            exists: false,
            isGenerated: false,
            message: "Preview unavailable",
            tiffinCount: 0,
            totalAmount: 0,
            paidAmount: 0,
            remainingAmount: 0,
            isFullyPaid: true
          };
        }
      }
      
      // For past months with no bill
      return {
        preview: false,
        exists: false,
        isGenerated: false,
        tiffinCount: 0,
        totalAmount: 0,
        paidAmount: 0,
        remainingAmount: 0,
        isFullyPaid: true,
        message: "Bill was not generated for this month"
      };
      
    } catch (err: any) {
      console.error('fetchBillOrPreview error:', err);
      return rejectWithValue(
        err.response?.data?.message || 'Failed to fetch bill data'
      );
    }
  }
);

  export const fetchResponseHistory = createAsyncThunk<
    { responses: TiffinResponse[]; nextCursor?: string; hasMore: boolean },
    { customerId: string; mealType?: string; loadMore?: boolean },
    { rejectValue: string; state: { customer: CustomerState } }
  >(
    'customer/fetchResponseHistory',
    async ({ customerId, mealType, loadMore = false }, { getState, rejectWithValue }) => {
      const { token, responseHistoryPagination } = getState().customer;
      if (!token) return rejectWithValue('Not authorized');

      try {
        const params: any = { 
          customerId,
          limit: 10 // Load 20 items at a time
        };
        
        if (mealType) {
          params.mealType = mealType;
        }
        
        // If loading more, pass the last date as cursor
        if (loadMore && responseHistoryPagination.lastDate) {
          params.lastDate = responseHistoryPagination.lastDate;
        }

        const response = await axios.get(
          `${CUSTOMER_API}/responses/history/${customerId}`,
          { 
            headers: { Authorization: `Bearer ${token}` },
            params
          }
        );
        
        return {
          responses: response.data.data,
          nextCursor: response.data.nextCursor,
          hasMore: response.data.hasMore
        };
      } catch (err: any) {
        return rejectWithValue(err.response?.data?.message || 'Failed to fetch history');
      }
    }
  );

  // -------------------------
  // Slice
  // -------------------------
  const customerSlice = createSlice({
    name: 'customer',
    initialState,
    reducers: {
      logout: (state) => {
        state.currentCustomer = null;
        state.token = null;
        state.error = null;
        state.lastResponse = undefined;
        state.monthlyBill = undefined;
        state.responseHistory = undefined;
        state.responseHistoryPagination = {
          hasMore: true,
          loadingMore: false,
          lastDate: undefined
        };
        state.providerPreferences = null;
      },
      clearError: (state) => {
        state.error = null;
      },
      clearMonthlyBill: (state) => {
        state.monthlyBill = undefined;
      },
      clearResponseHistory: (state) => {
        state.responseHistory = undefined;
      },
        resetResponseHistory: (state) => {
            state.responseHistory = undefined;
            state.responseHistoryPagination = {
              hasMore: true,
              loadingMore: false,
              lastDate: undefined
            };
          },
      clearProviderPreferences: (state) => {
        state.providerPreferences = null;
      },
      updateBillAfterPayment: (state, action: PayloadAction<{ amount: number; method: string }>) => {
        if (state.monthlyBill) {
          const { amount, method } = action.payload;
          
          state.monthlyBill.paidAmount = (state.monthlyBill.paidAmount || 0) + amount;
          
          state.monthlyBill.remainingAmount = Math.max(
            0, 
            (state.monthlyBill.billing?.totalAmount || state.monthlyBill.totalAmount || 0) - (state.monthlyBill.paidAmount || 0)
          );
          
          state.monthlyBill.isFullyPaid = (state.monthlyBill.remainingAmount || 0) <= 0;
          
          const newPayment: Payment = {
            _id: `temp-${Date.now()}`,
            amount,
            method,
            status: 'completed',
            paidOn: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          
          state.monthlyBill.payments = [...(state.monthlyBill.payments || []), newPayment];
        }
      },
      
    },
    
    extraReducers: (builder) => {
      // Login
      builder.addCase(loginCustomer.pending, (state) => { state.loading = true; state.error = null; });
      builder.addCase(loginCustomer.fulfilled, (state, action) => {
        state.loading = false; 
        state.currentCustomer = action.payload.customer; 
        state.token = action.payload.token;
        state.providerPreferences = null;
      });
      builder.addCase(loginCustomer.rejected, (state, action) => { 
        state.loading = false; 
        state.error = action.payload || 'Login failed'; 
      });

      // Fetch Customer
      builder.addCase(fetchCustomer.pending, (state) => { state.loading = true; state.error = null; });
      builder.addCase(fetchCustomer.fulfilled, (state, action) => { 
        state.loading = false; 
        state.currentCustomer = action.payload;
        state.providerPreferences = null;
      });
      builder.addCase(fetchCustomer.rejected, (state, action) => { 
        state.loading = false; 
        state.error = action.payload || 'Fetch customer failed'; 
      });

      // Provider Preferences
      builder.addCase(fetchProviderPreferences.pending, (state) => {
        state.preferencesLoading = true;
        state.error = null;
      });
      builder.addCase(fetchProviderPreferences.fulfilled, (state, action) => {
        state.preferencesLoading = false;
        state.providerPreferences = action.payload;
      });
      builder.addCase(fetchProviderPreferences.rejected, (state, action) => {
        state.preferencesLoading = false;
        state.error = action.payload || 'Failed to fetch provider preferences';
      });

      // Tiffin Response
      builder.addCase(sendTiffinResponse.pending, (state) => { state.responseLoading = true; state.error = null; });
      builder.addCase(sendTiffinResponse.fulfilled, (state, action) => { 
        state.responseLoading = false; 
        state.lastResponse = action.payload; 
      });
      builder.addCase(sendTiffinResponse.rejected, (state, action) => { 
        state.responseLoading = false; 
        state.error = action.payload || 'Failed to send response'; 
      });

      // Update Profile
      builder.addCase(updateProfile.pending, (state) => { state.loading = true; state.error = null; });
      builder.addCase(updateProfile.fulfilled, (state, action) => { 
        state.loading = false; 
        state.currentCustomer = action.payload; 
      });
      builder.addCase(updateProfile.rejected, (state, action) => { 
        state.loading = false; 
        state.error = action.payload || 'Failed to update profile'; 
      });

      // Billing
      builder.addCase(fetchMonthlyBill.pending, (state) => { 
        state.billingLoading = true; 
        state.error = null; 
      });
      builder.addCase(fetchMonthlyBill.fulfilled, (state, action) => { 
        state.billingLoading = false; 
        state.monthlyBill = action.payload; 
      });
      builder.addCase(fetchMonthlyBill.rejected, (state, action) => { 
        state.billingLoading = false; 
        state.error = action.payload || 'Failed to fetch bill'; 
      });

      builder.addCase(payMonthlyBill.pending, (state) => { 
        state.billingLoading = true; 
        state.error = null; 
      });
      builder.addCase(payMonthlyBill.fulfilled, (state) => { 
        state.billingLoading = false; 
      });
      builder.addCase(payMonthlyBill.rejected, (state, action) => { 
        state.billingLoading = false; 
        state.error = action.payload || 'Failed to pay bill'; 
      });

      // Bill Preview
      builder.addCase(fetchBillPreview.pending, (state) => {
        state.billingLoading = true;
      });
      builder.addCase(fetchBillPreview.fulfilled, (state, action) => {
        state.billingLoading = false;
        state.monthlyBill = action.payload;
      });
      builder.addCase(fetchBillPreview.rejected, (state, action) => {
        state.billingLoading = false;
        state.error = action.payload || "Preview failed";
      });

      // Bill or Preview
      builder.addCase(fetchBillOrPreview.pending, (state) => { 
        state.billingLoading = true; 
        state.error = null; 
      });
      builder.addCase(fetchBillOrPreview.fulfilled, (state, action) => { 
        state.billingLoading = false; 
        state.monthlyBill = action.payload; 
      });
      builder.addCase(fetchBillOrPreview.rejected, (state, action) => { 
        state.billingLoading = false; 
        state.error = action.payload || 'Failed to fetch bill data'; 
      });

      // Response History
      builder.addCase(fetchResponseHistory.pending, (state, action) => {
      const { loadMore } = action.meta.arg;
      
      if (loadMore) {
        // For load more, set loadingMore flag
        state.responseHistoryPagination.loadingMore = true;
      } else {
        // For initial load, set regular loading
        state.responseLoading = true;
        state.responseHistory = undefined; // Clear previous data
        state.responseHistoryPagination = {
          hasMore: true,
          loadingMore: false,
          lastDate: undefined
        };
      }
      state.error = null;
    });
    
    builder.addCase(fetchResponseHistory.fulfilled, (state, action) => {
      const { responses, nextCursor, hasMore } = action.payload;
      const { loadMore } = action.meta.arg;
      
      if (loadMore) {
        // Append to existing data
        state.responseHistory = [...(state.responseHistory || []), ...responses];
        state.responseHistoryPagination.loadingMore = false;
      } else {
        // Replace with new data
        state.responseHistory = responses;
        state.responseLoading = false;
      }
      
      // Update pagination state
      state.responseHistoryPagination = {
        ...state.responseHistoryPagination,
        lastDate: nextCursor,
        hasMore
      };
    });
    
    builder.addCase(fetchResponseHistory.rejected, (state, action) => {
      state.responseLoading = false;
      state.responseHistoryPagination.loadingMore = false;
      state.error = action.payload || 'Failed to fetch history';
    });
    },
  });

  export const { 
    logout, 
    clearError, 
    clearMonthlyBill, 
    clearResponseHistory,
    clearProviderPreferences,
    resetResponseHistory,
    updateBillAfterPayment 
  } = customerSlice.actions;
  export default customerSlice.reducer;