import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { notificationService } from '../../services/dataServices';
import { getSafeErrorMessage } from '../../utils/security';

export const fetchNotifications = createAsyncThunk(
  'notifications/fetchList',
  async (_, { rejectWithValue }) => {
    try {
      return await notificationService.list();
    } catch (err) {
      return rejectWithValue(getSafeErrorMessage(err, 'Failed to load notifications.'));
    }
  },
  { condition: (_, { getState }) => getState().notifications.status !== 'loading' }
);

const initialState = {
  items: [],
  status: 'idle',
  error: null,
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    markNotificationRead(state, action) {
      const target = state.items.find((n) => n.id === action.payload);
      if (target) target.read = true;
    },
    markAllNotificationsRead(state) {
      state.items.forEach((n) => {
        n.read = true;
      });
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload || [];
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load notifications.';
      });
  },
});

export const { markNotificationRead, markAllNotificationsRead } = notificationsSlice.actions;
export const selectNotificationsState = (state) => state.notifications;
export const selectUnreadNotificationsCount = (state) =>
  state.notifications.items.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);

export default notificationsSlice.reducer;
