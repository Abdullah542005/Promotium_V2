// The landing page is served at / and the app under this path.
// For a separate app.* domain, set this to '' and point the landing links there.
export const APP_BASE = '/app';

const useStaticData = import.meta.env.VITE_USE_STATIC_DATA !== 'false';
const privyAppId = import.meta.env.VITE_PRIVY_APP_ID || '';

export const APP_CONFIG = {
  useStaticData,
  useStaticAuth: !privyAppId, // Privy takes over as soon as an app ID is set
  previewDelayMs: useStaticData ? 700 : 0, // Keeps skeletons visible with sample data. Set to 0 to remove.
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, ''),
  requestTimeoutMs: 15000,
  privyAppId,
  chainId: Number(import.meta.env.VITE_BASE_CHAIN_ID || 84532),
  rpcUrl: import.meta.env.VITE_BASE_RPC_URL || 'https://sepolia.base.org',
  escrowContractAddress: import.meta.env.VITE_ESCROW_CONTRACT_ADDRESS || '',
  rewardTokenAddress: import.meta.env.VITE_REWARD_TOKEN_ADDRESS || '',
  tokenSymbol: import.meta.env.VITE_REWARD_TOKEN_SYMBOL || 'PROMO',
  tokensPerUsd: 10, // Example rate from the landing page: 10 tokens = $1
  tokenDecimals: Number(import.meta.env.VITE_REWARD_TOKEN_DECIMALS || 18),
  inactivityTimeoutMs: 24 * 60 * 60 * 1000, // 24h session expiry
  maxProofFileBytes: 5 * 1024 * 1024, // 5 MB
  allowedProofMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
  // Opens every page with a test account, including on a public test site.
  // Only with sample data: connecting the backend (VITE_USE_STATIC_DATA=false) always brings sign-in back.
  bypassAuthGuards: useStaticData && import.meta.env.VITE_BYPASS_GUARDS === 'true',
};

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  ONBOARDING: '/onboarding',
  CAMPAIGN_DETAIL: '/campaigns/:id',
  CAMPAIGN_NEW: '/campaigns/new',
  CAMPAIGNS_MANAGE: '/campaigns',
  TASKS: '/tasks',
  WALLET: '/wallet',
  MESSAGES: '/messages',
  NOTIFICATIONS: '/notifications',
  SETTINGS: '/settings',
  PROFILE: '/u/:handle',
  SUPPORT_DISPUTES: '/support/disputes',
};

export const PLATFORMS = [
  { id: 'x', label: 'X (Twitter)', short: 'X' },
  { id: 'instagram', label: 'Instagram', short: 'IG' },
  { id: 'tiktok', label: 'TikTok', short: 'TT' },
  { id: 'youtube', label: 'YouTube', short: 'YT' },
  { id: 'facebook', label: 'Facebook', short: 'FB' },
  { id: 'linkedin', label: 'LinkedIn', short: 'IN' },
  { id: 'other', label: 'Other', short: 'Other' }, // The campaign's platformName says which one
];

export const REGIONS = [
  'Global',
  'Pakistan',
  'South Asia',
  'Middle East',
  'Europe',
  'North America',
  'Southeast Asia',
  'Africa',
  'Latin America',
];

export const FOLLOWER_TIERS = [
  { id: 'any', label: 'Any size', min: 0, max: 10000000 },
  { id: 'emerging', label: 'Under 1k', min: 0, max: 999 },
  { id: 'nano', label: '1k – 10k', min: 1000, max: 9999 },
  { id: 'micro', label: '10k – 50k', min: 10000, max: 49999 },
  { id: 'mid', label: '50k+', min: 50000, max: 10000000 },
];

export const PROOF_FORMATS = [
  { id: 'link', label: 'Post link' },
  { id: 'screenshot', label: 'Screenshot' },
  { id: 'both', label: 'Link + Screenshot' },
];

export const REVIEW_MODES = {
  MANUAL: 'manual',
  AUTO: 'auto',
};

export const CAMPAIGN_STATUS = {
  DRAFT: 'draft',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  CLOSED: 'closed',
};

export const APPLICATION_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  SUBMITTED: 'submitted',
  FLAGGED: 'flagged',
  APPROVED: 'approved',
  CLAIMED: 'claimed',
  DISPUTED: 'disputed',
};

export const DISPUTE_STATUS = {
  OPEN: 'open',
  FAVOR_PARTICIPANT: 'favor_participant',
  FAVOR_ADVERTISER: 'favor_advertiser',
};

export const ROLES = {
  GUEST: 'guest',
  USER: 'user',
  SUPPORT: 'support',
};
