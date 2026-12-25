import { TransactionModal } from '../../components';
import { formatTokens, maskWalletAddress } from '../../utils/formatters';
import { useLocalValue } from '../../utils/useLocalValue';
import { WITHDRAW_GAS_ETH } from './advertiserHelpers';

export function WithdrawEscrowModal({ campaign, breakdown, walletAddress, onClose, onWithdrawn }) {
  const amount = breakdown.withdrawable;
  const toLocal = useLocalValue();
  return (
    <TransactionModal
      title="Withdraw unused funds"
      doneTitle="Funds withdrawn"
      subject={campaign.title}
      rows={[
        { label: 'Reward pool', value: formatTokens(breakdown.totalPool) },
        { label: 'Paid to creators', value: formatTokens(breakdown.claimedTokens) },
        { label: 'Reserved for approved or disputed work', value: formatTokens(breakdown.reservedTokens) },
        { label: 'You receive', value: `${formatTokens(amount)} (${toLocal(amount)})`, total: true },
        { label: 'Paid to', value: <span className="mono">{maskWalletAddress(walletAddress)}</span> },
        { label: 'Estimated network fee', value: `${WITHDRAW_GAS_ETH} ETH` },
      ]}
      steps={['Confirm in your wallet', 'Return the funds to your wallet']}
      confirmLabel={`Withdraw ${formatTokens(amount)}`}
      disabled={amount <= 0}
      errorFallback="The funds could not be withdrawn. Please try again."
      onConfirm={({ txHash, isStatic }) => onWithdrawn({ campaignId: campaign.id, amount, txHash, isStatic })}
      onClose={onClose}
    />
  );
}
