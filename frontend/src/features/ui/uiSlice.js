import { createSlice } from '@reduxjs/toolkit';

const RAIL_KEY = 'promotium.railExpanded';

function readRailPreference() {
  try {
    return localStorage.getItem(RAIL_KEY) === 'true';
  } catch {
    return false; // Storage can be blocked by the browser
  }
}

export function saveRailPreference(expanded) {
  try {
    localStorage.setItem(RAIL_KEY, String(expanded));
  } catch {
    // The rail still works for this visit
  }
}

const initialState = {
  railExpanded: readRailPreference(),
  toasts: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleRailExpanded(state) {
      state.railExpanded = !state.railExpanded;
    },
    pushToast(state, action) {
      const { message, tone = 'info' } = action.payload || {};
      if (!message) return;
      state.toasts.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        message,
        tone, // 'info' | 'success' | 'warning' | 'danger'
      });
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const { toggleRailExpanded, pushToast, dismissToast } = uiSlice.actions;
export const selectUiState = (state) => state.ui;

export default uiSlice.reducer;
