import { createSlice } from '@reduxjs/toolkit';
import { APP_CONFIG, ROLES } from '../../config/constants';
import { STATIC_CURRENT_USER, STATIC_SUPPORT_USER } from '../../data';

const guestState = {
  status: 'guest', // 'guest' | 'authenticated'
  role: ROLES.GUEST,
  user: null,
  profileCompleted: false,
  lastActivityAt: null,
  authModalOpen: false,
  authRedirectTo: null,
};

// The test account: your name on the sample member's data, with access to the support pages.
// isTestUser is only ever set here, so a real account always replaces it cleanly.
const { id, displayName, handle, email, walletAddress } = STATIC_SUPPORT_USER;

const initialState = APP_CONFIG.bypassAuthGuards
  ? {
      ...guestState,
      status: 'authenticated',
      role: ROLES.SUPPORT,
      user: {
        ...STATIC_CURRENT_USER,
        id,
        displayName,
        handle,
        email,
        walletAddress,
        avatarInitials: '',
        role: ROLES.SUPPORT,
        isTestUser: true,
      },
      profileCompleted: true,
    }
  : guestState;

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    openAuthModal(state, action) {
      state.authModalOpen = true;
      state.authRedirectTo = action.payload?.redirectTo || null;
    },
    closeAuthModal(state) {
      state.authModalOpen = false;
      state.authRedirectTo = null;
    },
    hydrateStaticSession(state, action) {
      const targetRole = action.payload?.role === ROLES.SUPPORT ? ROLES.SUPPORT : ROLES.USER;
      const profile = targetRole === ROLES.SUPPORT ? STATIC_SUPPORT_USER : STATIC_CURRENT_USER;
      state.status = 'authenticated';
      state.role = targetRole;
      state.user = profile;
      state.profileCompleted = Boolean(profile.profileCompleted);
      state.lastActivityAt = Date.now();
      state.authModalOpen = false;
    },
    setAuthenticatedUser(state, action) {
      const user = action.payload;
      if (!user) return;
      state.status = 'authenticated';
      state.role = user.role || ROLES.USER;
      state.user = user;
      state.profileCompleted = Boolean(user.profileCompleted);
      state.lastActivityAt = Date.now();
      state.authModalOpen = false;
    },
    updateProfileFields(state, action) {
      if (!state.user) return;
      state.user = { ...state.user, ...action.payload };
      if (action.payload.profileCompleted !== undefined) {
        state.profileCompleted = Boolean(action.payload.profileCompleted);
      }
      state.lastActivityAt = Date.now();
    },
    touchActivity(state) {
      if (state.status === 'authenticated') {
        state.lastActivityAt = Date.now();
      }
    },
    signOut() {
      return initialState; // The guest, or the test account while sign-in is not required
    },
  },
});

export const {
  openAuthModal,
  closeAuthModal,
  hydrateStaticSession,
  setAuthenticatedUser,
  updateProfileFields,
  touchActivity,
  signOut,
} = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.status === 'authenticated';
export const selectIsTestUser = (state) => Boolean(state.auth.user?.isTestUser);
export const selectIsSupport = (state) => state.auth.role === ROLES.SUPPORT;

export default authSlice.reducer;
