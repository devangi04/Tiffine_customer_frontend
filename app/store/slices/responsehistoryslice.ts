// responseHistorySlice.ts
import { CUSTOMER_API_URL_VALUE } from "@/app/config";
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import axios from "axios";

const CUSTOMER_API = CUSTOMER_API_URL_VALUE;

interface Response {
  _id: string;
  customerId: string;
  menuDate: string;
  status: "yes" | "no" | "pending";
  mealType: 'lunch' | 'dinner';
  responseReceivedAt: string;
  source: string;
  isAutoDetected: boolean;
}

interface ResponseHistoryState {
  responses: Response[];
  loading: boolean;
  error: string | null;
  monthlyStats: {
    yesCount: number;
    noCount: number;
    totalDays: number;
  };
}

const initialState: ResponseHistoryState = {
  responses: [],
  loading: false,
  error: null,
  monthlyStats: {
    yesCount: 0,
    noCount: 0,
    totalDays: 0,
  },
};

// Fetch response history for last 4 weeks
export const fetchResponseHistory = createAsyncThunk(
  "responseHistory/fetchResponseHistory",
  async ({ customerId, mealType }: { customerId: string; mealType?: string }, { rejectWithValue }) => {
    try {
      const params: any = {};
      if (mealType) {
        params.mealType = mealType;
      }
      
      const response = await axios.get(
        (`${CUSTOMER_API}/responses/history/${customerId}`),
        { params }
      );
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to fetch response history"
      );
    }
  }
);

const responseHistorySlice = createSlice({
  name: "responseHistory",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearResponses: (state) => {
      state.responses = [];
      state.monthlyStats = {
        yesCount: 0,
        noCount: 0,
        totalDays: 0,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchResponseHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchResponseHistory.fulfilled,
        (state, action: PayloadAction<any>) => {
          state.loading = false;
          
          // Check if the API returns data or data array
          const responseData = action.payload.data || action.payload;
          state.responses = Array.isArray(responseData) ? responseData : [];
          
         
          // Calculate monthly stats - IMPROVED LOGIC
          const now = new Date();
          const currentMonth = now.getMonth();
          const currentYear = now.getFullYear();
          
          
          const monthlyResponses = state.responses.filter(response => {
            try {
              let responseDate: Date;
              
              // Try different date formats
              if (response.menuDate.includes('T')) {
                responseDate = new Date(response.menuDate);
              } else {
                // If it's just a date string without time
                responseDate = new Date(response.menuDate + 'T00:00:00');
              }
              
              const responseMonth = responseDate.getMonth();
              const responseYear = responseDate.getFullYear();
              
              const isCurrentMonth = responseMonth === currentMonth && responseYear === currentYear;
              
              if (isCurrentMonth) {
              }
              
              return isCurrentMonth;
            } catch (error) {
             
              return false;
            }
          });

          
          const yesCount = monthlyResponses.filter(r => r.status === "yes").length;
          const noCount = monthlyResponses.filter(r => r.status === "no").length;
          

          state.monthlyStats = {
            yesCount,
            noCount,
            totalDays: monthlyResponses.length,
          };
          
        }
      )
      .addCase(fetchResponseHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError, clearResponses } = responseHistorySlice.actions;
export default responseHistorySlice.reducer;