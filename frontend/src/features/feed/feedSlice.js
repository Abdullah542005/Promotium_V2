import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { feedService } from '../../services/dataServices';
import { getSafeErrorMessage } from '../../utils/security';

export const fetchFeed = createAsyncThunk(
  'feed/fetchFeed',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const state = getState();
      const filters = params.filters || state.feed.filters;
      const page = params.page || state.feed.page;
      const currentUser = state.auth.user;
      return await feedService.getFeed({ page, filters, currentUser });
    } catch (err) {
      return rejectWithValue(getSafeErrorMessage(err, 'Failed to load campaign feed.'));
    }
  }
);

const initialState = {
  items: [],
  page: 1,
  totalPages: 1,
  totalCount: 0,
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null,
  filters: {
    search: '',
    platform: 'all',
    region: 'all',
    followerTier: 'any',
    excludeOwn: false,
  },
};

const feedSlice = createSlice({
  name: 'feed',
  initialState,
  reducers: {
    setFeedFilter(state, action) {
      state.filters = { ...state.filters, ...action.payload };
      state.page = 1;
    },
    resetFeedFilters(state) {
      state.filters = initialState.filters;
      state.page = 1;
    },
    setFeedPage(state, action) {
      state.page = Math.max(1, Number(action.payload) || 1);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeed.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchFeed.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.items || [];
        state.page = action.payload.page || 1;
        state.totalPages = action.payload.totalPages || 1;
        state.totalCount = action.payload.totalCount ?? state.items.length;
      })
      .addCase(fetchFeed.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload || 'Could not load feed.';
      });
  },
});

export const { setFeedFilter, resetFeedFilters, setFeedPage } = feedSlice.actions;
export const selectFeed = (state) => state.feed;

export default feedSlice.reducer;
