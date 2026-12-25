import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { chatService } from '../../services/dataServices';
import { getSafeErrorMessage } from '../../utils/security';

export const fetchChatThreads = createAsyncThunk(
  'chat/fetchThreads',
  async (_, { rejectWithValue }) => {
    try {
      return await chatService.listThreads();
    } catch (err) {
      return rejectWithValue(getSafeErrorMessage(err, 'Failed to load messages.'));
    }
  }
);

const initialState = {
  threads: [],
  messagesByThread: {},
  activeThreadId: null,
  status: 'idle',
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setActiveThread(state, action) {
      state.activeThreadId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchChatThreads.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchChatThreads.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.threads = action.payload.threads || [];
        state.messagesByThread = action.payload.messagesByThread || {};
        if (!state.activeThreadId && state.threads.length > 0) {
          state.activeThreadId = state.threads[0].id;
        }
      })
      .addCase(fetchChatThreads.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load messages.';
      });
  },
});

export const { setActiveThread } = chatSlice.actions;
export const selectChatState = (state) => state.chat;

export default chatSlice.reducer;
