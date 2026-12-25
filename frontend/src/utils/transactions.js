import { APP_CONFIG } from '../config/constants';
import { isValidEvmAddress, isValidTxHash, safeExternalUrl } from './security';

const IS_MAINNET = APP_CONFIG.chainId === 8453;
const EXPLORER_HOST = IS_MAINNET ? 'https://basescan.org' : 'https://sepolia.basescan.org';

export const CHAIN_LABEL = IS_MAINNET ? 'Base' : 'Base Sepolia';

export function getExplorerTxUrl(txHash) {
  return isValidTxHash(txHash) ? safeExternalUrl(`${EXPLORER_HOST}/tx/${txHash}`) : null;
}

export function getExplorerAddressUrl(address) {
  return isValidEvmAddress(address) ? safeExternalUrl(`${EXPLORER_HOST}/address/${address}`) : null;
}

/** Preview mode only. Never shown as a link to the block explorer. */
export function generatePreviewTxHash() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
