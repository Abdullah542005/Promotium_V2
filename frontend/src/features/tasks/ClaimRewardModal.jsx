import { TransactionModal } from '../../components';
import { formatTokens, maskWalletAddress } from '../../utils/formatters';
import { useLocalValue } from '../../utils/useLocalValue';
import { CLAIM_GAS_ETH } from './taskHelpers';

export function ClaimRewardModal({ task, walletAddress, onClose, onClaimed }) {
  const toLocal = useLocalValue();
  return (
    <TransactionModal
      title="Claim reward"
      doneTitle="Reward claimed"
      subject={task.campaignTitle}
      rows={[
        { label: 'You receive', value: `${formatTokens(task.reward)} (${toLocal(task.reward)})`, total: true },
        { label: 'Paid to', value: <span className="mono">{maskWalletAddress(walletAddress)}</span> },
        { label: 'Estimated network fee', value: `${CLAIM_GAS_ETH} ETH` },
      ]}
      steps={['Confirm in your wallet', 'Release the reward from escrow']}
      confirmLabel={`Claim ${formatTokens(task.reward)}`}
      errorFallback="The reward could not be released. Please try again."
      onConfirm={({ txHash, isStatic }) => onClaimed({ taskId: task.id, txHash, isStatic })}
      onClose={onClose}
    />
  );
}
