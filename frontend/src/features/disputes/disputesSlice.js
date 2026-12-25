import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { disputeService } from '../../services/dataServices';
import { getSafeErrorMessage } from '../../utils/security';

export const fetchDisputes = createAsyncThunk(
  'disputes/fetchList',
  async (_, { rejectWithValue }) => {
    try {
      return await disputeService.list();
    } catch (err) {
      return rejectWithValue(getSafeErrorMessage(err, 'Failed to load dispute queue.'));
    }
  }
);

const initialState = {
  items: [],
  activeDisputeId: null,
  status: 'idle',
  error: null,
};

const disputesSlice = createSlice({
  name: 'disputes',
  initialState,
  reducers: {
    selectDispute(state, action) {
      state.activeDisputeId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDisputes.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchDisputes.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload || [];
        if (!state.activeDisputeId && state.items.length > 0) {
          state.activeDisputeId = state.items[0].id;
        }
      })
      .addCase(fetchDisputes.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load disputes.';
      });
  },
});

export const { selectDispute } = disputesSlice.actions;
export const selectDisputesState = (state) => state.disputes;

export default disputesSlice.reducer;
