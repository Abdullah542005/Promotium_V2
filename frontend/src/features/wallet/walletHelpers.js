import { isAddress, ZeroAddress } from 'ethers';
import { APP_CONFIG, ROUTES } from '../../config/constants';
import { isValidEvmAddress } from '../../utils/security';

export const WITHDRAW_ACTION = 'withdraw';
export const WITHDRAW_PATH = `${ROUTES.WALLET}?action=${WITHDRAW_ACTION}`;

/** ETH left in the wallet so the network fee can be paid */
export const FEE_RESERVE_ETH = 0.0002;

const AMOUNT_RE = /^\d{1,15}(\.\d{1,6})?$/;

/** The most that can be sent, rounded down to the 6 decimals the form accepts. */
export function getMaxAmount(asset) {
  if (!asset) return 0;
  const available = Number(asset.balance) - (asset.symbol === 'ETH' ? FEE_RESERVE_ETH : 0);
  // toFixed first: 0.0418 * 1e6 is slightly off as a floating point number
  return Math.max(0, Math.floor(Number((available * 1e6).toFixed(3))) / 1e6) || 0;
}

export function validateWithdrawal({ asset, address, amount, ownAddress }) {
  const errors = {};
  const to = address.trim();
  const isSame = (other) => to.toLowerCase() === (other || '').toLowerCase();

  if (!to) errors.address = 'Enter the address to send to.';
  else if (!isValidEvmAddress(to)) errors.address = 'Enter a full wallet address. It starts with 0x and has 42 characters.';
  else if (!isAddress(to)) errors.address = 'This address has a typo. Copy it again from the other wallet.';
  else if (isSame(ownAddress)) errors.address = 'This is your own wallet. Enter a different address.';
  else if (isSame(ZeroAddress) || isSame(APP_CONFIG.rewardTokenAddress)) {
    errors.address = 'Funds sent to this address would be lost. Enter a wallet address.';
  }

  const value = amount.trim();
  if (!AMOUNT_RE.test(value) || Number(value) <= 0) {
    errors.amount = 'Enter an amount above 0, with up to 6 decimals.';
  } else if (Number(value) > getMaxAmount(asset)) {
    errors.amount = asset?.symbol === 'ETH' ? 'This is more than you can send after the network fee.' : 'This is more than your balance.';
  }
  return errors;
}
