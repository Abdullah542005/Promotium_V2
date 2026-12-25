import { BrowserProvider, Contract, JsonRpcProvider, formatUnits, isError, parseEther, parseUnits } from 'ethers';
import { APP_CONFIG } from '../../config/constants';
import { isValidEvmAddress, isValidTxHash } from '../../utils/security';

// Minimal draft ABIs — update parameter types/names to match your final Solidity contract.
const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
];

const ESCROW_ABI = [
  'function lockFunds(string campaignId, uint256 totalAmount)',
  'function claimReward(string campaignId)',
  'function withdrawLeftover(string campaignId)',
];

export function isEscrowConfigured() {
  return (
    isValidEvmAddress(APP_CONFIG.escrowContractAddress) &&
    isValidEvmAddress(APP_CONFIG.rewardTokenAddress)
  );
}

export function getBaseReadProvider() {
  return new JsonRpcProvider(APP_CONFIG.rpcUrl, APP_CONFIG.chainId);
}

async function getValidatedSigner(eip1193Provider) {
  if (!eip1193Provider) {
    throw new Error('No wallet provider available. Please sign in with Privy first.');
  }
  const browserProvider = new BrowserProvider(eip1193Provider);
  const network = await browserProvider.getNetwork();
  if (Number(network.chainId) !== APP_CONFIG.chainId) {
    throw new Error(`Please switch your wallet to Base network (Chain ID ${APP_CONFIG.chainId}).`);
  }
  return browserProvider.getSigner();
}

function assertTxReceipt(receipt) {
  if (!receipt || !isValidTxHash(receipt.hash)) {
    throw new Error('Transaction confirmation could not be verified.');
  }
  return receipt.hash;
}

export async function readTokenBalance(walletAddress) {
  if (!isEscrowConfigured() || !isValidEvmAddress(walletAddress)) {
    return null;
  }
  const provider = getBaseReadProvider();
  const token = new Contract(APP_CONFIG.rewardTokenAddress, ERC20_ABI, provider);
  const raw = await token.balanceOf(walletAddress);
  return {
    raw,
    formatted: formatUnits(raw, APP_CONFIG.tokenDecimals),
    symbol: APP_CONFIG.tokenSymbol,
  };
}

export async function lockCampaignFunds({ eip1193Provider, campaignId, totalTokens }) {
  if (!isEscrowConfigured()) {
    throw new Error('Escrow contract addresses are not configured in .env yet.');
  }
  const numericAmount = Number(totalTokens);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Invalid escrow token amount.');
  }

  const signer = await getValidatedSigner(eip1193Provider);
  const owner = await signer.getAddress();
  const amountWei = parseUnits(String(totalTokens), APP_CONFIG.tokenDecimals);

  const token = new Contract(APP_CONFIG.rewardTokenAddress, ERC20_ABI, signer);
  const currentAllowance = await token.allowance(owner, APP_CONFIG.escrowContractAddress);
  if (currentAllowance < amountWei) {
    const approveTx = await token.approve(APP_CONFIG.escrowContractAddress, amountWei);
    await approveTx.wait();
  }

  const escrow = new Contract(APP_CONFIG.escrowContractAddress, ESCROW_ABI, signer);
  const tx = await escrow.lockFunds(String(campaignId), amountWei);
  const receipt = await tx.wait();
  return { txHash: assertTxReceipt(receipt) };
}

export async function claimEscrowReward({ eip1193Provider, campaignId }) {
  if (!isEscrowConfigured()) {
    throw new Error('Escrow contract addresses are not configured in .env yet.');
  }
  const signer = await getValidatedSigner(eip1193Provider);
  const escrow = new Contract(APP_CONFIG.escrowContractAddress, ESCROW_ABI, signer);
  const tx = await escrow.claimReward(String(campaignId));
  const receipt = await tx.wait();
  return { txHash: assertTxReceipt(receipt) };
}

export async function withdrawUnallocatedFunds({ eip1193Provider, campaignId }) {
  if (!isEscrowConfigured()) {
    throw new Error('Escrow contract addresses are not configured in .env yet.');
  }
  const signer = await getValidatedSigner(eip1193Provider);
  const escrow = new Contract(APP_CONFIG.escrowContractAddress, ESCROW_ABI, signer);
  const tx = await escrow.withdrawLeftover(String(campaignId));
  const receipt = await tx.wait();
  return { txHash: assertTxReceipt(receipt) };
}

function toTransferError(err) {
  const known = [
    ['ACTION_REJECTED', 'You cancelled the withdrawal. Nothing was sent.'],
    ['INSUFFICIENT_FUNDS', 'There is not enough ETH in your wallet for this and the network fee.'],
    ['CALL_EXCEPTION', 'The network rejected this transfer. Check your balance and try again.'],
  ].find(([code]) => isError(err, code));
  return known ? Object.assign(new Error(known[1]), { cause: err }) : err;
}

/** Sends ETH or the reward token from the member's own wallet. */
export async function sendAsset({ eip1193Provider, symbol, to, amount }) {
  const isEth = symbol === 'ETH';
  if (!isValidEvmAddress(to)) throw new Error('Enter a valid wallet address.');
  if (!isEth && (symbol !== APP_CONFIG.tokenSymbol || !isValidEvmAddress(APP_CONFIG.rewardTokenAddress))) {
    throw new Error(`${symbol} cannot be withdrawn yet.`);
  }

  const signer = await getValidatedSigner(eip1193Provider);
  let tx;
  try {
    tx = isEth
      ? await signer.sendTransaction({ to, value: parseEther(amount) })
      : await new Contract(APP_CONFIG.rewardTokenAddress, ERC20_ABI, signer).transfer(
          to,
          parseUnits(amount, APP_CONFIG.tokenDecimals)
        );
  } catch (err) {
    throw toTransferError(err);
  }

  try {
    await tx.wait();
  } catch (err) {
    // Only a rejected transfer failed. If the connection dropped, it is already on its way,
    // and reporting an error would invite the member to send it twice.
    if (isError(err, 'CALL_EXCEPTION')) throw toTransferError(err);
  }
  return { txHash: tx.hash };
}
