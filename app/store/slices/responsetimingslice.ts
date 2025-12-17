import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";
import { CUSTOMER_API_URL_VALUE } from "../../config";


const CUSTOMER_API = CUSTOMER_API_URL_VALUE;

console.log('Customer API URL:', CUSTOMER_API);


export interface MealTiming {
  enabled: boolean;
  price: number;
  cutoffTime: string;
  currentStatus: {
    allowed: boolean;
    reason: string;
  };
  nextCutoff: string;
}

export interface ResponseTiming {
  success: boolean;
  data: {
    providerName: string;
    mealService: {
      lunch: MealTiming;
      dinner: MealTiming;
    };
    currentTime: string;
    timezone: string;
  };
}

interface ResponseTimingState {
  timing: ResponseTiming | null;
  lunchTimeRemaining: number | null;
  dinnerTimeRemaining: number | null;
  loading: boolean;
  error: string | null;
}

const initialState: ResponseTimingState = {
  timing: null,
  lunchTimeRemaining: null,
  dinnerTimeRemaining: null,
  loading: false,
  error: null,
};

// Helper function to calculate time remaining for a specific cutoff - MOVE THIS BEFORE THE SLICE
export const calculateTimeRemaining = (cutoffTime: string): number => {
  if (!cutoffTime) return 0;
  
  const now = new Date();
  const currentTimeIST = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const [hours, minutes] = cutoffTime.split(':').map(Number);
  
  const cutoff = new Date(currentTimeIST);
  cutoff.setHours(hours, minutes, 0, 0);
  
  // If cutoff time has passed for today, set it for tomorrow
  if (cutoff <= currentTimeIST) {
    cutoff.setDate(cutoff.getDate() + 1);
  }
  
  return Math.max(0, Math.floor((cutoff.getTime() - currentTimeIST.getTime()) / 1000));
};

// Async thunk to fetch meal cutoff times
export const fetchMealCutoffTimes = createAsyncThunk(
  "responseTiming/fetchMealCutoffTimes",
  async (providerId: string, { rejectWithValue }) => {
    
    if (!providerId) {
    
      return rejectWithValue("Provider ID is required");
    }

    try {
    
      const response = await axios.get(`${CUSTOMER_API}/responses/meal-cutoff-times`, {
        params: { providerId },
      });
      

      return response.data;
    } catch (err: any) {
    
      return rejectWithValue(err.response?.data?.message || "Failed to fetch meal timing information");
    }
  }
);

const responseTimingSlice = createSlice({
  name: "responseTiming",
  initialState,
  reducers: {
    updateTimeRemaining: (state) => {
      if (state.timing?.data?.mealService?.lunch.cutoffTime) {
        state.lunchTimeRemaining = calculateTimeRemaining(
          state.timing.data.mealService.lunch.cutoffTime
        );
      }
      if (state.timing?.data?.mealService?.dinner.cutoffTime) {
        state.dinnerTimeRemaining = calculateTimeRemaining(
          state.timing.data.mealService.dinner.cutoffTime
        );
      }
    },
    clearTiming: (state) => {
      state.timing = null;
      state.lunchTimeRemaining = null;
      state.dinnerTimeRemaining = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMealCutoffTimes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMealCutoffTimes.fulfilled, (state, action) => {
        state.loading = false;
        state.timing = action.payload;
        
        // Calculate initial time remaining for both meals
        if (action.payload.data?.mealService?.lunch.cutoffTime) {
          state.lunchTimeRemaining = calculateTimeRemaining(
            action.payload.data.mealService.lunch.cutoffTime
          );
        }
        if (action.payload.data?.mealService?.dinner.cutoffTime) {
          state.dinnerTimeRemaining = calculateTimeRemaining(
            action.payload.data.mealService.dinner.cutoffTime
          );
        }
      })
      .addCase(fetchMealCutoffTimes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { updateTimeRemaining, clearTiming } = responseTimingSlice.actions;
export default responseTimingSlice.reducer;