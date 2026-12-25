import { combineReducers, configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import feedReducer from '../features/feed/feedSlice';
import campaignsReducer from '../features/campaigns/campaignsSlice';
import tasksReducer from '../features/tasks/tasksSlice';
import chatReducer from '../features/chat/chatSlice';
import notificationsReducer from '../features/notifications/notificationsSlice';
import disputesReducer from '../features/disputes/disputesSlice';
import reviewsReducer from '../features/reviews/reviewsSlice';
import uiReducer from '../features/ui/uiSlice';

const appReducer = combineReducers({
  auth: authReducer,
  feed: feedReducer,
  campaigns: campaignsReducer,
  tasks: tasksReducer,
  chat: chatReducer,
  notifications: notificationsReducer,
  disputes: disputesReducer,
  reviews: reviewsReducer,
  ui: uiReducer,
});

// Everything here belongs to one member, so it is dropped when the account changes
const MEMBER_DATA = ['campaigns', 'tasks', 'chat', 'notifications', 'disputes', 'reviews'];

function rootReducer(state, action) {
  const next = appReducer(state, action);
  if (!state || state.auth.user?.id === next.auth.user?.id) return next;
  const fresh = appReducer(undefined, { type: 'store/accountChanged' });
  return { ...next, ...Object.fromEntries(MEMBER_DATA.map((key) => [key, fresh[key]])) };
}

export const store = configureStore({
  reducer: rootReducer,
  devTools: import.meta.env.DEV,
});
