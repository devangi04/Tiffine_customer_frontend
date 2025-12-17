// sentmenuslice.ts
import { CUSTOMER_API_URL_VALUE } from "@/app/config";
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const API_BASE_URL = CUSTOMER_API_URL_VALUE;

export interface Dish {
  dishId: string;
  dishName: string;
  description: string;
}

export interface Category {
  categoryId: string | null;
  categoryName: string;
  dishes: Dish[];
}

export interface SentMenuData {
  _id: string;
  providerId: string;
  menuId: string;
  menuName: string;
  day: string;
  mealType: "lunch" | "dinner";
  items: Category[];
  note: string;
  pricing: {
    price: number;
    isSpecialPrice: boolean;
    originalPrice: number;
  };
  isSpecialPricing: boolean;
  specialPricingNote: string;
  sentAt: string;
  isActive: boolean;
}

interface SentMenuState {
  todaysMenu: Category[];
  menuData: SentMenuData | null;
  loading: boolean;
  error: string | null;
}

const initialState: SentMenuState = {
  todaysMenu: [],
  menuData: null,
  loading: false,
  error: null,
};

// Async thunk for today's menu - BACKWARD COMPATIBLE
export const fetchTodaysMenu = createAsyncThunk(
  "menu/fetchTodaysMenu",
  async (params: string | { providerId: string; mealType?: string }, { rejectWithValue }) => {
    let providerId: string;
    let mealType: string | undefined;

    // Handle both string (backward compatible) and object parameters
    if (typeof params === 'string') {
      providerId = params;
    } else {
      providerId = params.providerId;
      mealType = params.mealType;
    }

    if (!providerId) return rejectWithValue("Provider ID is required");

    try {
      const requestParams: any = { providerId };
      if (mealType) {
        requestParams.mealType = mealType;
      }

      const response = await axios.get(`${API_BASE_URL}/menu/today`, { params: requestParams });
      
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message);
    }
  }
);

// Async thunk for fetching menu by date
export const fetchMenuByDate = createAsyncThunk(
  "menu/fetchMenuByDate",
  async ({ 
    providerId, 
    date, 
    mealType 
  }: { 
    providerId: string; 
    date: string; 
    mealType?: string 
  }, { rejectWithValue }) => {
    if (!providerId || !date) {
      return rejectWithValue("Provider ID and date are required");
    }

    try {
      const params: any = { providerId, date };
      if (mealType) {
        params.mealType = mealType;
      }

      const response = await axios.get(`${API_BASE_URL}/menu/by-date`, { params });
      
      return response.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message);
    }
  }
);

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    clearMenuData: (state) => {
      state.menuData = null;
      state.todaysMenu = [];
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Today's Menu
      .addCase(fetchTodaysMenu.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTodaysMenu.fulfilled, (state, action) => {
        state.loading = false;
        
        const responseData = action.payload;
        
        if (responseData.success && responseData.data) {
          state.menuData = responseData.data;
          state.todaysMenu = responseData.data.items || [];
        } else {
          state.menuData = null;
          state.todaysMenu = [];
        }
      })
      .addCase(fetchTodaysMenu.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
        state.menuData = null;
        state.todaysMenu = [];
      })
      
      // Menu by Date
      .addCase(fetchMenuByDate.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMenuByDate.fulfilled, (state, action) => {
        state.loading = false;
        
        const responseData = action.payload;
        
        if (responseData.success && responseData.data) {
          state.menuData = responseData.data;
          state.todaysMenu = responseData.data.items || [];
        } else {
          state.menuData = null;
          state.todaysMenu = [];
        }
      })
      .addCase(fetchMenuByDate.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearMenuData, clearError } = menuSlice.actions;
export default menuSlice.reducer;