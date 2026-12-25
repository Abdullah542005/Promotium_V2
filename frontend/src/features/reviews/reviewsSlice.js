import { createSlice } from '@reduxjs/toolkit';

/** Reviews written in this session. Saved ones are loaded by the profile page. */
const reviewsSlice = createSlice({
  name: 'reviews',
  initialState: { added: [] },
  reducers: {
    addReview(state, action) {
      state.added.unshift(action.payload);
    },
  },
});

export const { addReview } = reviewsSlice.actions;
export const selectAddedReviews = (state) => state.reviews.added;

export default reviewsSlice.reducer;
