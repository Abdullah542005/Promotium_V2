import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { taskService } from '../../services/dataServices';
import { getSafeErrorMessage } from '../../utils/security';

export const fetchMyTasks = createAsyncThunk(
  'tasks/fetchMine',
  async (_, { rejectWithValue }) => {
    try {
      return await taskService.listMine();
    } catch (err) {
      return rejectWithValue(getSafeErrorMessage(err, 'Failed to load your tasks.'));
    }
  },
  { condition: (_, { getState }) => getState().tasks.status !== 'loading' }
);

const initialState = {
  items: [],
  activeTab: 'all', // 'all' | 'action' | 'pending' | 'completed'
  status: 'idle',
  error: null,
};

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    setTasksTab(state, action) {
      state.activeTab = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyTasks.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMyTasks.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload || [];
      })
      .addCase(fetchMyTasks.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load tasks.';
      });
  },
});

export const { setTasksTab } = tasksSlice.actions;
export const selectTasksState = (state) => state.tasks;

export default tasksSlice.reducer;
