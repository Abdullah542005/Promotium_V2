import { APP_CONFIG } from '../config/constants';

export { apiClient, ApiError, setAccessTokenProvider, setUnauthorizedHandler } from './apiClient';
export { ENDPOINTS } from './endpoints';
export {
  isPrivyConfigured,
  setAuthBridge,
  getAuthBridge,
} from './connectors/privyConnector';
export {
  isEscrowConfigured,
  getBaseReadProvider,
  readTokenBalance,
  lockCampaignFunds,
  claimEscrowReward,
  sendAsset,
  withdrawUnallocatedFunds,
} from './connectors/escrowConnector';

/**
 * Tiny switch helper so feature services stay one-liners:
 * return withDataSource(() => STATIC_FEED, () => apiClient.get(ENDPOINTS.FEED, { query }));
 */
export async function withDataSource(staticResolver, liveResolver) {
  if (APP_CONFIG.useStaticData) {
    return typeof staticResolver === 'function' ? staticResolver() : staticResolver;
  }
  return liveResolver();
}
