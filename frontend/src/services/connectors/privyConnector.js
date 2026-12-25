import { APP_CONFIG } from '../../config/constants';

export function isPrivyConfigured() {
  return Boolean(APP_CONFIG.privyAppId);
}

/**
 * One interface for sign-in and the wallet, so components never import the
 * Privy SDK. features/auth/PrivySession.jsx connects the live version.
 */
const defaultBridge = {
  mode: 'static',
  sendCode: async () => {
    throw new Error('Sign-in is still loading. Please try again.');
  },
  verifyCode: async () => {
    throw new Error('Sign-in is still loading. Please try again.');
  },
  logout: async () => {},
  getAccessToken: async () => null,
  getEip1193Provider: async () => null,
};

let activeBridge = defaultBridge;

export function setAuthBridge(bridge) {
  activeBridge = { ...defaultBridge, ...bridge };
}

export function getAuthBridge() {
  return activeBridge;
}
